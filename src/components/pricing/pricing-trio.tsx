import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Product } from '@/lib/catalog/types';
import { formatEuros } from '@/lib/pricing/engine';

const PUBLIC_PLANS = ['web-essential', 'web-premium', 'web-signature'];

/** The three public web plans. Premium is lifted as the recommended plan. Prices come from the catalog. */
export async function PricingTrio({ products, locale, compact = false }: { products: Product[]; locale: Locale; compact?: boolean }) {
  const t = await getTranslations('common.price');
  const tp = await getTranslations('plans');
  const plans = PUBLIC_PLANS.map((id) => products.find((p) => p.id === id && p.active)).filter((p): p is Product => Boolean(p));
  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-3 lg:gap-5">
      {plans.map((p) => {
        const featured = p.id === 'web-premium';
        return (
          <article
            key={p.id}
            aria-labelledby={`plan-${p.id}`}
            className={`relative flex flex-col rounded-[2rem] p-7 md:p-8 ${featured ? 'bg-navy text-white shadow-[0_40px_80px_-40px_rgb(0_24_82/0.8)] lg:-my-4 lg:py-11' : 'glass glass-rim text-ink'}`}
          >
            {featured ? <p className="mb-4 inline-flex w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">{tp('recommended')}</p> : null}
            <h3 id={`plan-${p.id}`} className="text-2xl font-semibold tracking-tight">{p.name[locale]}</h3>
            <p className={`mt-2 ${featured ? 'text-sky-100' : 'text-ink-soft'}`}>{p.summary[locale]}</p>
            <p className="mt-7 flex items-baseline gap-1">
              <span className="tabular text-6xl font-semibold tracking-tight">{formatEuros(p.monthlyPriceCents, locale)}</span>
              <span className={featured ? 'text-sky-100' : 'text-ink-soft'}>{t('perMonth')}</span>
            </p>
            <p className={`mt-1 text-sm ${featured ? 'text-sky-200' : 'text-ink-faint'}`}>{t('noVat')} · {t('minTerm', { months: p.minTermMonths })} · {t('noSetup')}</p>
            {!compact ? (
              <ul className={`mt-7 flex-1 space-y-2.5 border-t pt-6 text-[0.95rem] ${featured ? 'border-white/15' : 'border-line'}`}>
                {p.includes[locale].map((i) => (
                  <li key={i} className="flex gap-2.5">
                    <svg viewBox="0 0 20 20" className={`mt-1 h-4 w-4 shrink-0 ${featured ? 'text-sky-200' : 'text-action'}`} aria-hidden><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    {i}
                  </li>
                ))}
              </ul>
            ) : <div className="flex-1" />}
            <Link
              href={{ pathname: '/configurador', query: { p: p.id } }}
              className={`mt-8 inline-flex items-center justify-center rounded-full px-6 py-3.5 font-medium transition-colors ${featured ? 'bg-white text-navy hover:bg-sky-50' : 'bg-action text-white hover:bg-action-hover'}`}
            >
              {tp('choose', { name: p.name[locale] })}
            </Link>
          </article>
        );
      })}
    </div>
  );
}
