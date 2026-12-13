'use client';

import { useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { createRevealHero, type RevealHero } from './cyborg-reveal-engine.js';
import s from './cyborg-showcase.module.css';

type Locale = 'ca' | 'es';
interface HeroCopy {
  titleA: string; titleB: string; claim: string; from: string; price: string;
  perMonth: string; note: string; cta: string; more: string; scroll: string;
}
const messages = {
  ca: {
    effect: 'Vull aquest efecte a la meva web',
    mouse: 'Mou el ratolí per descobrir l’efecte',
    touch: 'Llisca el dit per descobrir l’efecte',
    skip: 'Omet l’efecte i continua',
    unlocked: 'Desplaça’t per explorar',
  },
  es: {
    effect: 'Quiero este efecto en mi web',
    mouse: 'Mueve el ratón para descubrir el efecto',
    touch: 'Desliza el dedo para descubrir el efecto',
    skip: 'Omitir el efecto y continuar',
    unlocked: 'Desplázate para explorar',
  },
} as const;

export function CyborgShowcase({ locale, copy }: { locale: Locale; copy: HeroCopy }) {
  const t = messages[locale];
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<HTMLCanvasElement>(null);
  const controller = useRef<RevealHero | null>(null);
  const releaseGate = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const [gate, setGate] = useState<'pending' | 'locked' | 'open'>('pending');
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    const html = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = window.matchMedia('(pointer: coarse)');
    setTouch(coarse.matches);
    // Never intercept deep links, restored scroll positions or reduced motion.
    let locked = !reduced.matches && !window.location.hash && window.scrollY < 10;
    let disposed = false, renderedReveal = false, touchActive = false;
    let engineReady = false, revealTimer = 0, fallbackTimer = 0;
    let hero: RevealHero | null = null;

    if (locked) html.dataset.skytopRevealGate = 'locked';
    root.dataset.gate = locked ? 'locked' : 'open';
    setGate(locked ? 'locked' : 'open');

    const removeLock = () => {
      if (locked) delete html.dataset.skytopRevealGate;
      locked = false;
      root.dataset.gate = 'open';
    };
    const unlock = () => {
      if (disposed || !locked) return;
      removeLock();
      if (revealTimer) { window.clearTimeout(revealTimer); revealTimer = 0; }
      hero?.setLocked(false);
      setGate('open');
    };
    releaseGate.current = unlock;
    const reveal = () => {
      renderedReveal = true;
      if (!locked || touchActive || revealTimer) return;
      // Only release the scroll after a genuine, rendered fluid reveal.
      revealTimer = window.setTimeout(unlock, 380);
    };
    const touchStart = (event: PointerEvent) => {
      if (event.pointerType === 'touch') touchActive = true;
    };
    const touchEnd = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return;
      touchActive = false;
      if (renderedReveal) unlock();
    };
    const wheel = (event: WheelEvent) => {
      if (locked && event.cancelable && !event.ctrlKey) event.preventDefault();
    };
    const preventScrollTouch = (event: TouchEvent) => {
      // Preserve the header's menu and native gestures outside the hero.
      if (locked && event.cancelable && event.touches.length === 1 && root.contains(event.target as Node)) event.preventDefault();
    };
    const key = (event: KeyboardEvent) => {
      // Keyboard users can proceed without a pointer. No focus or keyboard trap.
      if (html.dataset.skytopIntro === 'active') return;
      if (['Tab', 'Escape', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', ' '].includes(event.key)) unlock();
    };
    canvas.addEventListener('pointerdown', touchStart, true);
    window.addEventListener('pointerup', touchEnd, true);
    window.addEventListener('pointercancel', touchEnd, true);
    window.addEventListener('wheel', wheel, { passive: false, capture: true });
    document.addEventListener('touchmove', preventScrollTouch, { passive: false, capture: true });
    document.addEventListener('keydown', key, true);

    try {
      hero = createRevealHero(canvas, {
        atlasSrc: '/immersive/cyborg-portrait.webp', intensity: 1, maxDpr: 1.4,
        auto: false, manualOnly: true, onFirstReveal: reveal,
        onState: next => {
          if (disposed) return;
          engineReady = next.ready && next.renderer === 'canvas2d';
          setReady(engineReady);
          if ((!next.loading && !engineReady) || next.reducedMotion) unlock();
        },
      });
      controller.current = hero;
      if (locked) hero.setLocked(true);
      // A slow or failed graphic must never make the website inaccessible.
      fallbackTimer = window.setTimeout(() => { if (!engineReady) unlock(); }, 6000);
    } catch (error) {
      console.warn('El revelat no està disponible: es mostra la fotografia.', error);
      setReady(false);
      unlock();
    }
    return () => {
      disposed = true;
      removeLock();
      releaseGate.current = () => {};
      window.clearTimeout(revealTimer);
      window.clearTimeout(fallbackTimer);
      canvas.removeEventListener('pointerdown', touchStart, true);
      window.removeEventListener('pointerup', touchEnd, true);
      window.removeEventListener('pointercancel', touchEnd, true);
      window.removeEventListener('wheel', wheel, true);
      document.removeEventListener('touchmove', preventScrollTouch, true);
      document.removeEventListener('keydown', key, true);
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
          (event.pointerType === 'mouse' && event.type === 'pointerdown')) return;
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


  return (
    <section ref={rootRef} className={s.root} id="immersive-ai" data-gate={gate} aria-labelledby="hero-title">
      <div className={s.visual} aria-hidden="true">
        <div className={s.poster} data-hidden={ready}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/immersive/cyborg-portrait.webp" width="1254" height="970" alt="" decoding="async" fetchPriority="high" />
        </div>
        <canvas className={s.canvas} ref={canvasRef} data-ready={ready} aria-hidden="true" />
        <canvas className={s.particles} ref={particlesRef} aria-hidden="true" />
      </div>
      <div className={s.shade} aria-hidden="true" />
      <div className={s.copy}>
        <p className={s.eyebrow}>SKYTOPDIGITAL / IMMERSIVE EXPERIENCE</p>
        <h1 className={s.title} id="hero-title">
          <span>{copy.titleA}</span>
          <strong>{copy.titleB}</strong>
        </h1>
        <p className={s.claim}>{copy.claim}</p>
        <p className={s.price}><span>{copy.from}</span> <strong>{copy.price}</strong><span>{copy.perMonth}</span></p>
        <p className={s.note}>{copy.note}</p>
        <div className={s.actions}>
          <Link className={s.primary} href="/configurador">{copy.cta}<span aria-hidden="true">↗</span></Link>
          <Link className={s.secondary} href={{ pathname: '/configurador', query: { efecte: 'cyborg-reveal' } }}>{t.effect}<span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <div className={s.hint} role="status" aria-live="polite">
        <span className={s.hintDot} aria-hidden="true" />
        {gate === 'open' ? t.unlocked : touch ? t.touch : t.mouse}
        {gate === 'open' ? <a href="#estils" aria-label={copy.more} className={s.down}>↓</a> : <span aria-hidden="true" className={s.hintArrow}>↔</span>}
      </div>
      <a href="#estils" className={s.skip} onClick={() => releaseGate.current()}>{t.skip}</a>
    </section>
  );
}
