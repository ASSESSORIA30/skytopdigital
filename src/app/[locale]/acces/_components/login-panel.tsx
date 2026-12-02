'use client';
import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import { cx } from '@/components/admin/ui';
import { FormMessage, SubmitButton, TextField } from '@/app/[locale]/area-client/_components/form';
import { requestPasswordReset, sendMagicLink, signInWithPassword, updatePassword, type AuthState } from '../_lib/actions';

const initial: AuthState = { status: 'idle' };
type Mode = 'password' | 'magic' | 'reset';

export function LoginPanel({ next, locale, initialError }: { next: string | null; locale: 'ca' | 'es'; initialError?: string }) {
  const t = useTranslations('portal.auth');
  const [mode, setMode] = useState<Mode>('password');
  return (
    <div>
      {initialError ? <div className="mb-4"><FormMessage tone="error">{t(`errors.${initialError}`)}</FormMessage></div> : null}
      <div role="group" aria-label={t('methodLabel')} className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-[rgb(10_26_58/0.06)] p-1">
        {(['password', 'magic'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={cx('min-h-10 rounded-full px-3 text-sm transition-colors', mode === m ? 'bg-white font-medium text-ink shadow-[0_4px_12px_-6px_rgb(0_60_140/0.45)]' : 'text-ink-soft hover:text-ink')}
          >
            {t(`modes.${m}`)}
          </button>
        ))}
      </div>
      {mode === 'password' ? <PasswordForm next={next} locale={locale} onForgot={() => setMode('reset')} /> : null}
      {mode === 'magic' ? <MagicLinkForm next={next} locale={locale} /> : null}
      {mode === 'reset' ? <ResetForm locale={locale} onBack={() => setMode('password')} /> : null}
    </div>
  );
}

function useFieldError(state: AuthState) {
  const t = useTranslations('portal.auth.errors');
  return (field: 'email' | 'password' | 'confirm') => (state.fieldErrors?.[field] ? t(state.fieldErrors[field]) : undefined);
}

function PasswordForm({ next, locale, onForgot }: { next: string | null; locale: string; onForgot: () => void }) {
  const t = useTranslations('portal.auth');
  const [state, action] = useActionState(signInWithPassword, initial);
  const fieldError = useFieldError(state);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      <input type="hidden" name="locale" value={locale} />
      {state.status === 'error' && state.error ? <FormMessage tone="error">{t(`errors.${state.error}`)}</FormMessage> : null}
      <TextField label={t('email')} name="email" type="email" autoComplete="email" required defaultValue={state.email} key={state.email} error={fieldError('email')} />
      <TextField label={t('password')} name="password" type="password" autoComplete="current-password" required error={fieldError('password')} />
      <SubmitButton pendingLabel={t('signingIn')} className="w-full">{t('signIn')}</SubmitButton>
      <button type="button" onClick={onForgot} className="min-h-6 text-sm text-electric-ink underline underline-offset-4">
        {t('forgot')}
      </button>
    </form>
  );
}

function MagicLinkForm({ next, locale }: { next: string | null; locale: string }) {
  const t = useTranslations('portal.auth');
  const [state, action] = useActionState(sendMagicLink, initial);
  const fieldError = useFieldError(state);
  if (state.status === 'success') return <FormMessage tone="success">{t('magicSent')}</FormMessage>;
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      <input type="hidden" name="locale" value={locale} />
      <p className="text-sm text-mist">{t('magicIntro')}</p>
      {state.status === 'error' && state.error ? <FormMessage tone="error">{t(`errors.${state.error}`)}</FormMessage> : null}
      <TextField label={t('email')} name="email" type="email" autoComplete="email" required error={fieldError('email')} />
      <SubmitButton pendingLabel={t('sending')} className="w-full">{t('sendMagic')}</SubmitButton>
    </form>
  );
}

function ResetForm({ locale, onBack }: { locale: string; onBack: () => void }) {
  const t = useTranslations('portal.auth');
  const [state, action] = useActionState(requestPasswordReset, initial);
  const fieldError = useFieldError(state);
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">{t('resetTitle')}</h2>
      {state.status === 'success' ? (
        <FormMessage tone="success">{t('resetSent')}</FormMessage>
      ) : (
        <form action={action} className="space-y-4" noValidate>
          <input type="hidden" name="locale" value={locale} />
          <p className="text-sm text-mist">{t('resetIntro')}</p>
          {state.status === 'error' && state.error ? <FormMessage tone="error">{t(`errors.${state.error}`)}</FormMessage> : null}
          <TextField label={t('email')} name="email" type="email" autoComplete="email" required error={fieldError('email')} />
          <SubmitButton pendingLabel={t('sending')} className="w-full">{t('sendReset')}</SubmitButton>
        </form>
      )}
      <button type="button" onClick={onBack} className="min-h-6 text-sm text-electric-ink underline underline-offset-4">{t('backToLogin')}</button>
    </div>
  );
}

export function NewPasswordForm({ locale }: { locale: 'ca' | 'es' }) {
  const t = useTranslations('portal.auth');
  const [state, action] = useActionState(updatePassword, initial);
  const fieldError = useFieldError(state);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <h2 className="text-lg font-semibold">{t('newPasswordTitle')}</h2>
      {state.status === 'error' && state.error ? <FormMessage tone="error">{t(`errors.${state.error}`)}</FormMessage> : null}
      <TextField label={t('newPassword')} hint={t('passwordHint')} name="password" type="password" autoComplete="new-password" minLength={10} required error={fieldError('password')} />
      <TextField label={t('confirmPassword')} name="confirm" type="password" autoComplete="new-password" required error={fieldError('confirm')} />
      <SubmitButton pendingLabel={t('saving')} className="w-full">{t('savePassword')}</SubmitButton>
    </form>
  );
}
