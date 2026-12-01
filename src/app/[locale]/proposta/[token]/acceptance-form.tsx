'use client';

import { useTranslations } from 'next-intl';
import { useId, useState, type FormEvent } from 'react';

type State = { kind: 'idle' } | { kind: 'sending' } | { kind: 'done'; number: string } | { kind: 'error'; code: string; fields?: string[] };

export function AcceptanceForm({ token, locale, demo }: { token: string; locale: 'ca' | 'es'; demo: boolean }) {
  const t = useTranslations('advisor.proposal.accept');
  const id = useId();
  const [state, setState] = useState<State>({ kind: 'idle' });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (demo) {
      setState({ kind: 'error', code: 'demo' });
      return;
    }
    setState({ kind: 'sending' });
    try {
      const res = await fetch(`/api/proposals/${encodeURIComponent(token)}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(fd.get('name') ?? ''),
          taxId: String(fd.get('taxId') ?? ''),
          acceptConditions: fd.get('conditions') === 'on',
          locale,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; number?: string; fields?: string[] };
      if (res.ok && json.ok) setState({ kind: 'done', number: json.number ?? '' });
      else setState({ kind: 'error', code: json.error ?? 'generic', fields: json.fields });
    } catch {
      setState({ kind: 'error', code: 'network' });
    }
  }

  if (state.kind === 'done') {
    return (
      <p role="status" className="mt-6 rounded-md border border-success/40 bg-success/5 px-4 py-3 text-success">
        {t('success', { number: state.number })}
      </p>
    );
  }

  const invalid = (f: string) => state.kind === 'error' && state.fields?.includes(f);
  const errorText =
    state.kind !== 'error'
      ? null
      : (
          {
            invalid: t('errors.invalid'),
            already_accepted: t('errors.alreadyAccepted'),
            expired: t('errors.expired'),
            disabled: t('errors.disabled'),
            demo: t('errors.demo'),
            rate_limited: t('errors.rateLimited'),
          } as Record<string, string>
        )[state.code] ?? t('errors.generic');

  return (
    <form onSubmit={onSubmit} className="mt-6 grid max-w-2xl gap-4 sm:grid-cols-2" noValidate={false}>
      <div>
        <label htmlFor={`${id}-name`} className="mb-1 block text-sm font-medium">
          {t('name')}
        </label>
        <input
          id={`${id}-name`}
          name="name"
          required
          minLength={3}
          maxLength={120}
          autoComplete="name"
          aria-invalid={invalid('name') || undefined}
          className="w-full rounded-md border border-line-strong bg-night-900 px-3 py-2 text-sm focus:border-cyan focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor={`${id}-tax`} className="mb-1 block text-sm font-medium">
          {t('taxId')}
        </label>
        <input
          id={`${id}-tax`}
          name="taxId"
          required
          minLength={5}
          maxLength={20}
          autoComplete="off"
          aria-describedby={`${id}-tax-hint`}
          aria-invalid={invalid('taxId') || undefined}
          className="w-full rounded-md border border-line-strong bg-night-900 px-3 py-2 text-sm uppercase focus:border-cyan focus:outline-none"
        />
        <p id={`${id}-tax-hint`} className="mt-1 text-xs text-mist-600">
          {t('taxIdHint')}
        </p>
      </div>
      <div className="flex items-start gap-3 sm:col-span-2">
        <input id={`${id}-cond`} name="conditions" type="checkbox" required className="mt-1 size-5 accent-electric" aria-invalid={invalid('acceptConditions') || undefined} />
        <label htmlFor={`${id}-cond`} className="text-sm text-mist">
          {t('checkbox')}
        </label>
      </div>
      <p className="text-xs text-mist-600 sm:col-span-2">{t('evidence')}</p>
      {errorText ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/5 px-3 py-2 text-sm text-danger sm:col-span-2">
          {errorText}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={state.kind === 'sending'}
          className="inline-flex min-h-11 items-center rounded-md bg-electric px-5 text-sm font-semibold text-white hover:bg-electric-400 disabled:opacity-60"
        >
          {state.kind === 'sending' ? t('sending') : t('submit')}
        </button>
      </div>
    </form>
  );
}
