import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import type { Product } from '@/lib/catalog/types';
import { formatEuros } from '@/lib/pricing/engine';
import { cx } from '@/components/aero/mockups';
import { CheckIcon } from '@/components/commerce/sky-stage';

type Row = { label: string; values: string[] };
/** Column order of `compareRows.values` in the messages. */
const VALUE_ORDER = ['web-essential', 'web-premium', 'web-signature', 'business-360'];

/**
 * Web plans side by side. Price, term and setup fee come from the catalog; the feature rows are
 * editorial copy (messages/{ca,es}/plans.json → compareRows) and must match the catalog inclusions.
 */
export async function CompareTable({ plans, locale }: { plans: Product[]; locale: Locale }) {
  const t = await getTranslations('plans');
  const tp = await getTranslations('common.price');
  const rows = t.raw('compareRows') as Row[];
  const hi = plans.findIndex((p) => p.highlight);

  const cell = (v: string | undefined) =>
    v === 'yes' ? (
      <span className="inline-grid h-6 w-6 place-items-center rounded-full bg-sky-100 text-electric-ink"><CheckIcon className="h-3.5 w-3.5" /><span className="sr-only">{t('yes')}</span></span>
    ) : v === 'no' || !v ? (
      <span className="text-ink-faint"><span aria-hidden>—</span><span className="sr-only">{t('no')}</span></span>
    ) : (
      v
    );

  return (
    <div role="region" aria-label={t('compareScroll')} tabIndex={0} className="glass glass-rim overflow-x-auto rounded-[1.75rem] focus-visible:outline-offset-4">
      <table className="w-full min-w-[40rem] md:min-w-[46rem] border-separate border-spacing-0 text-left text-[0.95rem]">
        <caption className="sr-only">{t('compareCaption')}</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 w-[8.5rem] bg-white/85 px-4 md:w-[24%] md:px-5 py-5 text-sm font-medium text-ink-soft backdrop-blur md:px-7">{t('feature')}</th>
            {plans.map((p, i) => (
              <th key={p.id} scope="col" className={cx('px-4 py-5 align-bottom', i === hi && 'bg-sky-50/90')}>
                {i === hi ? <span className="mb-2 block w-fit rounded-full bg-action px-2 py-0.5 text-[0.7rem] font-medium text-white">{t('recommended')}</span> : null}
                <span className="block text-lg font-semibold text-ink">{p.name[locale]}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-ink">
          <tr>
            <th scope="row" className="sticky left-0 z-10 border-t border-line bg-white/85 px-4 py-4 text-sm font-medium shadow-[1px_0_0_var(--color-line)] md:px-5 md:text-[0.95rem] backdrop-blur md:px-7">{t('rows.price')}</th>
            {plans.map((p, i) => (
              <td key={p.id} className={cx('tabular border-t border-line px-4 py-4', i === hi && 'bg-sky-50/90')}>
                {p.priceIsFrom ? <span className="mr-1 text-sm text-ink-soft">{tp('from')}</span> : null}
                <span className="text-2xl font-semibold tracking-tight">{formatEuros(p.monthlyPriceCents, locale)}</span>
                <span className="text-ink-soft">{tp('perMonth')}</span>
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="sticky left-0 z-10 border-t border-line bg-white/85 px-4 py-4 text-sm font-medium shadow-[1px_0_0_var(--color-line)] md:px-5 md:text-[0.95rem] backdrop-blur md:px-7">{t('rows.term')}</th>
            {plans.map((p, i) => <td key={p.id} className={cx('tabular border-t border-line px-4 py-4', i === hi && 'bg-sky-50/90')}>{t('rows.termValue', { months: p.minTermMonths })}</td>)}
          </tr>
          <tr>
            <th scope="row" className="sticky left-0 z-10 border-t border-line bg-white/85 px-4 py-4 text-sm font-medium shadow-[1px_0_0_var(--color-line)] md:px-5 md:text-[0.95rem] backdrop-blur md:px-7">{t('rows.setup')}</th>
            {plans.map((p, i) => <td key={p.id} className={cx('tabular border-t border-line px-4 py-4', i === hi && 'bg-sky-50/90')}>{p.setupFeeCents === 0 ? t('rows.setupValue') : formatEuros(p.setupFeeCents, locale)}</td>)}
          </tr>
          {rows.map((r, ri) => (
            <tr key={r.label}>
              <th scope="row" className={cx('sticky left-0 z-10 border-t border-line bg-white/85 px-4 py-4 text-sm font-medium shadow-[1px_0_0_var(--color-line)] md:px-5 md:text-[0.95rem] backdrop-blur md:px-7', ri === rows.length - 1 && 'rounded-bl-[1.75rem]')}>{r.label}</th>
              {plans.map((p, i) => (
                <td key={p.id} className={cx('border-t border-line px-4 py-4 text-ink-soft', i === hi && 'bg-sky-50/90 text-ink')}>{cell(r.values[VALUE_ORDER.indexOf(p.id)])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
