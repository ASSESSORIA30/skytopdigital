'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useLocale } from 'next-intl';
import type { Locale } from '@/i18n/routing';
import { cx } from './ui-static';

export { cx };

/**
 * Shared building blocks for SkyTop Lab demos. Everything here is client-only state: no network,
 * no storage, no real data.
 */


/** Picks the dictionary for the active locale. Each demo keeps its own ca/es copy (typed for parity). */
export function useCopy<T>(dict: Record<Locale, T>): T {
  const locale = useLocale() as Locale;
  return dict[locale];
}

export function useLabLocale() {
  return useLocale() as Locale;
}

export function money(locale: Locale, n: number, digits = 0) {
  return new Intl.NumberFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
}

export function num(locale: Locale, n: number, digits = 0) {
  return new Intl.NumberFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
}

const rmQuery = '(prefers-reduced-motion: reduce)';
const rmSubscribe = (cb: () => void) => {
  const m = window.matchMedia(rmQuery);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};
export function useReduced() {
  return useSyncExternalStore(rmSubscribe, () => window.matchMedia(rmQuery).matches, () => true);
}

/** Animated number that eases towards `value` (instant with reduced motion). */
export function useCountUp(value: number, duration = 700) {
  const reduced = useReduced();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduced) {
      from.current = value;
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      const v = a + (value - a) * e;
      from.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, reduced]);
  return shown;
}

/** setTimeout helper that cleans up on unmount and can be cleared on demand. */
export function useTimers() {
  const ids = useRef<number[]>([]);
  const clear = useCallback(() => {
    ids.current.forEach((id) => window.clearTimeout(id));
    ids.current = [];
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      ids.current = ids.current.filter((x) => x !== id);
      fn();
    }, ms);
    ids.current.push(id);
  }, []);
  useEffect(() => clear, [clear]);
  return { later, clear };
}

/** Segmented control built on native radio inputs (keyboard and screen readers for free). */
export function Segmented<T extends string>({ legend, name, value, options, onChange, className, size = 'md', hideLegend }: {
  legend: string;
  name: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  className?: string;
  size?: 'sm' | 'md';
  hideLegend?: boolean;
}) {
  return (
    <fieldset className={cx('min-w-0', className)}>
      <legend className={cx('mb-1.5 text-xs font-medium text-ink-soft', hideLegend && 'sr-only')}>{legend}</legend>
      <div className="flex flex-wrap gap-1 rounded-full bg-white/55 p-1 shadow-[inset_0_0_0_1px_rgb(10_26_58/0.08)]">
        {options.map((o) => (
          <label key={o.value} className="relative min-w-0 flex-1">
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="peer absolute inset-0 cursor-pointer opacity-0" />
            <span
              className={cx(
                'pointer-events-none flex items-center justify-center whitespace-nowrap rounded-full text-center font-medium transition-[background-color,color,box-shadow] duration-300 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action',
                size === 'sm' ? 'min-h-7 px-2.5 text-xs' : 'min-h-9 px-3.5 text-sm',
                value === o.value ? 'bg-white text-ink shadow-[0_1px_0_white_inset,0_4px_12px_-4px_rgb(0_60_140/0.35)]' : 'text-ink-soft peer-hover:text-ink',
              )}
            >
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const btn = {
  primary: 'inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-action px-5 text-sm font-medium text-white shadow-[0_10px_24px_-10px_rgb(0_112_224/0.8)] transition-colors hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-50',
  ghost: 'inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-white/70 px-4 text-sm font-medium text-ink shadow-[inset_0_0_0_1px_rgb(10_26_58/0.1)] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50',
  chip: 'inline-flex min-h-8 items-center rounded-full bg-white/80 px-3.5 text-sm text-electric-ink shadow-[inset_0_0_0_1px_rgb(0_112_224/0.25)] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50',
};

/** Small "fictitious data" pill shown inside demos. */
export function FakeTag({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-electric-ink', className)}>{children}</span>;
}

/** Glass panel used across demos. */
export function Panel({ children, className, as: As = 'div', ...rest }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'aside' } & Record<string, unknown>) {
  return (
    <As className={cx('glass glass-rim rounded-[1.4rem]', className)} {...rest}>
      {children}
    </As>
  );
}

/** Polite live region for announcements (moves, results). */
export function Announcer({ message }: { message: string }) {
  return (
    <p className="sr-only" aria-live="polite" aria-atomic="true">
      {message}
    </p>
  );
}

/** Deterministic pseudo-random generator (demo data must be stable between renders). */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
