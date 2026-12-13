'use client';

import dynamic from 'next/dynamic';
import { Component, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { symbolPaths } from '@/components/brand/logo-data';
import { useGLTier } from '@/components/proto/use-gl-tier';
import type { StageState } from '@/components/home/stage/journey';
import type { Locale } from '@/i18n/routing';
import s from './logo-entrance.module.css';

const SymbolScene = dynamic(() => import('@/components/home/stage/symbol-scene'), { ssr: false });
const SESSION_KEY = 'skytop-entrance-v2';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (p: number) => p * p * (3 - 2 * p);

class GlassBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function LogoEntrance({ locale }: { locale: Locale }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const state = useRef<StageState>({ p: 0, px: 0, py: 0, born: 0 });
  const enter = useRef<() => void>(() => {});
  const [active, setActive] = useState(false);
  const [live, setLive] = useState(false);
  const { tier } = useGLTier();
  const ca = locale === 'ca';

  useLayoutEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    const html = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let seen = false;
    try { seen = sessionStorage.getItem(SESSION_KEY) === '1'; } catch { /* private browsing */ }
    if (seen || motion.matches || window.location.hash || window.scrollY > 10 || !modal.showModal) return;

    let closed = false, disposed = false, raf = 0, target = 0, progress = 0, last = 0, touchY: number | null = null;
    const close = (remember: boolean) => {
      if (closed) return;
      closed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      delete html.dataset.skytopIntro;
      if (remember) { try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* optional storage */ } }
      if (modal.open) modal.close();
      if (!disposed) { setActive(false); setLive(false); }
    };

    function paint(p: number) {
      // The fallback and the original 3D glass scene use exactly the same scroll timeline.
      state.current.p = p;
      modal!.dataset.progress = p.toFixed(4);
      const spread = smooth(clamp((p - .015) / .76));
      const fly = smooth(clamp((p - .23) / .77));
      modal!.style.setProperty('--spread', String(spread));
      modal!.style.setProperty('--fly', String(fly));
      modal!.style.setProperty('--veil', String(1 - smooth(clamp((p - .34) / .66))));
      modal!.style.setProperty('--logo-alpha', String(1 - smooth(clamp((p - .72) / .28))));
      modal!.style.setProperty('--hint-alpha', String(1 - clamp(p / .24)));
    }

    function frame(time: number) {
      raf = 0;
      if (disposed || closed) return;
      const dt = last ? Math.min(50, time - last) : 16;
      last = time;
      progress += (target - progress) * (1 - Math.exp(-dt / 85));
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
      const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? window.innerHeight : 1;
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
    enter.current = () => change(1);
    try {
      state.current = { p: 0, px: 0, py: 0, born: 0 };
      modal.showModal();
      html.dataset.skytopIntro = 'active';
      paint(0);
      setActive(true);
    } catch { close(false); return; }
    modal.addEventListener('wheel', wheel, { passive: false });
    modal.addEventListener('touchstart', startTouch, { passive: true });
    modal.addEventListener('touchmove', moveTouch, { passive: false });
    modal.addEventListener('touchend', endTouch);
    modal.addEventListener('touchcancel', endTouch);
    modal.addEventListener('keydown', key);
    modal.addEventListener('cancel', cancel);
    motion.addEventListener('change', changed);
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
    };
  }, []);

  const canRenderGlass = active && (tier === 'low' || tier === 'high');
  return (
    <dialog ref={dialog} className={s.intro} aria-label={ca ? 'Benvinguda a SkyTopDigital' : 'Bienvenida a SkyTopDigital'} data-logo-entrance data-glass-live={live}>
      <div className={s.veil} aria-hidden="true" />
      <div className={s.fallback} aria-hidden="true">
        <svg className={s.symbol} viewBox="20 30 910 910">
          <defs>
            <linearGradient id="intro-peak" x1="620" y1="60" x2="200" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#3CD2FF"/><stop offset="1" stopColor="#0784F8"/></linearGradient>
            <linearGradient id="intro-ribbon" x1="300" y1="520" x2="780" y2="770" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#F6FDFF"/><stop offset=".55" stopColor="#E3F7FF"/><stop offset="1" stopColor="#93DBFE"/></linearGradient>
            <linearGradient id="intro-core" x1="640" y1="400" x2="850" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#0A4FA3"/><stop offset="1" stopColor="#022A6E"/></linearGradient>
            <linearGradient id="intro-base" x1="40" y1="930" x2="860" y2="680" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#0B3A8F"/><stop offset="1" stopColor="#1150B0"/></linearGradient>
          </defs>
          <g className={s.peak} data-logo-piece="peak"><path fill="url(#intro-peak)" d={symbolPaths.peak}/></g>
          <g className={s.base} data-logo-piece="base"><path fill="url(#intro-base)" d={symbolPaths.base}/><path fill="#001A55" opacity=".45" d={symbolPaths.crease}/></g>
          <g className={s.core} data-logo-piece="core"><path fill="url(#intro-core)" d={symbolPaths.core}/></g>
          <g className={s.ribbon} data-logo-piece="ribbon"><path fill="url(#intro-ribbon)" d={symbolPaths.ribbon}/></g>
        </svg>
      </div>
      {canRenderGlass && (
        <div className={s.glass} aria-hidden="true">
          <GlassBoundary onFailure={() => setLive(false)}>
            <SymbolScene state={state} tier={tier} layout="wide" still={false} entrance onReady={() => {
              // No visual jump from the SVG to WebGL halfway through a scroll.
              if (state.current.p < .06) setLive(true);
            }}/>
          </GlassBoundary>
        </div>
      )}
      <button type="button" className={s.notice} onClick={() => enter.current()}>
        <span className={s.dot} aria-hidden="true" />
        <span>{ca ? 'Fes scroll per entrar' : 'Haz scroll para entrar'}</span>
        <span className={s.arrow} aria-hidden="true">↓</span>
      </button>
    </dialog>
  );
}
