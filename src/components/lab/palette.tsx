'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { solutionGroups } from '@/content/solutions';
import { labDemos } from './registry';
import { cx } from './ui-static';

const fold = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Glass quick-launcher for the Lab intro: type to narrow the demos and open one. Press "/" anywhere
 * on the page to focus it. Results are plain links (Tab order), the list is announced politely.
 */
export function LabPalette() {
  const t = useTranslations('lab.palette');
  const tc = useTranslations('lab.catalog');
  const locale = useLocale() as Locale;
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const needle = fold(q.trim());
  const results = labDemos.filter((d) => !needle || fold(`${d.name[locale]} ${d.pitch[locale]} ${solutionGroups[d.group][locale]}`).includes(needle));

  return (
    <div className="glass glass-rim w-full max-w-md rounded-[1.75rem] p-2">
      <label htmlFor={`${id}-q`} className="sr-only">{t('label')}</label>
      <div className="flex items-center gap-3 rounded-[1.3rem] bg-white/70 px-4">
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M13.2 13.2L17 17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
        <input
          ref={input}
          id={`${id}-q`}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('placeholder')}
          aria-describedby={`${id}-hint`}
          aria-controls={`${id}-list`}
          autoComplete="off"
          className="min-h-12 w-full bg-transparent text-base text-ink outline-none placeholder:text-ink-faint"
        />
        <kbd aria-hidden className="hidden rounded-md bg-white px-1.5 py-0.5 text-xs text-ink-faint shadow-[inset_0_0_0_1px_rgb(10_26_58/0.12)] sm:block">/</kbd>
      </div>
      <p id={`${id}-hint`} className="sr-only">{t('hint')}</p>
      <ul id={`${id}-list`} className="mt-1 max-h-[17.5rem] overflow-y-auto p-1" data-lenis-prevent>
        {results.map((d) => (
          <li key={d.id}>
            <Link
              href={{ pathname: '/lab/[demo]', params: { demo: d.id } }}
              className="group flex min-h-11 items-center gap-3 rounded-2xl px-3 py-2 transition-colors hover:bg-white/80 focus-visible:bg-white/80"
            >
              <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[11px] font-semibold', d.group === 'ai' ? 'bg-navy text-white' : d.group === 'web' ? 'bg-sky-200 text-navy' : 'bg-action text-white')} aria-hidden>
                {d.name[locale].slice(0, 2)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{d.name[locale]}</span>
                <span className="block truncate text-xs text-ink-faint">{solutionGroups[d.group][locale]}</span>
              </span>
              <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-ink-faint opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden><path d="M4 10h11m-4-4.5L15.5 10 11 14.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
          </li>
        ))}
        {!results.length ? <li className="px-3 py-4 text-sm text-ink-soft">{t('none')}</li> : null}
      </ul>
      <p className="sr-only" aria-live="polite">{needle ? tc('results', { count: results.length }) : ''}</p>
    </div>
  );
}
