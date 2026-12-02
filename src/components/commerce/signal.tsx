'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import type { Quote } from '@/lib/pricing/engine';
import { useReducedMotion } from '@/components/motion/use-reduced-motion';

const SEGMENT_COLORS = ['#0070e0', '#31c8ff', '#0a4fa3', '#93d1ff', '#2e9bff', '#001852', '#bfe3ff'];

/** Rolls a number towards its new value (instant with reduced motion). Display only: amounts come from the engine. */
export function useRollingNumber(value: number) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const obj = useRef({ v: value });
  useEffect(() => {
    if (reduced) {
      obj.current.v = value;
      queueMicrotask(() => setShown(value));
      return;
    }
    const tween = gsap.to(obj.current, { v: value, duration: 0.7, ease: 'expo.out', onUpdate: () => setShown(Math.round(obj.current.v)) });
    return () => {
      tween.kill();
    };
  }, [value, reduced]);
  return shown;
}

/**
 * Instrument strip: one segment per quote line, proportional to its monthly amount, so the visitor
 * sees what the total is made of. Decorative; the same information is listed as text next to it.
 */
export function SignalMeter({ quote, className }: { quote: Quote; className?: string }) {
  const total = quote.lines.reduce((s, l) => s + l.monthlyCents, 0);
  return (
    <div aria-hidden className={`flex h-2.5 w-full gap-[3px] overflow-hidden rounded-full bg-sky-100/80 ${className ?? ''}`}>
      {total > 0
        ? quote.lines.map((l, i) => (
            <span
              key={l.productId}
              className="h-full rounded-full transition-[flex-grow] duration-700 ease-[var(--ease-altitude)]"
              style={{ flexGrow: l.monthlyCents, flexBasis: 0, background: SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
            />
          ))
        : null}
    </div>
  );
}

export const segmentColor = (i: number) => SEGMENT_COLORS[i % SEGMENT_COLORS.length];
