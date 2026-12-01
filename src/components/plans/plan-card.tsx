import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Product } from '@/lib/catalog/types';
import type { Locale } from '@/i18n/routing';
import { formatEuros } from '@/lib/pricing/engine';

/** A plan as an engineering spec sheet, not a SaaS card: price, term, limits, inclusions. */
export async function PlanSpec({ product, locale, featured }: { product: Product; locale: Locale; featured?: boolean }) {
  const t = await getTranslations('common.price');
  const tp = await getTranslations('plans');
  return (
    <article className={`relative flex flex-col border-t-2 pt-6 ${featured ? 'border-cyan' : 'border-line-strong'}`} aria-labelledby={`plan-${product.id}`}>
      {featured ? <p className="absolute -top-3.5 left-0 bg-night-900 pr-3 text-sm text-cyan">{tp('recommended')}</p> : null}
      <h3 id={`plan-${product.id}`} className="wdth-semi text-2xl font-semibold">{product.name[locale]}</h3>
      <p className="mt-2 min-h-[3lh] text-mist">{product.summary[locale]}</p>
      <p className="tabular mt-6">
        {product.priceIsFrom ? <span className="mr-1 text-mist">{t('from')}</span> : null}
        <span className="wdth-expanded text-5xl font-bold tracking-tight">{formatEuros(product.monthlyPriceCents, locale)}</span>
        <span className="text-mist">{t('perMonth')}</span>
      </p>
      <p className="mt-1 text-sm text-mist-600">
        {t('noVat')}
        {product.minTermMonths ? ` · ${t('minTerm', { months: product.minTermMonths })}` : ''}
        {product.setupFeeCents === 0 && product.category === 'web' ? ` · ${t('noSetup')}` : ''}
      </p>
      <ul className="mt-6 flex-1 divide-y divide-line border-y border-line text-[0.95rem]">
        {product.includes[locale].map((i) => (
          <li key={i} className="py-2.5">{i}</li>
        ))}
      </ul>
      {product.units.length ? (
        <p className="mt-4 text-sm text-mist">
          {product.units.map((u) => `${u.label[locale]}: +${formatEuros(u.unitPriceCents, locale)}${t('perMonth')}`).join(' · ')}
        </p>
      ) : null}
      <Link
        href={{ pathname: '/configurador', query: { p: product.id } }}
        className={`mt-6 inline-flex items-center justify-center rounded-full px-5 py-3 text-sm font-medium ${featured ? 'bg-electric text-white hover:bg-electric-400' : 'border border-line-strong hover:border-cyan hover:text-cyan'}`}
      >
        {tp('choose', { name: product.name[locale] })}
      </Link>
    </article>
  );
}
