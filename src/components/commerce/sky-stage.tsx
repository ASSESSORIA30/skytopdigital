import type { ReactNode } from 'react';
import { cx } from '@/components/aero/mockups';

/**
 * Daylight stage for the commercial pages: the Aero sky with a soft light veil and a fade into the
 * canvas, so glass panels placed on it have something rich to refract.
 */
export function SkyStage({ children, className, as: Tag = 'div', fadeTop = false, 'aria-labelledby': labelledBy }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'header'; fadeTop?: boolean; 'aria-labelledby'?: string }) {
  return (
    <Tag className={cx('relative isolate overflow-hidden', className)} aria-labelledby={labelledBy}>
      <div aria-hidden className="sky-backdrop absolute inset-0 -z-20" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-white/70 via-white/25 to-white/0" />
      {fadeTop ? <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-48 bg-linear-to-b from-canvas to-canvas/0" /> : null}
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-56 bg-linear-to-b from-canvas/0 to-canvas" />
      {children}
    </Tag>
  );
}

/** Two-weight display heading used by the hero: a light first line and a navy second line. */
export function DisplayTitle({ line1, line2, as: Tag = 'h1', id, size = 'xl' }: { line1: ReactNode; line2: ReactNode; as?: 'h1' | 'h2'; id?: string; size?: 'xl' | 'lg' }) {
  const fs = size === 'xl' ? '[font-size:clamp(2.6rem,1.1rem+5.6vw,6.6rem)]' : '[font-size:clamp(2.1rem,1.1rem+3.4vw,4.4rem)]';
  return (
    <Tag id={id} className={cx('text-ink [line-height:0.98]', fs)}>
      <span className="block font-light tracking-[-0.035em]">{line1}</span>
      <span className="block font-semibold tracking-[-0.04em] text-navy">{line2}</span>
    </Tag>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="glass-soft inline-flex items-center gap-2 rounded-full py-1.5 pl-2 pr-4 text-sm text-ink-soft"><span aria-hidden className="h-2 w-2 rounded-full bg-electric shadow-[0_0_0_4px_rgb(0_133_244/0.15)]" />{children}</p>;
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={cx('h-4 w-4', className)}>
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={cx('h-4 w-4', className)}>
      <path d="M4 10h11m-4-4.5L15.5 10 11 14.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
