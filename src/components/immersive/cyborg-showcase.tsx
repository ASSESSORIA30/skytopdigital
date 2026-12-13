
'use client';

import { useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { createRevealHero, type RevealHero, type RevealHeroState } from './cyborg-reveal-engine.js';
import s from './cyborg-showcase.module.css';

type Locale = 'ca' | 'es';
const copy = {
  ca: {
    eyebrow: 'SKYTOP IMMERSIVE LAB / 03',
    first: 'HUMÀ.', second: 'MÀQUINA.', third: 'IL·LIMITAT.',
    lead: 'No és una imatge. És una experiència que respon a tu.',
    detail: 'Mou el ratolí: sota la pell apareix un cíborg d’acer, circuits i llum. Així convertim una web en una cosa que la gent vol explorar.',
    cta: 'Vull aquest efecte a la meva web',
    hint: 'Mou el cursor sobre el retrat',
    reveal: 'Revelat', full: 'Cíborg complet', interact: 'Interactua', exit: 'Surt del gest',
    automatic: 'Automàtic', pause: 'Pausa', resume: 'Reprèn', intensity: 'Intensitat',
    live: 'Demostració interactiva activada', static: 'Vista estàtica disponible',
  },
  es: {
    eyebrow: 'SKYTOP IMMERSIVE LAB / 03',
    first: 'HUMANO.', second: 'MÁQUINA.', third: 'ILIMITADO.',
    lead: 'No es una imagen. Es una experiencia que responde a ti.',
    detail: 'Mueve el ratón: bajo la piel aparece un cíborg de acero, circuitos y luz. Así convertimos una web en algo que la gente quiere explorar.',
    cta: 'Quiero este efecto en mi web',
    hint: 'Mueve el cursor sobre el retrato',
    reveal: 'Revelado', full: 'Cíborg completo', interact: 'Interactúa', exit: 'Salir del gesto',
    automatic: 'Automático', pause: 'Pausa', resume: 'Reanudar', intensity: 'Intensidad',
    live: 'Demostración interactiva activada', static: 'Vista estática disponible',
  },
} as const;

const initial: RevealHeroState = {
  renderer: 'fallback', ready: false, loading: true, locked: false, paused: false,
  auto: true, revealAll: false, reducedMotion: false, intensity: 0.9,
  error: null, coverage: 0, fullProgress: 0,
};

export function CyborgShowcase({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<HTMLCanvasElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const controller = useRef<RevealHero | null>(null);
  const [state, setState] = useState<RevealHeroState>(initial);

  useEffect(() => {
    const canvas = canvasRef.current;
    const poster = posterRef.current;
    if (!canvas || !poster) return;
    const align = () => {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const wide = width / Math.max(height, 1) > 1.05;
      const ratio = 627 / 970;
      const h = Math.min(height * (wide ? 0.89 : 0.66), width * (wide ? 0.70 : 1.18) / ratio);
      poster.style.width = h * ratio + 'px';
      poster.style.height = h + 'px';
      poster.style.left = (wide ? 63 : 50) + '%';
    };
    const observer = new ResizeObserver(align);
    observer.observe(canvas); align();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let hero: RevealHero | null = null;
    try {
      hero = createRevealHero(canvas, {
        atlasSrc: '/immersive/cyborg-portrait.webp', intensity: 0.9, maxDpr: 1.4, auto: true,
        onState: next => { if (!disposed) setState(next); },
      });
      controller.current = hero;
      setState(hero.getState());
    } catch (error) {
      console.warn('El revelat no està disponible: es mostra la fotografia.', error);
      setState(current => ({ ...current, loading: false, renderer: 'fallback' }));
    }
    return () => {
      disposed = true;
      hero?.destroy();
      controller.current = null;
    };
  }, []);

  // Particle trail: bounded array, reduced-motion support, suspend when offscreen.
  useEffect(() => {
    const canvas = canvasRef.current;
    const fxCanvas = particlesRef.current;
    const ctx = fxCanvas?.getContext('2d');
    if (!canvas || !fxCanvas || !ctx) return;
    type Particle = { x: number; y: number; vx: number; vy: number; age: number; life: number; radius: number };
    let particles: Particle[] = [];
    let frame = 0, last = 0, visible = true, width = 1, height = 1;
    let pointer: { x: number; y: number } | null = null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const resize = () => {
      const box = fxCanvas.getBoundingClientRect();
      width = Math.max(1, box.width); height = Math.max(1, box.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.4, Math.sqrt(1000000 / (width * height)));
      fxCanvas.width = Math.max(1, Math.round(width * dpr));
      fxCanvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (time: number) => {
      frame = 0;
      if (!visible || document.hidden) { last = 0; return; }
      const dt = last ? Math.min((time - last) / 1000, 0.04) : 0.016; last = time;
      ctx.clearRect(0, 0, width, height);
      if (reduced.matches || controller.current?.getState().paused) { particles = []; return; }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (!p) continue;
        p.age += dt;
        if (p.age >= p.life) { particles.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= 0.975; p.vy *= 0.975;
        const alpha = Math.pow(1 - p.age / p.life, 1.65);
        ctx.beginPath();
        ctx.fillStyle = 'rgba(204,255,56,' + (alpha * 0.88) + ')';
        ctx.shadowBlur = 12; ctx.shadowColor = '#c8ff38';
        ctx.arc(p.x, p.y, p.radius, 0, 2 * Math.PI); ctx.fill();
      }
      ctx.shadowBlur = 0;
      if (particles.length) frame = requestAnimationFrame(draw);
    };
    const schedule = () => { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw); };
    const move = (event: PointerEvent) => {
      const mode = controller.current?.getState();
      if (!mode?.ready || mode.paused || mode.revealAll || mode.reducedMotion ||
          (event.pointerType === 'touch' && !mode.locked)) return;
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left, y = event.clientY - box.top;
      const dx = pointer ? x - pointer.x : 0, dy = pointer ? y - pointer.y : 0;
      if (!pointer || Math.hypot(dx, dy) > 3) {
        for (let i = 0; i < 7; i++) {
          const angle = Math.random() * Math.PI * 2, speed = 16 + Math.random() * 52;
          particles.push({ x, y, vx: dx * 3 + Math.cos(angle) * speed,
            vy: dy * 3 + Math.sin(angle) * speed,
            age: 0, life: 0.48 + Math.random() * 0.85, radius: 0.7 + Math.random() * 1.8 });
        }
        const maximum = event.pointerType === 'touch' ? 95 : 175;
        if (particles.length > maximum) particles.splice(0, particles.length - maximum);
        schedule();
      }
      pointer = { x, y };
    };
    const leave = () => { pointer = null; };
    const observer = new IntersectionObserver(entries => {
      visible = Boolean(entries[0]?.isIntersecting);
      if (visible && particles.length) schedule();
      if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; last = 0; }
    });
    const resizeObserver = new ResizeObserver(resize);
    resize(); resizeObserver.observe(fxCanvas); observer.observe(canvas);
    canvas.addEventListener('pointermove', move, { passive: true });
    canvas.addEventListener('pointerdown', move, { passive: true });
    canvas.addEventListener('pointerleave', leave, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerdown', move);
      canvas.removeEventListener('pointerleave', leave);
      resizeObserver.disconnect(); observer.disconnect();
    };
  }, []);

  const sync = () => { if (controller.current) setState(controller.current.getState()); };
  const full = (value: boolean) => {
    if (value) controller.current?.setLocked(false);
    controller.current?.revealAll(value);
    if (controller.current) sync();
    else setState(current => ({ ...current, revealAll: value }));
  };
  const ready = state.ready && state.renderer !== 'fallback';

  return (
    <section className={s.root} id="immersive-ai" aria-labelledby="immersive-ai-title">
      <div className={s.inner}>
        <div className={s.copy}>
          <p className={s.eyebrow}><span aria-hidden="true" className={s.dot} /> {t.eyebrow}</p>
          <h2 className={s.title} id="immersive-ai-title">
            {t.first}<br /><span className={s.outline}>{t.second}</span><br /><span className={s.lime}>{t.third}</span>
          </h2>
          <p className={s.lead}>{t.lead}</p>
          <p className={s.detail}>{t.detail}</p>
          <Link className={s.cta} href={{ pathname: '/configurador', query: { efecte: 'cyborg-reveal' } }}>
            {t.cta} <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className={s.visual}>
          <div className={s.grid} aria-hidden="true" />
          <div className={s.poster} ref={posterRef} data-hidden={ready} data-full={state.revealAll} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/immersive/cyborg-portrait.webp" width="1254" height="970" alt="" decoding="async" loading="lazy" />
          </div>
          <canvas className={s.canvas} ref={canvasRef} data-ready={ready} aria-hidden="true" />
          <canvas className={s.particles} ref={particlesRef} aria-hidden="true" />
          <p className={s.hint}>{t.hint}</p>
        </div>
        <div className={s.controls} aria-label={locale === 'ca' ? 'Controls del revelat' : 'Controles del revelado'}>
          <div className={s.switch} role="group" aria-label="Vista">
            <button type="button" aria-pressed={!state.revealAll} onClick={() => full(false)}>{t.reveal}</button>
            <button type="button" aria-pressed={state.revealAll} onClick={() => full(true)}>{t.full}</button>
          </div>
          <label className={s.intensity}>{t.intensity}
            <input type="range" min="10" max="100" step="5" value={Math.round(state.intensity * 100)}
              disabled={!ready || state.revealAll} onChange={event => { controller.current?.setIntensity(Number(event.target.value) / 100); sync(); }} />
            <output>{Math.round(state.intensity * 100)}%</output>
          </label>
          <button type="button" className={s.action} aria-pressed={state.auto} disabled={!ready || state.revealAll || state.reducedMotion}
            onClick={() => { controller.current?.setAuto(!state.auto); sync(); }}>{t.automatic}</button>
          <button type="button" className={s.action} aria-pressed={state.paused} disabled={!ready || state.reducedMotion}
            onClick={() => { controller.current?.setPaused(!state.paused); sync(); }}>{state.paused ? t.resume : t.pause}</button>
          <button type="button" className={[s.action, s.touch].join(' ')} aria-pressed={state.locked}
            disabled={!ready || state.revealAll || state.paused || state.reducedMotion}
            onClick={() => { controller.current?.setLocked(!state.locked); sync(); }}>{state.locked ? t.exit : t.interact}</button>
        </div>
        <p className={s.status} role="status" aria-live="polite">{ready ? t.live : t.static}</p>
      </div>
    </section>
  );
}
