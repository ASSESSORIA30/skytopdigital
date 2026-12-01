'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Catalog } from '@/lib/catalog/types';
import { computeQuote, formatEuros } from '@/lib/pricing/engine';
import type { Locale } from '@/i18n/routing';

const WEB_PLANS = ['web-essential', 'web-premium', 'web-signature'];
const EXTRAS = ['crm', 'automation', 'ai-web-agent', 'ai-whatsapp-agent'];

/** Live price teaser. Uses the same pricing engine as the server (which recomputes on submit). */
export function MiniBuilder({ catalog }: { catalog: Catalog }) {
  const t = useTranslations('home.builder');
  const tp = useTranslations('common.price');
  const locale = useLocale() as Locale;
  const [web, setWeb] = useState('web-premium');
  const [extras, setExtras] = useState<string[]>(['crm']);
  const byId = useMemo(() => new Map(catalog.products.map((p) => [p.id, p])), [catalog]);
  const quote = useMemo(
    () => computeQuote({ items: [web, ...extras].filter(Boolean).map((productId) => ({ productId })) }, catalog),
    [web, extras, catalog],
  );
  const toggle = (id: string) => setExtras((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));

  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
      <div className="space-y-8">
        <fieldset>
          <legend className="mb-3 text-sm text-mist">Web</legend>
          <div className="flex flex-wrap gap-2">
            {WEB_PLANS.map((id) => {
              const p = byId.get(id);
              if (!p) return null;
              return (
                <label key={id} className="cursor-pointer">
                  <input type="radio" name="mini-web" value={id} checked={web === id} onChange={() => setWeb(id)} className="peer sr-only" />
                  <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-5 text-sm transition-colors peer-checked:border-cyan peer-checked:bg-cyan/10 peer-checked:text-ice peer-focus-visible:outline-2 peer-focus-visible:outline-cyan">
                    {p.name[locale]} <span className="tabular text-mist">{formatEuros(p.monthlyPriceCents, locale)}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-3 text-sm text-mist">+</legend>
          <div className="flex flex-wrap gap-2">
            {EXTRAS.map((id) => {
              const p = byId.get(id);
              if (!p) return null;
              return (
                <label key={id} className="cursor-pointer">
                  <input type="checkbox" checked={extras.includes(id)} onChange={() => toggle(id)} className="peer sr-only" />
                  <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-5 text-sm transition-colors peer-checked:border-electric peer-checked:bg-electric/15 peer-checked:text-ice peer-focus-visible:outline-2 peer-focus-visible:outline-cyan">
                    {p.name[locale]}{' '}
                    <span className="tabular text-mist">
                      {p.priceIsFrom ? `${tp('from')} ` : ''}
                      {formatEuros(p.monthlyPriceCents, locale)}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>
      <div className="rounded-2xl border border-line bg-night-800/60 p-7">
        <p className="text-sm text-mist" id="mini-total-label">{t('total')}</p>
        <p className="wdth-expanded tabular mt-2 text-6xl font-bold tracking-tight" aria-live="polite" aria-labelledby="mini-total-label">
          {quote.indicative ? <span className="mr-2 align-middle text-xl font-normal text-mist">{tp('from')}</span> : null}
          {formatEuros(quote.netCents, locale)}
          <span className="text-xl font-normal text-mist">{tp('perMonth')}</span>
        </p>
        <p className="mt-3 text-sm text-mist-600">{t('hint')}</p>
        <Link href="/configurador" className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-electric px-6 py-4 font-medium text-white hover:bg-electric-400">
          {t('start')}
        </Link>
      </div>
    </div>
  );
}
