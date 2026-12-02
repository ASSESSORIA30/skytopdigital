'use client';

import { useEffect, useRef, useState } from 'react';
import type { MediaVideo } from '@/content/portfolio';

/** Only one portfolio video plays at a time: the most visible one. */
const active = new Set<HTMLVideoElement>();
const ratios = new WeakMap<HTMLVideoElement, number>();
function arbitrate() {
  let best: HTMLVideoElement | null = null;
  let bestRatio = 0.35;
  for (const v of active) {
    const r = ratios.get(v) ?? 0;
    if (r > bestRatio) { best = v; bestRatio = r; }
  }
  for (const v of active) {
    if (v === best) void v.play().catch(() => undefined);
    else v.pause();
  }
}

function prefersStatic() {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return Boolean(c?.saveData || (c?.effectiveType && /(^|-)2g|3g/.test(c.effectiveType)));
}

/**
 * Real project video with a real poster. The poster is a normal <img> (fast, accessible); the video
 * element is only created when the frame approaches the viewport, never on reduced motion, data
 * saver or slow connections, and it plays only while it is the most visible video on screen.
 */
export function ProjectVideo({ video, alt, priority = false, className }: { video: MediaVideo; alt: string; priority?: boolean; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const [mount, setMount] = useState(false);
  const [ready, setReady] = useState(false);
  const canPlay = Boolean(video.webm || video.mp4);

  useEffect(() => {
    if (!canPlay || prefersStatic()) return;
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setMount(true); io.disconnect(); } }, { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [canPlay]);

  useEffect(() => {
    const v = ref.current;
    if (!mount || !v) return;
    active.add(v);
    const io = new IntersectionObserver(([e]) => { ratios.set(v, e?.intersectionRatio ?? 0); arbitrate(); }, { threshold: [0, 0.2, 0.35, 0.5, 0.75, 1] });
    io.observe(v);
    return () => { io.disconnect(); active.delete(v); v.pause(); arbitrate(); };
  }, [mount]);

  return (
    <div ref={wrap} className={`relative h-full w-full overflow-hidden bg-sky-50 ${className ?? ''}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={video.poster} alt={alt} width={video.width} height={video.height} loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : 'auto'} className="absolute inset-0 h-full w-full object-cover object-top" />
      {mount ? (
        <video
          ref={ref}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
          tabIndex={-1}
          poster={video.poster}
          onCanPlay={() => setReady(true)}
          className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
        >
          {video.webm ? <source src={video.webm} type="video/webm" /> : null}
          {video.mp4 ? <source src={video.mp4} type="video/mp4" /> : null}
        </video>
      ) : null}
    </div>
  );
}
