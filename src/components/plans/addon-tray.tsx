'use client';

import { useId, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Catalog, Product } from '@/lib/catalog/types';
import { computeQuote, formatEuros } from '@/lib/pricing/engine';
import { cx } from '@/components/aero/mockups';
import { ArrowIcon, CheckIcon } from '@/components/commerce/sky-stage';
import { SignalMeter, segmentColor, useRollingNumber } from '@/components/commerce/signal';

const meets = (product: Product, plan: string) => product.requires.every((req) => req.split('|').includes(plan));

/**
 * Add-on tray: pick a web plan, drop complements in, read the monthly total. The total is a browser
 * preview from the shared pricing engine; the configurator re-validates it on the server.
 */
export function AddonTray({ catalog }: { catalog: Catalog }) {
  const t = useTranslations('plans.tray');
  const tp = useTranslations('common.price');
  const locale = useLocale() as Locale;
  const uid = useId();
  const plans = useMemo(() => catalog.products.filter((p) => p.active && (p.category === 'web' || p.category === 'bundle')), [catalog]);
  const addons = useMemo(() => catalog.products.filter((p) => p.active && p.category === 'addon'), [catalog]);
  const byId = useMemo(() => new Map(catalog.products.map((p) => [p.id, p])), [catalog]);
  const [plan, setPlan] = useState(() => plans.find((p) => p.highlight)?.id ?? plans[0]?.id ?? '');
  const [picked, setPicked] = useState<string[]>([]);

  const active = picked.filter((id) => {
    const p = byId.get(id);
    return p ? meets(p, plan) : false;
  });
  const quote = useMemo(() => computeQuote({ items: [{ productId: plan }, ...active.map((productId) => ({ productId }))] }, catalog), [plan, active, catalog]);
  const rolled = useRollingNumber(quote.netCents);
  const list = new Intl.ListFormat(locale === 'ca' ? 'ca' : 'es', { type: 'disjunction' });
  const toggle = (id: string) => setPicked((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-10">
      <div className="space-y-8">
        <fieldset>
          <legend className="text-sm font-semibold text-ink">{t('base')}</legend>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {plans.map((p) => (
              <label key={p.id} className="cursor-pointer">
                <input type="radio" name={`${uid}-plan`} value={p.id} checked={plan === p.id} onChange={() => setPlan(p.id)} className="peer sr-only" />
                <span className="flex min-h-16 flex-col justify-center rounded-2xl bg-white/45 px-4 py-3 ring-1 ring-white/70 transition-[transform,background-color,box-shadow] duration-500 ease-[var(--ease-altitude)] hover:bg-white/70 peer-checked:-translate-y-1 peer-checked:bg-white peer-checked:shadow-[var(--shadow-float)] peer-checked:ring-2 peer-checked:ring-action peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action">
                  <span className="text-sm font-medium text-ink">{p.name[locale]}</span>
                  <span className="tabular text-sm text-ink-soft">
                    {p.priceIsFrom ? `${tp('from')} ` : ''}
                    {formatEuros(p.monthlyPriceCents, locale)}
                    {tp('perMonth')}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-ink">{t('addons')}</legend>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {addons.map((a) => {
              const ok = meets(a, plan);
              const on = ok && picked.includes(a.id);
              const reqId = `${uid}-${a.id}-req`;
              const names = a.requires.flatMap((r) => r.split('|')).map((id) => byId.get(id)?.name[locale] ?? id);
              return (
                <li key={a.id}>
                  <label className={cx('group relative flex h-full gap-4 rounded-[1.4rem] p-5 transition-[transform,background-color,box-shadow] duration-500 ease-[var(--ease-altitude)]', ok ? 'cursor-pointer' : 'cursor-not-allowed', on ? 'glass -translate-y-0.5 ring-2 ring-action' : 'glass-soft hover:bg-white/70')}>
                    <input type="checkbox" checked={on} disabled={!ok} onChange={() => toggle(a.id)} aria-describedby={ok ? undefined : reqId} className="peer sr-only" />
                    <span aria-hidden className={cx('mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ring-1 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action', on ? 'bg-action text-white ring-action' : 'bg-white/80 text-transparent ring-ink/20')}>
                      <CheckIcon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="font-semibold text-ink">{a.name[locale]}</span>
                        <span className="tabular text-sm text-ink-soft">
                          {a.priceIsFrom ? `${tp('from')} ` : ''}
                          <span className="font-semibold text-ink">{formatEuros(a.monthlyPriceCents, locale)}</span>
                          {tp('perMonth')}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm text-ink-soft">{a.summary[locale]}</span>
                      {!ok ? <span id={reqId} className="mt-2 block text-xs font-medium text-warning">{t('requires', { plans: list.format(names) })}</span> : null}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      </div>

      {/* Signal: the live total as an instrument. */}
      <div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
      <div className="glass glass-rim rounded-[1.75rem] p-6">
        <p className="text-sm text-ink-soft" id={`${uid}-total`}>{t('total')}</p>
        <p aria-hidden className="tabular mt-1 flex items-end gap-1 text-ink">
          {quote.indicative ? <span className="mb-2 mr-1 text-sm text-ink-soft">{tp('from')}</span> : null}
          <span className="text-6xl font-semibold leading-none tracking-[-0.05em]">{formatEuros(rolled, locale)}</span>
          <span className="mb-1 text-lg text-ink-soft">{tp('perMonth')}</span>
        </p>
        <p className="sr-only" aria-live="polite" aria-atomic>
          {t('total')}: {quote.indicative ? `${tp('from')} ` : ''}
          {formatEuros(quote.netCents, locale)}
          {tp('perMonth')} {tp('noVat')}
        </p>
        <p className="mt-2 text-xs text-ink-faint">{tp('noVat')}</p>
        <SignalMeter quote={quote} className="mt-5" />
        <h3 className="sr-only">{t('detail')}</h3>
        <ul className="mt-4 space-y-2 text-sm">
          {quote.lines.map((l, i) => (
            <li key={l.productId} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-ink">
                <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: segmentColor(i) }} />
                {l.name[locale]}
              </span>
              <span className="tabular text-ink-soft">{formatEuros(l.monthlyCents, locale)}</span>
            </li>
          ))}
        </ul>
        <Link
          href={{ pathname: '/configurador', query: { p: [plan, ...active] } }}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-action px-6 font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] transition-colors hover:bg-action-hover"
        >
          {t('cta')}
          <ArrowIcon />
        </Link>
        <p className="mt-3 text-xs leading-relaxed text-ink-faint">{t('note')}</p>
      </div>
      </div>
    </div>
  );
}
