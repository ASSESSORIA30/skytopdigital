import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Catalog } from '@/lib/catalog/types';
import type { Solution } from '@/content/solutions';
import { services } from '@/content/services';
import { computeQuote, formatEuros } from '@/lib/pricing/engine';
import { ArrowIcon } from '@/components/commerce/sky-stage';
import { cx } from '@/components/aero/mockups';

/** Starting monthly amount of a solution, computed by the pricing engine from its catalog products. */
export function solutionFromCents(solution: Solution, catalog: Catalog) {
  const q = computeQuote({ items: solution.preselect }, catalog);
  return q.issues.length || !q.lines.length ? null : q.netCents;
}

/**
 * Solutions as an editorial list in one glass sheet. Each row leads to the configurator with the
 * solution preselected (?s=), to its service page and, when there is one, to its Lab demo.
 */
export async function SolutionRows({ items, catalog, locale, showService = true, className }: { items: Solution[]; catalog: Catalog; locale: Locale; showService?: boolean; className?: string }) {
  const t = await getTranslations('services.solution');
  const tp = await getTranslations('common.price');
  return (
    <ul className={cx('glass glass-rim divide-y divide-line rounded-[1.75rem] px-5 md:px-8', className)}>
      {items.map((s) => {
        const from = solutionFromCents(s, catalog);
        const svc = services.find((x) => x.key === s.service);
        return (
          <li key={s.id} id={`solucio-${s.id}`} className="grid scroll-mt-28 gap-x-8 gap-y-3 py-6 md:grid-cols-[minmax(0,1.4fr)_auto] md:items-center">
            <div>
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-ink md:text-2xl">{s.name[locale]}</h3>
              <p className="mt-1 text-ink-soft">{s.pitch[locale]}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                {showService && svc ? (
                  <Link href={{ pathname: '/serveis/[slug]', params: { slug: svc.slug[locale] } }} className="text-ink-soft underline decoration-ink/20 underline-offset-4 hover:text-ink hover:decoration-ink">
                    {t('service')}: {svc.name[locale]}
                  </Link>
                ) : null}
                {s.demo ? (
                  <Link href={{ pathname: '/lab/[demo]', params: { demo: s.demo } }} className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-medium text-electric-ink hover:bg-sky-200">
                    <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-electric" />
                    {t('demo')}
                    <span className="sr-only">: {s.name[locale]}</span>
                  </Link>
                ) : null}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 md:flex-col md:items-end">
              {from !== null ? (
                <p className="tabular whitespace-nowrap text-ink" title={t('estimate')}>
                  <span className="mr-1 text-sm text-ink-soft">{tp('from')}</span>
                  <span className="text-2xl font-semibold tracking-tight">{formatEuros(from, locale)}</span>
                  <span className="text-ink-soft">{tp('perMonth')}</span>
                </p>
              ) : null}
              <Link href={{ pathname: '/configurador', query: { s: s.id } }} className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-white/80 px-4 text-sm font-medium text-ink ring-1 ring-ink/10 transition-colors hover:bg-action hover:text-white hover:ring-action">
                {t('configure')}
                <span className="sr-only">: {s.name[locale]}</span>
                <ArrowIcon className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
