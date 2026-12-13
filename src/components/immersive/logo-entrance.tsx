'use client';

import { useLayoutEffect, useRef } from 'react';
import type { Locale } from '@/i18n/routing';
import s from './logo-entrance.module.css';

const SESSION_KEY = 'skytop-entrance-v1';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
type Grain = { x: number; y: number; r: number; g: number; b: number; vx: number; vy: number; size: number; phase: number };

export function LogoEntrance({ locale }: { locale: Locale }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const logo = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const enter = useRef<() => void>(() => {});
  const ca = locale === 'ca';

  useLayoutEffect(() => {
    const modal = dialog.current, img = logo.current, layer = canvas.current;
    if (!modal || !img || !layer) return;
    const html = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let seen = false;
    try { seen = sessionStorage.getItem(SESSION_KEY) === '1'; } catch { /* private browsing */ }
    if (seen || motion.matches || window.location.hash || window.scrollY > 10 || !modal.showModal) return;

    let closed = false, disposed = false, raf = 0, target = 0, progress = 0, last = 0, touchY: number | null = null;
    let points: Grain[] = [], width = 1, height = 1, dpr = 1;
    const ctx = layer.getContext('2d', { alpha: true });
    const setSeen = () => { try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* optional storage */ } };
    const close = (remember: boolean) => {
      if (closed) return;
      closed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      delete html.dataset.skytopIntro;
      if (remember) setSeen();
      if (modal.open) modal.close();
    };
    const seeded = (n: number) => { const p = Math.sin(n * 127.1 + 31.7) * 43758.5453; return p - Math.floor(p); };

    function resize() {
      width = window.innerWidth; height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(1700000 / Math.max(1, width * height)));
      layer!.width = Math.round(width * dpr); layer!.height = Math.round(height * dpr);
      points = [];
      if (!img!.complete || !img!.naturalWidth || !ctx) return;
      try {
        const rect = img!.getBoundingClientRect();
        // Sample the official logo's alpha and colours; every grain starts on the actual mark.
        const sample = document.createElement('canvas');
        const resolution = Math.min(330, rect.width);
        sample.width = Math.max(1, Math.round(resolution));
        sample.height = Math.max(1, Math.round(resolution * img!.naturalHeight / img!.naturalWidth));
        const brush = sample.getContext('2d', { willReadFrequently: true });
        if (!brush) return;
        brush.drawImage(img!, 0, 0, sample.width, sample.height);
        const pixels = brush.getImageData(0, 0, sample.width, sample.height).data;
        const step = Math.max(3, Math.round(Math.sqrt(sample.width * sample.height / 3900)));
        for (let y = 0; y < sample.height; y += step) {
          for (let x = 0; x < sample.width; x += step) {
            const at = (y * sample.width + x) * 4;
            if ((pixels[at + 3] ?? 0) < 100) continue;
            const i = at + 1, dx = x / sample.width - .5, dy = y / sample.height - .5;
            const angle = Math.atan2(dy, dx) + (seeded(i + 2) - .5) * 1.8;
            const force = .55 + seeded(i + 4) * .9;
            points.push({
              x: rect.left + x / sample.width * rect.width, y: rect.top + y / sample.height * rect.height,
              r: pixels[at] ?? 200, g: pixels[at + 1] ?? 255, b: pixels[at + 2] ?? 56,
              vx: Math.cos(angle) * width * force, vy: Math.sin(angle) * height * force,
              size: 1.2 + seeded(i + 5) * 2.4, phase: seeded(i + 6) * Math.PI * 2,
            });
          }
        }
      } catch { /* Logo can still dissolve as a regular image without Canvas2D. */ }
    }

    function paint(p: number) {
      const scatter = clamp((p - .025) / .84);
      const veil = 1 - clamp((p - .35) / .65);
      modal!.style.setProperty('--veil', String(veil));
      modal!.style.setProperty('--logo-alpha', String(points.length ? 1 - clamp(p / .16) : 1 - clamp(p / .72)));
      modal!.style.setProperty('--hint-alpha', String(1 - clamp(p / .24)));
      modal!.style.setProperty('--logo-scale', String(1 + p * .16));
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (p <= .015 || p >= .998 || !points.length) return;
      const burst = Math.pow(scatter, 1.6);
      const alpha = clamp(p / .10) * (1 - clamp((p - .76) / .24));
      ctx.globalCompositeOperation = 'source-over';
      for (const grain of points) {
        const swirl = Math.sin(grain.phase + p * 3.2) * burst;
        const x = grain.x + grain.vx * burst + swirl * width * .09;
        const y = grain.y + grain.vy * burst + Math.cos(grain.phase + p * 3.6) * burst * height * .08;
        if (x < -12 || y < -12 || x > width + 12 || y > height + 12) continue;
        const tint = clamp(scatter * 2.6);
        const r = Math.round(grain.r + (200 - grain.r) * tint);
        const g = Math.round(grain.g + (255 - grain.g) * tint);
        const b = Math.round(grain.b + (56 - grain.b) * tint);
        const size = grain.size * (1 + burst * 1.4);
        ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
        ctx.fillRect(x, y, size * (1 + burst * 1.5), size);
      }
    }
    function frame(time: number) {
      raf = 0;
      if (disposed || closed) return;
      const dt = last ? Math.min(50, time - last) : 16;
      last = time;
      progress += (target - progress) * (1 - Math.exp(-dt / 75));
      if (Math.abs(target - progress) < .001) progress = target;
      paint(progress);
      if (target === 1 && progress >= .995) { close(true); return; }
      if (Math.abs(target - progress) > .0005) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    const change = (next: number) => {
      if (closed) return;
      target = clamp(next);
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const wheel = (event: WheelEvent) => {
      if (closed || event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (event.cancelable) event.preventDefault();
      const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? height : 1;
      // Trackpad and wheel both advance the same reversible timeline.
      change(target + event.deltaY * unit / 550);
    };
    const startTouch = (event: TouchEvent) => { touchY = event.touches.length === 1 ? event.touches[0]?.clientY ?? null : null; };
    const moveTouch = (event: TouchEvent) => {
      if (closed || touchY === null || event.touches.length !== 1) return;
      const y = event.touches[0]?.clientY;
      if (y === undefined) return;
      if (event.cancelable) event.preventDefault();
      change(target + (touchY - y) / 270); touchY = y;
    };
    const endTouch = () => { touchY = null; };
    const key = (event: KeyboardEvent) => {
      if (closed || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') { event.preventDefault(); close(true); }
      else if (['ArrowDown', 'PageDown', 'End', ' '].includes(event.key)) {
        event.preventDefault(); change(target + (event.key === 'ArrowDown' ? .24 : 1));
      } else if (['ArrowUp', 'PageUp', 'Home'].includes(event.key)) {
        event.preventDefault(); change(target - (event.key === 'ArrowUp' ? .24 : 1));
      }
    };
    const cancel = (event: Event) => { event.preventDefault(); close(true); };
    const changed = () => { if (motion.matches) close(true); };
    const loaded = () => { resize(); paint(progress); };
    enter.current = () => change(1);
    try {
      modal.showModal();
      html.dataset.skytopIntro = 'active';
      resize();
      paint(0);
    } catch { close(false); return; }
    modal.addEventListener('wheel', wheel, { passive: false });
    modal.addEventListener('touchstart', startTouch, { passive: true });
    modal.addEventListener('touchmove', moveTouch, { passive: false });
    modal.addEventListener('touchend', endTouch);
    modal.addEventListener('touchcancel', endTouch);
    modal.addEventListener('keydown', key);
    modal.addEventListener('cancel', cancel);
    motion.addEventListener('change', changed);
    window.addEventListener('resize', loaded, { passive: true });
    img.addEventListener('load', loaded);

    return () => {
      disposed = true;
      close(false);
      enter.current = () => {};
      modal.removeEventListener('wheel', wheel);
      modal.removeEventListener('touchstart', startTouch);
      modal.removeEventListener('touchmove', moveTouch);
      modal.removeEventListener('touchend', endTouch);
      modal.removeEventListener('touchcancel', endTouch);
      modal.removeEventListener('keydown', key);
      modal.removeEventListener('cancel', cancel);
      motion.removeEventListener('change', changed);
      window.removeEventListener('resize', loaded);
      img.removeEventListener('load', loaded);
    };
  }, []);

  return (
    <dialog ref={dialog} className={s.intro} aria-label={ca ? 'Benvinguda a SkyTopDigital' : 'Bienvenida a SkyTopDigital'} data-logo-entrance>
      <div className={s.veil} aria-hidden="true" />
      <div className={s.center} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={logo} className={s.logo} src="/brand/logo-dark-bg.svg" width="522" height="621" alt="" fetchPriority="high" />
      </div>
      <canvas ref={canvas} className={s.grains} aria-hidden="true" />
      <button type="button" className={s.notice} onClick={() => enter.current()}>
        <span className={s.dot} aria-hidden="true" />
        <span>{ca ? 'Fes scroll per entrar' : 'Haz scroll para entrar'}</span>
        <span className={s.arrow} aria-hidden="true">↓</span>
      </button>
    </dialog>
  );
}
