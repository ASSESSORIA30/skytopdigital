'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { labDemos, type DemoId } from './registry';
import { cx } from './ui-static';

function Loading() {
  const t = useTranslations('lab.demo');
  return (
    <div className="grid h-full min-h-[28rem] place-items-center" role="status">
      <span className="flex items-center gap-3 text-sm text-ink-soft">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-sky-200 border-t-action motion-reduce:animate-none" aria-hidden />
        {t('loading')}
      </span>
    </div>
  );
}

/** One lazily loaded chunk per demo: the catalog and other demos never pay for it. */
const DEMOS = Object.fromEntries(labDemos.map((d) => [d.id, dynamic(d.load, { ssr: false, loading: () => <Loading /> })])) as Record<DemoId, ComponentType>;

/**
 * Full-viewport demo frame: compact glass bar (back, name, badge, fullscreen, CTA), the interactive
 * demo inside a glass frame and the explanation panel. Fullscreen uses the Fullscreen API and falls
 * back to a fixed overlay (iPhone Safari) that Escape closes.
 */
export function DemoShell({ id, name, solutionId, aside }: { id: DemoId; name: string; solutionId: string; aside: ReactNode }) {
  const t = useTranslations('lab.demo');
  const root = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [native, setNative] = useState(false);
  const [pseudo, setPseudo] = useState(false);
  const full = native || pseudo;
  const Demo = DEMOS[id];

  useEffect(() => {
    const onChange = () => setNative(document.fullscreenElement === root.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    if (!pseudo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPseudo(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [pseudo]);

  const toggle = useCallback(async () => {
    if (native) {
      await document.exitFullscreen().catch(() => {});
      return;
    }
    if (pseudo) {
      setPseudo(false);
      return;
    }
    const el = root.current;
    if (el && document.fullscreenEnabled && el.requestFullscreen) {
      try {
        await el.requestFullscreen({ navigationUI: 'hide' });
        return;
      } catch {
        /* fall through to the overlay */
      }
    }
    setPseudo(true);
  }, [native, pseudo]);

  return (
    <div
      ref={root}
      className={cx('flex flex-col gap-3', full && 'sky-backdrop fixed inset-0 z-[80] p-2 sm:p-3')}
      role={pseudo ? 'dialog' : undefined}
      aria-modal={pseudo || undefined}
      aria-label={pseudo ? name : undefined}
    >
      <div className="glass glass-rim flex min-h-14 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-1.5 sm:gap-3">
        <Link href="/lab" className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/70 px-3 text-sm font-medium text-ink transition-colors hover:bg-white sm:px-4">
          <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M16 10H5m4-4.5L4.5 10 9 14.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="sr-only sm:not-sr-only">{t('back')}</span>
        </Link>
        <h1 className="min-w-0 truncate text-base font-semibold tracking-tight text-ink sm:text-lg">{name}</h1>
        <span className="hidden shrink-0 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-medium text-electric-ink sm:inline">{t('fictitious')}</span>
        <span className="flex-1" />
        <button
          ref={toggleRef}
          type="button"
          onClick={toggle}
          aria-pressed={full}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-white/70 px-3 text-sm font-medium text-ink transition-colors hover:bg-white"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
            {full ? (
              <path d="M8 3v5H3m14 0h-5V3m0 14v-5h5M3 12h5v5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </svg>
          <span className="sr-only md:not-sr-only">{full ? t('exitFullscreen') : t('fullscreen')}</span>
        </button>
        <Link href={{ pathname: '/configurador', query: { s: solutionId } }} className="hidden min-h-10 shrink-0 items-center rounded-full bg-action px-5 text-sm font-medium text-white shadow-[0_8px_20px_-8px_rgb(0_112_224/0.8)] transition-colors hover:bg-action-hover md:inline-flex">
          {t('cta')}
        </Link>
      </div>

      <div className={cx('grid min-h-0 grid-cols-1 gap-3', full ? 'flex-1' : 'lg:grid-cols-[minmax(0,1fr)_22rem]')}>
        <section
          aria-label={t('frameLabel', { name })}
          className={cx('glass glass-rim min-h-0 rounded-[2rem] p-1.5 sm:p-2', full ? 'h-full' : 'lg:h-[calc(100svh-var(--header-h)-6.25rem)] lg:min-h-[38rem]')}
        >
          <div className="h-full overflow-auto overscroll-contain rounded-[1.6rem] bg-white/35" data-lenis-prevent>
            <Demo />
          </div>
        </section>
        {full ? null : aside}
      </div>
    </div>
  );
}
