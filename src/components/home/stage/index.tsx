'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { useGLTier } from '@/components/proto/use-gl-tier';
import { domAt, type Layout, type StageState } from './journey';
import s from './stage.module.css';

// The 3D scene is its own chunk, requested only after the page has loaded and only on capable devices.
const SymbolScene = dynamic(() => import('./symbol-scene'), { ssr: false });

export interface StageCopy {
  titleA: string;
  titleB: string;
  claim: string;
  from: string;
  price: string;
  perMonth: string;
  note: string;
  cta: string;
  more: string;
  scroll: string;
  open: string;
}
export interface StageProject {
  slug: string;
  name: string;
  kind: string;
  summary: string;
  video?: { webm?: string; mp4?: string; poster: string };
  poster?: string;
}

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden width="18" height="18">
      <path d="M5 15L15 5M7 5h8v8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Home stage. The copy (title, claim, price, «Parlem») and a still of the first shot are in the
 * server HTML, so they paint first. The glass scene fades in over the still once it has rendered;
 * without WebGL the same journey is told with two stills and the real recording.
 */
export function HomeStage({ copy, project }: { copy: StageCopy; project?: StageProject }) {
  const root = useRef<HTMLElement>(null);
  const state = useRef<StageState>({ p: 0, px: 0, py: 0, born: 0 });
  const { tier } = useGLTier();
  const [layout, setLayout] = useState<Layout>('wide');
  const [loaded, setLoaded] = useState(false);
  const [live, setLive] = useState(false);
  const [phase, setPhase] = useState({ gone: false, video: false, caption: false });
  const [capture, setCapture] = useState<{ p: number } | null>(null);
  const gl = tier === 'low' || tier === 'high';
  const video = useRef<HTMLVideoElement>(null);

  // Wait for the page to finish loading (and an idle moment) before asking for the 3D chunk.
  useEffect(() => {
    // `?p=0.46` freezes the journey at one point (used to render the stills and for review).
    const fixed = new URLSearchParams(window.location.search).get('p');
    const go = () => {
      const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
      const ready = () => {
        if (fixed !== null) setCapture({ p: Number(fixed) });
        setLoaded(true);
      };
      if (w.requestIdleCallback) w.requestIdleCallback(ready, { timeout: 1500 });
      else window.setTimeout(ready, 200);
    };
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
    return () => window.removeEventListener('load', go);
  }, []);

  useEffect(() => {
    const fit = () => setLayout(window.innerWidth / window.innerHeight < 0.8 ? 'tall' : 'wide');
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  // Scroll → progress → CSS variables (DOM) and the shared state (canvas). Pure mapping, no tweens.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const p = capture ? capture.p : Math.min(1, Math.max(0, -r.top / span));
      state.current.p = p;
      const d = domAt(p);
      el.style.setProperty('--hero', d.hero.toFixed(4));
      el.style.setProperty('--open', d.open.toFixed(4));
      el.style.setProperty('--cap', d.caption.toFixed(4));
      el.style.setProperty('--art', d.art.toFixed(4));
      const next = { gone: d.hero > 0.97, video: p > 0.3, caption: d.caption > 0.02 };
      setPhase((prev) => (prev.gone === next.gone && prev.video === next.video && prev.caption === next.caption ? prev : { ...next, video: prev.video || next.video }));
      const v = video.current;
      if (v) {
        if (d.open > 0.05) void v.play().catch(() => undefined);
        else v.pause();
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const move = (e: PointerEvent) => {
      state.current.px = (e.clientX / window.innerWidth) * 2 - 1;
      state.current.py = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    if (fine) window.addEventListener('pointermove', move, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pointermove', move);
    };
  }, [capture]);

  const showScene = gl && (loaded || capture !== null);
  const vid = project?.video;

  return (
    <section ref={root} aria-labelledby="hero-title" className={`${s.stage} ${live ? s.live : ''} ${phase.gone ? s.gone : ''} ${phase.caption ? s.showCaption : ''}`}>
      <div className={s.sticky}>
        {project && vid ? (
          <div className={s.reel} aria-hidden>
            {phase.video ? (
              <video ref={video} muted loop playsInline preload="metadata" poster={vid.poster} tabIndex={-1}>
                {vid.webm ? <source src={vid.webm} type="video/webm" /> : null}
                {vid.mp4 ? <source src={vid.mp4} type="video/mp4" /> : null}
              </video>
            ) : null}
          </div>
        ) : null}

        <div className={s.art} aria-hidden>
          <picture className={s.close}>
            <source media="(max-aspect-ratio: 4/5)" srcSet="/home/stage-close-tall.webp" />
            <img src="/home/stage-close-wide.webp" alt="" width={1600} height={1000} fetchPriority="high" decoding="async" />
          </picture>
          {tier === 'none' ? (
            <picture className={s.whole}>
              <source media="(max-aspect-ratio: 4/5)" srcSet="/home/stage-whole-tall.webp" />
                <img src="/home/stage-whole-wide.webp" alt="" width={1600} height={1000} decoding="async" />
            </picture>
          ) : null}
        </div>

        <div className={s.canvas} aria-hidden>
          {showScene ? (
            <SymbolScene
              state={state}
              tier={tier as 'low' | 'high'}
              layout={layout}
              still={capture !== null}
              capture={capture !== null}
              onReady={() => window.setTimeout(() => setLive(true), 120)}
            />
          ) : null}
        </div>

        <div className={s.copy}>
          <div className="container-site">
            <h1 id="hero-title" className={s.title}>
              <span className={s.light}>{copy.titleA}</span>
              <span className={s.bold}>{copy.titleB}</span>
            </h1>
            <div className={s.row}>
              <div>
                <p className={s.claim}>{copy.claim}</p>
                <p className={s.price}>
                  <span>{copy.from}</span>
                  <strong className="tabular">{copy.price}</strong>
                  <span>{copy.perMonth}</span>
                </p>
                <p className={s.note}>{copy.note}</p>
              </div>
              <div className={s.actions}>
                <Link href="/configurador" className={s.cta}>
                  {copy.cta}
                  <span><Arrow /></span>
                </Link>
                <a href="#estils" className={s.more}>{copy.more}</a>
              </div>
            </div>
          </div>
        </div>
        <div aria-hidden className={s.hint}><i />{copy.scroll}</div>

        {project ? (
          <div className={s.caption} aria-hidden={!phase.caption}>
            <div className="container-site">
              <span className={s.tag}>01 — {project.kind}</span>
              <p className={s.captionTitle}>{project.name}</p>
              <div className={s.captionRow}>
                <p>{project.summary}</p>
                <Link href={{ pathname: '/projectes/[slug]', params: { slug: project.slug } }} className={s.captionLink} tabIndex={phase.caption ? 0 : -1}>
                  {copy.open}<span className="sr-only">: {project.name}</span> <Arrow />
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
