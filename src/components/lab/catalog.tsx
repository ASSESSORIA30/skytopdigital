'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { solutionGroups, type SolutionGroup } from '@/content/solutions';
import { labDemos, type LabDemo } from './registry';
import { cx } from './ui-static';
import s from './lab.module.css';

type Filter = 'all' | SolutionGroup;
const GROUPS = Object.keys(solutionGroups) as SolutionGroup[];
const isFilter = (v: string | null): v is Filter => v === 'all' || GROUPS.includes(v as SolutionGroup);

/** Pauses the CSS loops of a preview while it is offscreen. */
function PreviewStage({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setRun(!!e?.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} data-run={run ? 'true' : 'false'} className={cx(s.stage, className)} aria-hidden>
      {children}
    </div>
  );
}

/**
 * Asymmetric rhythm: rows alternate between a full-width feature, unequal pairs and triplets, so a
 * filtered subset still fills each row without gaps.
 */
const PATTERNS: number[][] = [[5, 7], [4, 4, 4], [7, 5], [8, 4], [6, 6]];
function layout(items: LabDemo[]) {
  const out: { demo: LabDemo; span: number; row: number }[] = [];
  let i = 0;
  let row = 0;
  if (items[0]) {
    out.push({ demo: items[0], span: 12, row: row++ });
    i = 1;
  }
  let p = 0;
  while (i < items.length) {
    const left = items.length - i;
    let pat = PATTERNS[p % PATTERNS.length]!;
    if (pat.length > left) pat = left === 1 ? [12] : left === 2 ? [6, 6] : [4, 4, 4];
    pat.forEach((span) => out.push({ demo: items[i++]!, span, row }));
    row++;
    p++;
  }
  return out;
}

const SPAN: Record<number, string> = { 4: 'lg:col-span-4', 5: 'lg:col-span-5', 6: 'lg:col-span-6', 7: 'lg:col-span-7', 8: 'lg:col-span-8', 12: 'md:col-span-2 lg:col-span-12' };

function Tile({ demo, span, index }: { demo: LabDemo; span: number; index: number }) {
  const locale = useLocale() as Locale;
  const t = useTranslations('lab.catalog');
  const feature = span === 12;
  const { Preview } = demo;
  const href = { pathname: '/lab/[demo]' as const, params: { demo: demo.id } };
  return (
    <li
      className={cx(
        'aero-pop group relative isolate flex flex-col justify-end overflow-hidden rounded-[2rem] p-3 shadow-[var(--shadow-float)] ring-1 ring-white/70',
        SPAN[span],
        feature ? 'h-[26rem] md:h-[28rem] lg:h-[30rem] lg:justify-center lg:p-5' : span <= 4 ? 'h-[25rem] lg:h-[26rem]' : 'h-[25rem] lg:h-[27rem]',
      )}
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <PreviewStage
        className={cx(
          'absolute inset-0 -z-10 transition-transform duration-700 ease-[var(--ease-altitude)] group-hover:scale-[1.025]',
          '[&>div]:pb-32',
          feature && 'lg:[&>div]:pb-6 lg:[&>div]:pl-[40%]',
        )}
      >
        <Preview l={locale} />
      </PreviewStage>
      {/* Whole tile is clickable for pointer users; keyboard and AT use the explicit link below. */}
      <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0 z-0" />
      <div className={cx('glass glass-rim pointer-events-none z-10 flex items-end justify-between gap-4 rounded-[1.5rem] p-4 md:p-5', feature && 'lg:max-w-[34%] lg:flex-col lg:items-start lg:self-start lg:p-7')}>
        <div className="min-w-0">
          <p className="text-xs font-medium text-electric-ink">{solutionGroups[demo.group][locale]}</p>
          <h3 className={cx('mt-1 font-semibold tracking-[-0.02em] text-ink', feature ? 'text-2xl lg:text-[2.1rem] lg:font-light lg:leading-[1.05]' : 'text-lg md:text-xl')}>{demo.name[locale]}</h3>
          <p className={cx('mt-1.5 text-sm leading-snug text-ink-soft', feature ? 'line-clamp-2 lg:mt-4 lg:line-clamp-none lg:text-base' : 'line-clamp-2')}>{demo.pitch[locale]}</p>
        </div>
        <Link
          href={href}
          aria-label={t('openAria', { name: demo.name[locale] })}
          className={cx('pointer-events-auto inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-action px-4 text-sm font-medium text-white shadow-[0_10px_24px_-10px_rgb(0_112_224/0.8)] transition-colors hover:bg-action-hover', feature && 'lg:mt-6 lg:min-h-12 lg:px-6 lg:text-base')}
        >
          <span className={cx(!feature && 'sr-only sm:not-sr-only')}>{t('open')}</span>
          <svg viewBox="0 0 20 20" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden><path d="M4 10h11m-4-4.5L15.5 10 11 14.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </Link>
      </div>
    </li>
  );
}

