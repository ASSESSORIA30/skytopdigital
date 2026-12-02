'use client';

import { useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { cx } from '@/components/aero/mockups';

export interface CarouselItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  href: ReactNode;
  media: ReactNode;
}

/**
 * visionOS-style 3D carousel: the active item faces the viewer, neighbours turn away in depth.
 * Pointer drag, arrow buttons and keyboard arrows all move it; every item stays a real link.
 */
export function GlassCarousel({ items, label }: { items: CarouselItem[]; label: string }) {
  const t = useTranslations('home.work');
  const [index, setIndex] = useState(0);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const go = (i: number) => setIndex((i + items.length) % items.length);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
      }}
    >
      <div
        className="relative h-[27rem] touch-pan-y select-none [perspective:1800px] md:h-[34rem]"
        onPointerDown={(e) => { drag.current = { x: e.clientX, moved: false }; }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const dx = e.clientX - drag.current.x;
          if (Math.abs(dx) > 60) { go(index + (dx < 0 ? 1 : -1)); drag.current = { x: e.clientX, moved: true }; }
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
      >
        {items.map((it, i) => {
          let off = i - index;
          if (off > items.length / 2) off -= items.length;
          if (off < -items.length / 2) off += items.length;
          const abs = Math.abs(off);
          const visible = abs <= 2;
          return (
            <div
              key={it.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${items.length}: ${it.title}`}
              aria-hidden={off !== 0}
              inert={off !== 0}
              className="absolute left-1/2 top-0 w-[min(84vw,40rem)] transition-[transform,opacity,filter] duration-700 ease-[var(--ease-altitude)]"
              style={{
                transform: `translateX(calc(-50% + ${off * 62}%)) translateZ(${-abs * 220}px) rotateY(${-off * 24}deg)`,
                opacity: visible ? 1 - abs * 0.28 : 0,
                filter: abs ? `blur(${abs * 1.5}px) saturate(${1 - abs * 0.2})` : 'none',
                zIndex: 10 - abs,
                pointerEvents: off === 0 ? 'auto' : 'none',
              }}
            >
              <div className="glass glass-rim overflow-hidden rounded-[2rem] p-3">
                <div className="overflow-hidden rounded-[1.5rem]">{it.media}</div>
                <div className="flex items-start justify-between gap-4 px-3 pb-2 pt-4">
                  <div>
                    <h3 className="text-2xl font-semibold tracking-tight text-ink">{it.title}</h3>
                    <p className="text-ink-soft">{it.subtitle}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-sky-100 px-3 py-1 text-xs font-medium text-electric-ink">{it.badge}</span>
                </div>
                <div className="px-3 pb-3">{it.href}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-6 flex items-center justify-center gap-4">
        <button type="button" onClick={() => go(index - 1)} className="glass-soft grid h-12 w-12 place-items-center rounded-full text-ink hover:bg-white" aria-label={t('prev')}>
          <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden><path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div className="flex gap-1.5" aria-hidden>
          {items.map((it, i) => <span key={it.id} className={cx('h-1.5 rounded-full transition-all duration-500', i === index ? 'w-8 bg-action' : 'w-1.5 bg-sky-300')} />)}
        </div>
        <button type="button" onClick={() => go(index + 1)} className="glass-soft grid h-12 w-12 place-items-center rounded-full text-ink hover:bg-white" aria-label={t('next')}>
          <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden><path d="M7.5 4.5 13 10l-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{items[index]?.title}</p>
    </div>
  );
}
