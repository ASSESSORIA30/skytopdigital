import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Product } from '@/lib/catalog/types';
import { comparePlan, KEY_ROWS, publicPlans, ROWS, type RowKey } from '@/lib/catalog/compare';
import { formatEuros } from '@/lib/pricing/engine';

/**
 * The three web plans as ONE editorial composition: a shared sheet with a column per plan and the
 * rows that differ aligned across columns (CSS subgrid), so the eye compares instead of reading
 * three cards. Every value is a line of the catalog; the price is the catalog's monthly fee.
 *
 *   compact (home): name, price, the rows that decide (pages, languages, changes), choose.
 *   full (Tarifes): every row, plus the catalog lines that fit no row ("also includes").
 */
export async function PlanSheet({ products, locale, variant = 'compact' }: { products: Product[]; locale: Locale; variant?: 'compact' | 'full' }) {
  const t = await getTranslations('plans');
  const tp = await getTranslations('common.price');
  const full = variant === 'full';
  const rows: RowKey[] = full ? ROWS.map((r) => r.key) : KEY_ROWS;
  const plans = publicPlans(products).map((p) => comparePlan(p, locale));
  // header + price + rows + (also includes) + action
  const span = 2 + rows.length + (full ? 1 : 0) + 1;
  const subgrid = 'lg:grid lg:grid-rows-subgrid';
  const spanStyle = { gridRow: `span ${span}` };
  const minTerm = plans[0]?.product.minTermMonths ?? 24;

  return (
    <div className="rounded-[2.25rem] bg-white p-2 shadow-[0_0_0_1px_rgb(10_26_58/0.07),0_50px_90px_-60px_rgb(0_50_130/0.55)] sm:p-3">
      <div className={`grid lg:gap-x-0 ${full ? 'lg:grid-cols-[minmax(9rem,0.62fr)_repeat(3,minmax(0,1fr))]' : 'lg:grid-cols-3'}`}>
        {full ? (
          <div aria-hidden className={`hidden ${subgrid} text-sm text-ink-faint`} style={spanStyle}>
            <div />
            <div />
            {rows.map((k) => <div key={k} className="border-t border-line py-4 pl-5 pr-3">{t(`rows.${k}`)}</div>)}
            <div className="border-t border-line py-4 pl-5 pr-3">{t('also')}</div>
            <div />
          </div>
        ) : null}

        {plans.map(({ product: p, rows: values, extras }, i) => {
          const featured = p.highlight;
          const name = p.name[locale].replace(/^Web\s+/, '');
          return (
            <article
              key={p.id}
              aria-labelledby={`plan-${variant}-${p.id}`}
              className={`${subgrid} relative px-5 py-7 sm:px-7 lg:py-9 ${i > 0 ? 'border-t border-line lg:border-t-0' : ''} ${featured ? 'z-10 rounded-[1.75rem] bg-[linear-gradient(180deg,#eaf5ff,#f6fbff_70%)] shadow-[0_0_0_1px_rgb(0_112_224/0.18)] max-lg:my-1' : ''} ${i > 0 && !featured && !plans[i - 1]?.product.highlight ? 'lg:border-l' : ''}`}
              style={spanStyle}
            >
              <header>
                <p className="flex h-5 items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-electric-ink">
                  <span className="tabular">0{i + 1}</span>
                  {featured ? <><span aria-hidden className="h-px w-6 bg-current" />{t('recommended')}</> : null}
                </p>
                <h3 id={`plan-${variant}-${p.id}`} className="mt-4 text-ink">
                  <span className="block text-sm font-medium tracking-wide text-ink-faint">Web</span>
                  <span className="block font-light tracking-[-0.045em] [font-size:clamp(2.4rem,1.9rem+1.6vw,3.4rem)] [line-height:0.95]">{name}</span>
                </h3>
                <p className="mt-4 max-w-[34ch] text-[0.95rem] leading-snug text-ink-soft">{p.summary[locale]}</p>
              </header>

              <p className="mt-6 flex items-baseline gap-1.5 self-end text-navy lg:mt-8">
                <span className="tabular font-semibold tracking-[-0.05em] [font-size:clamp(2.9rem,2.3rem+1.8vw,4.1rem)] [line-height:1]">{formatEuros(p.monthlyPriceCents, locale)}</span>
                <span className="text-base text-ink-soft">{tp('perMonth')}</span>
              </p>

              <dl className="mt-6 lg:contents">
                {rows.map((k) => (
                  <div key={k} className={`border-t border-line py-3.5 lg:py-4 ${full ? 'grid gap-x-4 gap-y-0.5 min-[420px]:grid-cols-[minmax(6.5rem,0.8fr)_minmax(0,1.6fr)] lg:block' : ''}`}>
                    <dt className={full ? 'text-sm text-ink-faint lg:sr-only' : 'sr-only'}>{t(`rows.${k}`)}</dt>
                    <dd className="text-[0.95rem] leading-snug text-ink hyphens-auto [overflow-wrap:anywhere]">
                      {values[k].length ? values[k].join(' · ') : <><span aria-hidden className="text-ink-faint">—</span><span className="sr-only">{t('none')}</span></>}
                    </dd>
                  </div>
                ))}
              </dl>

              {full ? (
                <div className="border-t border-line py-3.5 lg:py-4">
                  <p className="text-sm text-ink-faint lg:sr-only">{t('also')}</p>
                  <ul className="mt-1.5 space-y-1 text-[0.95rem] leading-snug text-ink lg:mt-0">
                    {extras.map((x) => <li key={x}>{x}</li>)}
                  </ul>
                </div>
              ) : null}

              <div className="mt-6 self-end lg:mt-8">
                <Link
                  href={{ pathname: '/configurador', query: { p: p.id } }}
                  className={`group inline-flex min-h-12 w-full items-center justify-between gap-3 rounded-full py-2 pl-5 pr-2 text-[0.95rem] font-medium sm:pl-6 sm:text-base transition-colors ${featured ? 'bg-navy text-white hover:bg-action' : 'bg-white text-navy shadow-[inset_0_0_0_1px_rgb(0_24_82/0.22)] hover:bg-sky-50'}`}
                >
                  {t('choose', { name })}
                  <span aria-hidden className={`grid h-9 w-9 place-items-center rounded-full transition-transform duration-500 group-hover:rotate-45 ${featured ? 'bg-white text-navy' : 'bg-navy text-white'}`}>
                    <svg viewBox="0 0 20 20" width="16" height="16"><path d="M5 15L15 5M7 5h8v8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
      <p className="px-5 pb-4 pt-3 text-sm text-ink-faint sm:px-7">{t('conditions', { vat: tp('noVat'), term: tp('minTerm', { months: minTerm }), setup: tp('noSetup') })}</p>
    </div>
  );
}