function CatalogView({ filter, onChange }: { filter: Filter; onChange: (f: Filter) => void }) {
  const locale = useLocale() as Locale;
  const t = useTranslations('lab.catalog');
  const items = filter === 'all' ? labDemos : labDemos.filter((d) => d.group === filter);
  const tiles = layout(items);
  const options: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: t('all'), count: labDemos.length },
    ...GROUPS.map((g) => ({ id: g, label: solutionGroups[g][locale], count: labDemos.filter((d) => d.group === g).length })),
  ];
  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label={t('filtersLabel')} className="glass-soft -mx-1 flex gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none] md:mx-0 md:flex-wrap">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={filter === o.id}
              onClick={() => onChange(o.id)}
              className={cx(
                'inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-[background-color,color,box-shadow] duration-300',
                filter === o.id ? 'bg-white text-ink shadow-[0_1px_0_white_inset,0_6px_16px_-6px_rgb(0_60_140/0.4)]' : 'text-ink-soft hover:bg-white/60 hover:text-ink',
              )}
            >
              {o.label}
              <span className={cx('tabular rounded-full px-1.5 text-xs', filter === o.id ? 'bg-sky-100 text-electric-ink' : 'text-ink-faint')}>{o.count}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-ink-faint" aria-live="polite">{t('results', { count: items.length })}</p>
      </div>

      {tiles.length ? (
        <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
          {tiles.map((x, i) => <Tile key={`${filter}-${x.demo.id}`} demo={x.demo} span={x.span} index={i} />)}
        </ul>
      ) : (
        <div className="glass glass-rim mt-6 flex flex-col items-start gap-4 rounded-[2rem] p-8 md:p-12">
          <p className="max-w-[24ch] text-3xl font-light tracking-[-0.02em] text-ink md:text-4xl">{t('emptyTitle')}</p>
          <p className="max-w-[56ch] text-ink-soft">{t('emptyText')}</p>
          <Link href={{ pathname: '/configurador', query: { s: 'seo-growth' } }} className="inline-flex min-h-11 items-center rounded-full bg-action px-6 font-medium text-white hover:bg-action-hover">
            {t('emptyCta')}
          </Link>
        </div>
      )}
    </div>
  );
}

/** Catalog wired to ?c= so a filtered view is linkable. */
export function LabCatalog() {
  const params = useSearchParams();
  const pathname = usePathname();
  const raw = params.get('c');
  const filter: Filter = isFilter(raw) ? raw : 'all';
  const onChange = (f: Filter) => {
    const q = new URLSearchParams(params.toString());
    if (f === 'all') q.delete('c');
    else q.set('c', f);
    const qs = q.toString();
    window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname);
  };
  return <CatalogView filter={filter} onChange={onChange} />;
}

/** Static render used while search params resolve (and in the prerendered HTML). */
export function LabCatalogFallback() {
  return <CatalogView filter="all" onChange={() => {}} />;
}
