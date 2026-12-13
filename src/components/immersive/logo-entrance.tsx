'use client';

import dynamic from 'next/dynamic';
import { Component, type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { symbolPaths } from '@/components/brand/logo-data';
import { useGLTier } from '@/components/proto/use-gl-tier';
import type { StageState } from '@/components/home/stage/journey';
import type { Locale } from '@/i18n/routing';
import s from './logo-entrance.module.css';

const SymbolScene = dynamic(() => import('@/components/home/stage/symbol-scene'), { ssr: false });
const SESSION_KEY = 'skytop-entrance-v2';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (p: number) => p * p * (3 - 2 * p);

// The four official paths remain independent, solid-looking layered pieces even without WebGL.
const PARTS = [
  { key: 'peak', x1: 620, y1: 60, x2: 200, y2: 620, stops: [[0, '#3CD2FF'], [1, '#0784F8']], side: '#125ca9', edge: '#75d9ff' },
  { key: 'base', x1: 40, y1: 930, x2: 860, y2: 680, stops: [[0, '#0B3A8F'], [1, '#1150B0']], side: '#092b60', edge: '#397dd9' },
  { key: 'core', x1: 640, y1: 400, x2: 850, y2: 700, stops: [[0, '#0A4FA3'], [1, '#022A6E']], side: '#073671', edge: '#419ae8' },
  { key: 'ribbon', x1: 300, y1: 520, x2: 780, y2: 770, stops: [[0, '#F6FDFF'], [.55, '#E3F7FF'], [1, '#93DBFE']], side: '#548ab8', edge: '#D5F5FF' },
] as const;
const LAYERS = Array.from({ length: 10 }, (_, i) => i - 9);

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
  const glassReady = useRef(false);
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
    const replay = new URLSearchParams(window.location.search).get('intro') === '1';
    const bypassed = html.dataset.skytopIntro === 'bypassed';
    if (bypassed || (seen && !replay) || motion.matches || window.location.hash || window.scrollY > 10 || !modal.showModal) {
      // The first-paint curtain is only a bridge to this mounted dialog.
      if (html.dataset.skytopIntro === 'prepaint' || bypassed) delete html.dataset.skytopIntro;
      return;
    }

    let closed = false, disposed = false, raf = 0, target = 0, progress = 0, last = 0, touchY: number | null = null;
    let rendererChosen = false;
    glassReady.current = false;
    const close = (remember: boolean) => {
      if (closed) return;
      closed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (remember) { try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* optional storage */ } }
      if (modal.open) modal.close();
      delete html.dataset.skytopIntro;
      if (!disposed) { setActive(false); setLive(false); }
    };

    function paint(p: number) {
      // The fallback and the original 3D glass scene use exactly the same scroll timeline.
      state.current.p = p;
      // Keep exactly the same server-rendered mark on screen while the user is idle.
      // Choose the renderer once, at the beginning of actual scroll, never halfway through.
      if (!rendererChosen && p > .025) {
        rendererChosen = true;
        if (glassReady.current) setLive(true);
      }
      modal!.dataset.progress = p.toFixed(4);
      const spread = smooth(clamp((p - .025) / .505));
      const depth = smooth(clamp((p - .08) / .54));
      const fly = smooth(clamp((p - .55) / .45));
      modal!.style.setProperty('--spread', String(spread));
      modal!.style.setProperty('--depth', String(depth));
      modal!.style.setProperty('--fly', String(fly));
      modal!.style.setProperty('--veil', String(1 - smooth(clamp((p - .55) / .45))));
      modal!.style.setProperty('--logo-alpha', String(1 - smooth(clamp((p - .72) / .28))));
      modal!.style.setProperty('--hint-alpha', String(1 - clamp(p / .24)));
    }

    function frame(time: number) {
      raf = 0;
      if (disposed || closed) return;
      const dt = last ? Math.min(50, time - last) : 16;
      last = time;
      const gap = target - progress;
      // A single large wheel event still shows the whole separation, not a one-frame jump.
      progress += Math.sign(gap) * Math.min(Math.abs(gap) * (1 - Math.exp(-dt / 105)), dt / 850);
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
      change(target + event.deltaY * unit / 650);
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
      // Prepare the opaque first frame before exposing any of the page behind it.
      paint(0);
      if (!modal.open) modal.showModal();
      html.dataset.skytopIntro = 'active';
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
        <div className={s.symbol}>
          {PARTS.map(part => (
            <div className={s.piece + ' ' + s[part.key]} key={part.key} data-logo-piece={part.key}>
              {LAYERS.map(layer => (
                <svg key={layer} className={s.slice} viewBox="20 30 910 910"
                  style={{ '--slice': layer } as CSSProperties}>
                  {layer === 0 && (
                    <defs>
                      <linearGradient id={'intro-' + part.key} x1={part.x1} y1={part.y1} x2={part.x2} y2={part.y2} gradientUnits="userSpaceOnUse">
                        {part.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color}/>)}
                      </linearGradient>
                    </defs>
                  )}
                  <path d={symbolPaths[part.key]} fill={layer === 0 ? 'url(#intro-' + part.key + ')' : part.side}
                    stroke={layer === 0 ? part.edge : part.side} strokeWidth={layer === 0 ? 1.25 : 3.5}/>
                  {layer === 0 && part.key === 'base' && <path fill="#001A55" opacity=".45" d={symbolPaths.crease}/>}
                </svg>
              ))}
            </div>
          ))}
        </div>
      </div>
      {canRenderGlass && (
        <div className={s.glass} aria-hidden="true">
          <GlassBoundary onFailure={() => { glassReady.current = false; setLive(false); }}>
            <SymbolScene state={state} tier={tier} layout="wide" still={false} entrance onReady={() => {
              glassReady.current = true;
            }}/>
          </GlassBoundary>
        </div>
      )}
      <button type="button" className={s.notice} onClick={() => enter.current()}
        aria-label={ca ? 'Fes scroll per entrar' : 'Haz scroll para entrar'}>
        <span className={s.noticeCopy}>
          <strong>{ca ? 'FES SCROLL PER ENTRAR' : 'HAZ SCROLL PARA ENTRAR'}</strong>
          <small>{ca ? 'o prem aquí per descobrir SkyTop' : 'o pulsa aquí para descubrir SkyTop'}</small>
        </span>
        <span className={s.arrow} aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path d="M16 5v21M7 17l9 9 9-9" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </span>
      </button>
    </dialog>
  );
}
