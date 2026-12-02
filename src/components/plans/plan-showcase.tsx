import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Product } from '@/lib/catalog/types';
import { formatEuros } from '@/lib/pricing/engine';
import { BrowserWindow, MiniSite, cx } from '@/components/aero/mockups';
import { ArrowIcon, CheckIcon } from '@/components/commerce/sky-stage';

/**
 * Price ladder: the four web plans as stops on a single glass rail. The recommended stop sits higher,
 * as if lifted off the rail. Each stop jumps to its plan below.
 */
export async function PlanRail({ plans, locale }: { plans: Product[]; locale: Locale }) {
  const t = await getTranslations('plans');
  const tp = await getTranslations('common.price');
  return (
    <nav aria-label={t('railLabel')} className="glass glass-rim rounded-[1.75rem] px-2 py-3 md:px-4">
      <ol className="relative grid grid-cols-4">
        <span aria-hidden className="absolute inset-x-[12.5%] top-[1.35rem] h-[2px] rounded-full bg-linear-to-r from-sky-200 via-electric to-navy-500" />
        {plans.map((p) => (
          <li key={p.id} className="relative flex justify-center">
            <a
              href={`#plan-${p.id}`}
              className={cx(
                'group flex w-full max-w-[12rem] flex-col items-center rounded-2xl px-1 pb-2 pt-0.5 text-center transition-[transform,background-color,box-shadow] duration-500 ease-[var(--ease-altitude)] hover:-translate-y-0.5 hover:bg-white/60',
                p.highlight && 'md:-translate-y-1 md:bg-white/80 md:shadow-[var(--shadow-float)]',
              )}
            >
              <span aria-hidden className={cx('mt-3 grid place-items-center rounded-full', p.highlight ? 'h-5 w-5 bg-action shadow-[0_0_0_6px_rgb(0_112_224/0.15)]' : 'h-3.5 w-3.5 border-2 border-electric bg-white')}>
                {p.highlight ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
              </span>
              <span className="mt-2 text-[0.8rem] font-medium leading-tight text-ink sm:text-sm">{p.name[locale]}</span>
              <span className="tabular mt-0.5 text-[0.8rem] text-ink-soft sm:text-sm">
                {p.priceIsFrom ? <span className="max-sm:hidden">{tp('from')} </span> : null}
                <span className="font-semibold text-ink">{formatEuros(p.monthlyPriceCents, locale)}</span>
                <span className="max-sm:sr-only">{tp('perMonth')}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The recommended plan gets its own composition; the others orbit it as compact glass rows. */
export async function PlanShowcase({ plans, locale, termMonths }: { plans: Product[]; locale: Locale; termMonths: number }) {
  const t = await getTranslations('plans');
  const tp = await getTranslations('common.price');
  const featured = plans.find((p) => p.highlight) ?? plans[0];
  if (!featured) return null;
  const others = plans.filter((p) => p !== featured);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-8">
      {/* Featured plan: gradient-rim glass with a glow, the price as the hero. */}
      <article id={`plan-${featured.id}`} aria-labelledby={`plan-${featured.id}-name`} className="relative scroll-mt-28">
        <div aria-hidden className="absolute -inset-6 -z-10 rounded-[3rem] bg-[radial-gradient(60%_60%_at_30%_20%,rgb(49_200_255/0.35),transparent_70%),radial-gradient(50%_50%_at_80%_90%,rgb(0_112_224/0.25),transparent_70%)] blur-2xl" />
        <div className="h-full rounded-[2.1rem] bg-[linear-gradient(135deg,#ffffff,#93d1ff_30%,#0085f4_55%,#bfe3ff_80%,#ffffff)] p-[1.5px] shadow-[var(--shadow-float)]">
          <div className="relative grid h-full gap-8 overflow-hidden rounded-[2rem] bg-[linear-gradient(180deg,rgb(255_255_255/0.92),rgb(255_255_255/0.78))] p-7 backdrop-blur-xl md:grid-cols-[1.05fr_1fr] md:p-10">
            <div className="flex flex-col">
              <p className="inline-flex w-fit items-center gap-2 rounded-full bg-action px-3 py-1 text-xs font-medium text-white">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />
                {t('recommended')}
              </p>
              <h3 id={`plan-${featured.id}-name`} className="mt-6 text-4xl font-semibold tracking-[-0.03em] text-ink md:text-5xl">{featured.name[locale]}</h3>
              <p className="mt-3 max-w-[34ch] text-ink-soft">{featured.summary[locale]}</p>
              <p className="tabular mt-8 flex items-end gap-1 text-ink">
                {featured.priceIsFrom ? <span className="mb-3 mr-1 text-ink-soft">{tp('from')}</span> : null}
                <span className="font-semibold leading-none tracking-[-0.05em] [font-size:clamp(4rem,2.6rem+4vw,6.5rem)]">{formatEuros(featured.monthlyPriceCents, locale)}</span>
                <span className="mb-2 text-xl text-ink-soft">{tp('perMonth')}</span>
              </p>
              <p className="mt-3 text-sm text-ink-faint">
                {tp('noVat')} · {tp('minTerm', { months: featured.minTermMonths || termMonths })}
                {featured.setupFeeCents === 0 ? ` · ${tp('noSetup')}` : ''}
              </p>
              <div className="mt-auto flex flex-wrap gap-3 pt-8">
                <Link href={{ pathname: '/configurador', query: { p: featured.id } }} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-action px-6 font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] transition-colors hover:bg-action-hover">
                  {t('choose', { name: featured.name[locale] })}
                  <ArrowIcon />
                </Link>
                <a href="#compare" className="inline-flex min-h-12 items-center rounded-full bg-white/70 px-5 text-ink ring-1 ring-ink/10 hover:bg-white">{t('compare')}</a>
              </div>
            </div>
            <div className="relative">
              <h4 className="text-sm font-semibold text-electric-ink">{t('includes')}</h4>
              <ul className="mt-4 space-y-2.5">
                {featured.includes[locale].map((i) => (
                  <li key={i} className="flex items-start gap-3 text-[0.97rem] text-ink">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-100 text-electric-ink"><CheckIcon className="h-3 w-3" /></span>
                    {i}
                  </li>
                ))}
              </ul>
              <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-24 hidden w-[17rem] rotate-[-6deg] opacity-90 xl:block">
                <BrowserWindow url="premium.demo"><MiniSite headline="Premium" /></BrowserWindow>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* The other plans: compact glass rows, ordered by price. */}
      <div className="flex flex-col gap-4">
        {others.map((p) => {
          const isBundle = p.category === 'bundle';
          return (
            <article key={p.id} id={`plan-${p.id}`} aria-labelledby={`plan-${p.id}-name`} className={cx('glass glass-rim flex flex-1 scroll-mt-28 flex-col rounded-[1.6rem] p-6', isBundle && 'glass-tint')}>
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div>
                  {isBundle ? <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-electric-ink">{t('bundle')}</p> : null}
                  <h3 id={`plan-${p.id}-name`} className="text-2xl font-semibold tracking-[-0.02em] text-ink">{p.name[locale]}</h3>
                </div>
                <p className="tabular text-right text-ink">
                  {p.priceIsFrom ? <span className="mr-1 text-sm text-ink-soft">{tp('from')}</span> : null}
                  <span className="text-3xl font-semibold tracking-[-0.03em]">{formatEuros(p.monthlyPriceCents, locale)}</span>
                  <span className="text-ink-soft">{tp('perMonth')}</span>
                </p>
              </div>
              <p className="mt-2 text-[0.97rem] text-ink-soft">{p.summary[locale]}</p>
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {p.limits.map((l) => (
                  <li key={l.key} className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-medium text-electric-ink ring-1 ring-sky-200">{l.label[locale]}</li>
                ))}
              </ul>
              <Link href={{ pathname: '/configurador', query: { p: p.id } }} className="group mt-auto inline-flex items-center gap-2 pt-5 text-sm font-medium text-electric-ink hover:text-navy">
                {t('choose', { name: p.name[locale] })}
                <ArrowIcon className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
