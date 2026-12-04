'use client';
import { useEffect, useRef, useState, type FocusEvent, type MouseEvent } from 'react';
import dynamic from 'next/dynamic';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { Link } from '@/i18n/navigation';
import { styleConfigurator } from '../styles';
import type { ProtoProps } from '../types';
import { useGLTier } from '../use-gl-tier';
import { ProtoSmoothScroll } from '../smooth';
import { Magnetic } from '../magnetic';
import { chapterAnchor, chapterAt, createJourney, type JourneyState } from './config';
import { FallbackArt } from './fallback-art';
import { labels } from './labels';
import s from './dimension.module.css';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

// The real-time scene is a separate chunk: the headline paints first, the space arrives behind it.
const DimensionCanvas = dynamic(() => import('./scene'), { ssr: false });

/**
 * Prototype B — DIMENSION, "anamorphic architecture".
 * A daylight gallery where the pieces of the SkyTop symbol are monumental slabs. From the hero
 * viewpoint they align into the symbol; scrolling walks the camera through them, past five project
 * panels, up to the price.
 */
export function DimensionPrototype({ locale, copy, plans, projects }: ProtoProps) {
  const { tier, reduced } = useGLTier(700);
  const t = labels[locale];
  const root = useRef<HTMLDivElement>(null);
  const journey = useRef<JourneyState>(null);
  if (journey.current === null) journey.current = createJourney();
  const jump = useRef<(index: number, smooth: boolean) => void>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [layoutKey, setLayoutKey] = useState(0);

  const gl = tier === 'low' || tier === 'high';
  const mode: 'flow' | 'journey' = gl && !reduced ? 'journey' : 'flow';
  const quality = tier === 'high' ? 'high' : 'low';
  const chapters = [t.start, t.manifesto, ...projects.map((p) => p.name), t.plans];
  const [manifestoA, manifestoB] = splitSentences(copy.manifesto);

  // Pointer for the parallax, and a re-split of the text lines when the width changes.
  useEffect(() => {
    if (mode !== 'journey') return;
    const j = journey.current!;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const move = (e: PointerEvent) => {
      j.px = (e.clientX / window.innerWidth) * 2 - 1;
      j.py = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    if (fine) window.addEventListener('pointermove', move, { passive: true });
    let width = window.innerWidth;
    let timer = 0;
    const resize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setLayoutKey((k) => k + 1), 250);
    };
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('resize', resize);
      window.clearTimeout(timer);
    };
  }, [mode]);

  // The journey: one scrubbed progress shared with the canvas, and a reveal timeline per chapter
  // that plays when the camera reaches its beat (so text never rests half-revealed).
  useGSAP(
    () => {
      const el = root.current;
      const j = journey.current;
      if (mode !== 'journey' || !el || !j) return;
      const sections = gsap.utils.toArray<HTMLElement>('[data-chapter]', el);
      const marks = gsap.utils.toArray<HTMLElement>('[data-mark]', el);

      SplitText.create(gsap.utils.toArray<HTMLElement>('[data-split]', el), { type: 'lines', mask: 'lines', linesClass: s.row });

      const reveals = sections.map((section) => {
        const rows = section.querySelectorAll(`.${s.row}`);
        const soft = section.querySelectorAll('[data-soft]');
        const tl = gsap.timeline({ paused: true });
        tl.fromTo(section, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'none' }, 0);
        if (rows.length) tl.fromTo(rows, { yPercent: 112 }, { yPercent: 0, duration: 1.15, ease: 'expo.out', stagger: 0.06 }, 0);
        if (soft.length) tl.fromTo(soft, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.25);
        return tl;
      });

      let current = -2;
      const activate = (index: number) => {
        if (index === current) return;
        if (current >= 0) {
          reveals[current]?.timeScale(2.6).reverse();
          sections[current]?.removeAttribute('data-on');
        }
        if (index >= 0) {
          reveals[index]?.timeScale(1).play();
          sections[index]?.setAttribute('data-on', 'true');
          marks.forEach((m, i) => (i === index ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current')));
        }
        current = index;
        j.active = index;
        el.dataset.travelling = index === 0 ? 'false' : 'true';
      };

      const scrub = gsap.fromTo(j, { progress: 0 }, {
        progress: 1,
        ease: 'none',
        paused: true,
        onUpdate: () => {
          activate(chapterAt(j.progress));
          j.invalidate?.();
        },
      });
      const trigger = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.9, animation: scrub });

      // First state without animation: whatever chapter the page was opened on is simply there.
      const initial = chapterAt(trigger.progress);
      if (initial >= 0) reveals[initial]?.progress(1);
      activate(initial);

      jump.current = (index, smooth) => {
        const y = trigger.start + (trigger.end - trigger.start) * chapterAnchor(index);
        window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
      };
      return () => {
        jump.current = null;
        j.progress = 0;
        j.active = 0;
      };
    },
    { scope: root, dependencies: [mode, layoutKey], revertOnUpdate: true },
  );

  // Keyboard users reach links inside chapters that are not on stage: bring the stage to them.
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    if (mode !== 'journey') return;
    const section = (e.target as HTMLElement).closest<HTMLElement>('[data-chapter]');
    if (!section || section.dataset.on === 'true') return;
    jump.current?.(Number(section.dataset.chapter), false);
  };
  const toWork = (e: MouseEvent<HTMLAnchorElement>) => {
    if (mode !== 'journey') return;
    e.preventDefault();
    jump.current?.(2, !reduced);
  };

  return (
    <div ref={root} className={s.root} data-mode={mode} data-ready={gl && ready} data-paused={paused} onFocus={onFocus}>
      {mode === 'journey' ? <ProtoSmoothScroll /> : null}
      <div className={s.stage}>
        <div className={s.backdrop} aria-hidden />
        <FallbackArt className={s.art} />
        {gl ? (
          <div className={s.canvas}>
            <DimensionCanvas
              journey={journey as React.RefObject<JourneyState>}
              projects={projects}
              price={copy.price}
              perMonth={copy.perMonth}
              quality={quality}
              mode={mode === 'journey' ? 'journey' : 'still'}
              paused={paused}
              onReady={() => setReady(true)}
            />
          </div>
        ) : null}
        <div className={s.wash} aria-hidden />

        {/* 00 — arrival */}
        <section className={`${s.chapter} ${s.hero}`} data-chapter="0">
          <h1 className={s.title}>
            <span>{copy.titleA}</span>
            <span className={s.titleB}>{copy.titleB}</span>
          </h1>
          <div className={s.heroFoot}>
            <Magnetic strength={0.25}>
              <Link href={styleConfigurator('dimension')} className={`${s.pill} ${s.pillPrimary}`}>{copy.cta}</Link>
            </Magnetic>
            <a href="#dim-work" onClick={toWork} className={`${s.pill} ${s.pillGhost}`}>{copy.ctaWork}</a>
            <p className={s.heroNote}>
              <strong>{copy.from} {copy.price}{copy.perMonth}</strong> {copy.claim}
            </p>
          </div>
        </section>

        {/* 01 — manifesto */}
        <section className={`${s.chapter} ${s.manifesto}`} data-chapter="1" aria-label={t.manifesto}>
          <p className={s.manifestoText} data-split>
            {manifestoA} {manifestoB ? <strong>{manifestoB}</strong> : null}
          </p>
        </section>

        {/* 02–06 — five projects, approved order */}
        <div className={s.workHead} id="dim-work">
          <h2 className={s.workTitle}>{copy.workTitle}</h2>
          <p className={s.workLead}>{copy.workLead}</p>
        </div>
        {projects.map((project, i) => {
          const cover = project.media.cover;
          const side = i % 2 === 0 ? 'left' : 'right';
          return (
            <section key={project.slug} className={`${s.chapter} ${s.project}`} data-chapter={i + 2} data-side={side} aria-labelledby={`dim-p-${project.slug}`}>
              {mode === 'flow' ? (
                <div className={s.figure}>
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element -- real cover, already sized and compressed by the media pipeline
                    <img src={cover.src} width={cover.width} height={cover.height} alt={t.cover(project.name)} loading="lazy" decoding="async" />
                  ) : (
                    <div className={s.plate} aria-hidden>{project.index}</div>
                  )}
                </div>
              ) : null}
              <div className={s.caption} data-sfx="card">
                <p className={s.count} data-soft><b>{project.index}</b> / {String(projects.length).padStart(2, '0')}</p>
                <h3 className={s.name} id={`dim-p-${project.slug}`}>
                  <span className={s.mask}><span className={s.row} translate="no">{project.name}</span></span>
                  <span className={s.mask}><span className={`${s.row} ${s.kind}`}>{project.kind}</span></span>
                </h3>
                <p className={s.summary} data-split>{project.summary}</p>
                {cover ? null : <p className={s.soon} data-soft>{copy.soon}</p>}
                {project.url ? (
                  <p className={s.captionFoot} data-soft>
                    <a href={project.url} target="_blank" rel="noopener noreferrer" className={`${s.pill} ${s.pillGhost}`}>
                      {copy.visit}<span className={s.sr}> — {project.name}. {t.newTab}</span>
                    </a>
                  </p>
                ) : null}
              </div>
            </section>
          );
        })}

        {/* 07 — the price */}
        <section className={`${s.chapter} ${s.finale}`} data-chapter={projects.length + 2} aria-labelledby="dim-claim">
          <div className={s.finaleLeft}>
            <h2 className={s.claim} id="dim-claim">
              <span data-split>{copy.claim}</span>
              <span className={`${s.mask} ${s.from}`}>
                <span className={s.row}>{copy.from} {copy.price}{copy.perMonth}</span>
              </span>
            </h2>
          </div>
          <div className={s.plans} data-soft>
            <h3 className={s.plansTitle}>{copy.plansTitle}</h3>
            <ul className={s.planList}>
              {plans.map((plan) => (
                <li key={plan.id} data-sfx="card">
                  <span>{plan.name}</span>
                  <span>{plan.price}<small>{copy.perMonth}</small></span>
                </li>
              ))}
            </ul>
            <p className={s.custom}>{copy.custom}</p>
            <p className={s.note}>{copy.plansNote}</p>
            <p className={s.plansFoot}>
              <Magnetic strength={0.2}>
                <Link href={styleConfigurator('dimension')} className={`${s.pill} ${s.pillPrimary} ${s.pillLarge}`}>{copy.cta}</Link>
              </Magnetic>
            </p>
          </div>
        </section>

        {mode === 'journey' ? (
          <>
            <p className={s.hint} aria-hidden>{copy.scroll}<i /></p>
            <nav className={s.rail} aria-label={t.rail}>
              {chapters.map((name, i) => (
                <button key={name} type="button" data-mark aria-label={name} title={name} onClick={() => jump.current?.(i, true)} />
              ))}
            </nav>
            <button type="button" className={s.pause} onClick={() => setPaused((p) => !p)}>
              <svg viewBox="0 0 12 12" aria-hidden focusable="false">
                {paused ? <path d="M2.5 1.2v9.6L10.5 6z" fill="currentColor" /> : <path d="M2 1h3v10H2zM7 1h3v10H7z" fill="currentColor" />}
              </svg>
              <span>{paused ? t.resume : t.pause}</span>
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** "First sentence. Second sentence." → the two halves, so the second can carry the heavier weight. */
function splitSentences(text: string): [string, string | null] {
  const cut = text.indexOf('. ');
  if (cut < 0) return [text, null];
  return [text.slice(0, cut + 1), text.slice(cut + 2)];
}
