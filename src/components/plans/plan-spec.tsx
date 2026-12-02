import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Product } from '@/lib/catalog/types';
import type { Locale } from '@/i18n/routing';
import { formatEuros } from '@/lib/pricing/engine';
import { cx } from '@/components/aero/mockups';
import { ArrowIcon, CheckIcon } from '@/components/commerce/sky-stage';

/** A plan as a glass spec sheet (Aero): price, term, limits, inclusions. The featured one gets a gradient rim. */
export async function PlanSpec({ product, locale, featured }: { product: Product; locale: Locale; featured?: boolean }) {
  const t = await getTranslations('common.price');
  const tp = await getTranslations('plans');
  const body = (
    <article
      className={cx('relative flex h-full flex-col rounded-[1.6rem] p-6 md:p-7', featured ? 'bg-[linear-gradient(180deg,rgb(255_255_255/0.95),rgb(255_255_255/0.82))]' : 'glass glass-rim')}
      aria-labelledby={`plan-${product.id}`}
    >
      {featured ? (
        <p className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-action px-3 py-1 text-xs font-medium text-white">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />
          {tp('recommended')}
        </p>
      ) : null}
      <h3 id={`plan-${product.id}`} className="text-2xl font-semibold tracking-[-0.02em] text-ink">{product.name[locale]}</h3>
      <p className="mt-2 min-h-[3lh] text-ink-soft">{product.summary[locale]}</p>
      <p className="tabular mt-5 text-ink">
        {product.priceIsFrom ? <span className="mr-1 text-ink-soft">{t('from')}</span> : null}
        <span className="text-5xl font-semibold tracking-[-0.04em]">{formatEuros(product.monthlyPriceCents, locale)}</span>
        <span className="text-ink-soft">{t('perMonth')}</span>
      </p>
      <p className="mt-1 text-sm text-ink-faint">
        {t('noVat')}
        {product.minTermMonths ? ` · ${t('minTerm', { months: product.minTermMonths })}` : ''}
        {product.setupFeeCents === 0 && product.category === 'web' ? ` · ${t('noSetup')}` : ''}
      </p>
      <ul className="mt-6 flex-1 space-y-2 text-[0.95rem] text-ink">
        {product.includes[locale].map((i) => (
          <li key={i} className="flex items-start gap-2.5">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-100 text-electric-ink"><CheckIcon className="h-3 w-3" /></span>
            {i}
          </li>
        ))}
      </ul>
      {product.units.length ? (
        <p className="mt-4 text-sm text-ink-soft">
          {product.units.map((u) => `${u.label[locale]}: +${formatEuros(u.unitPriceCents, locale)}${t('perMonth')}`).join(' · ')}
        </p>
      ) : null}
      <Link
        href={{ pathname: '/configurador', query: { p: product.id } }}
        className={cx(
          'mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors',
          featured ? 'bg-action text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] hover:bg-action-hover' : 'bg-white/70 text-ink ring-1 ring-ink/10 hover:bg-white',
        )}
      >
        {tp('choose', { name: product.name[locale] })}
        <ArrowIcon />
      </Link>
    </article>
  );
  if (!featured) return body;
  return (
    <div className="relative">
      <div aria-hidden className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-[radial-gradient(60%_60%_at_40%_20%,rgb(49_200_255/0.3),transparent_70%)] blur-2xl" />
      <div className="h-full rounded-[1.7rem] bg-[linear-gradient(135deg,#ffffff,#93d1ff_30%,#0085f4_55%,#bfe3ff_80%,#ffffff)] p-[1.5px] shadow-[var(--shadow-float)]">{body}</div>
    </div>
  );
}
