import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Product } from '@/lib/catalog/types';
import { formatEuros } from '@/lib/pricing/engine';
import { ArrowIcon } from '@/components/commerce/sky-stage';

const CATEGORY: Record<string, { ca: string; es: string }> = {
  crm: { ca: 'CRM', es: 'CRM' },
  software: { ca: 'Software', es: 'Software' },
  automation: { ca: 'Automatització', es: 'Automatización' },
  ai: { ca: 'IA', es: 'IA' },
};

/** Services as a readable price list in one glass sheet: what it is, its limits, its price. */
export async function ServiceRows({ products, locale }: { products: Product[]; locale: Locale }) {
  const tp = await getTranslations('common.price');
  const t = await getTranslations('plans');
  return (
    <ul className="glass glass-rim divide-y divide-line rounded-[1.75rem] px-5 md:px-8">
      {products.map((p) => (
        <li key={p.id} className="grid gap-x-8 gap-y-3 py-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-electric-ink">{CATEGORY[p.category]?.[locale] ?? p.category}</p>
            <h3 className="mt-1 text-xl font-semibold text-ink">{p.name[locale]}</h3>
            <p className="mt-1 text-[0.97rem] text-ink-soft">{p.summary[locale]}</p>
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {[...p.limits.map((l) => l.label[locale]), ...p.units.map((u) => `${u.label[locale]}: +${formatEuros(u.unitPriceCents, locale)}${tp('perMonth')}`)].map((x) => (
              <li key={x} className="rounded-full bg-white/70 px-2.5 py-1 text-xs text-ink-soft ring-1 ring-sky-200">{x}</li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-6 md:flex-col md:items-end md:gap-1">
            <p className="tabular whitespace-nowrap text-ink">
              {p.priceIsFrom ? <span className="mr-1 text-sm text-ink-soft">{tp('from')}</span> : null}
              <span className="text-2xl font-semibold tracking-tight">{formatEuros(p.monthlyPriceCents, locale)}</span>
              <span className="text-ink-soft">{tp('perMonth')}</span>
            </p>
            <Link href={{ pathname: '/configurador', query: { p: p.id } }} className="group inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-electric-ink hover:text-navy md:min-h-0">
              <span>{t('choose', { name: p.name[locale] })}</span>
              <ArrowIcon className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
