'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { Link } from '@/i18n/navigation';
import { styleConfigurator } from '../styles';
import { ProjectVideo } from '@/components/showcase/project-video';
import type { ProtoProject, ProtoProps } from '../types';
import { useGLTier } from '../use-gl-tier';
import { ProtoSmoothScroll } from '../smooth';
import { Magnetic } from '../magnetic';
import type { FlowState } from './ribbon-scene';
import './flow.css';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

// The WebGL scene is a separate chunk: it never blocks the text.
const RibbonScene = dynamic(() => import('./ribbon-scene'), { ssr: false });

const DISPLAY = '[font-size:clamp(3.1rem,1rem+8.6vw,10.5rem)] [line-height:0.9] tracking-[-0.055em]';

function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={`h-[1em] w-[1em] ${className}`}>
      <path d="M5 15L15 5M7 5h8v8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Tag({ children, tone = 'ink' }: { children: React.ReactNode; tone?: 'ink' | 'white' }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-[0.72rem] font-medium uppercase tracking-[0.14em] ${tone === 'white' ? 'bg-white/15 text-white' : 'bg-ink/[0.06] text-ink'}`}>
      {children}
    </span>
  );
}

function Soon({ label, tone = 'ink' }: { label: string; tone?: 'ink' | 'white' }) {
  return (
    <p className={`flex items-center gap-2.5 text-sm ${tone === 'white' ? 'text-white/85' : 'text-ink-soft'}`}>
      <span aria-hidden className={`flow-dot h-2 w-2 rounded-full ${tone === 'white' ? 'bg-white' : 'bg-action'}`} />
      {label}
    </p>
  );
}

/** Projects without recordings yet: pure typographic plates. No invented screens. */
function Plate({ project, soon, variant, onEnergy }: { project: ProtoProject; soon: string; variant: 0 | 1 | 2; onEnergy: (v: number) => void }) {
  const white = variant === 0;
  const shell = [
    'bg-[#0a4fd0] text-white shadow-[0_60px_120px_-60px_rgb(0_50_170/0.8)]',
    'bg-white text-ink shadow-[0_0_0_1px_rgb(10_26_58/0.06),0_60px_120px_-70px_rgb(0_60_160/0.45)]',
    'bg-white/60 text-ink shadow-[inset_0_0_0_1px_rgb(255_255_255/0.8),0_60px_120px_-70px_rgb(0_60_160/0.4)] lg:bg-white/35 lg:backdrop-blur-2xl lg:backdrop-saturate-150',
  ][variant];
  return (
    <article
      aria-labelledby={`flow-${project.slug}`}
      onPointerEnter={() => onEnergy(1)}
      onPointerLeave={() => onEnergy(0)}
      className={`flow-plate relative flex min-h-[26rem] w-full shrink-0 flex-col justify-between overflow-hidden rounded-[2rem] p-7 md:p-12 lg:h-[70vh] lg:w-[68vw] lg:rounded-[2.75rem] ${shell}`}
    >
      <span aria-hidden className={`flow-num pointer-events-none absolute select-none font-semibold leading-none tracking-[-0.06em] [font-size:clamp(14rem,34vw,34rem)] ${variant === 1 ? '-bottom-[0.2em] right-[2%] text-sky-100' : variant === 0 ? '-top-[0.16em] right-[3%] flow-outline text-white/40' : '-bottom-[0.22em] -left-[0.04em] flow-outline text-action/35'}`}>
        {project.index}
      </span>
      <div className={`relative flex flex-col items-start gap-3 sm:items-start sm:justify-between sm:gap-6 ${variant === 2 ? 'sm:flex-row-reverse' : 'sm:flex-row'}`}>
        <Tag tone={white ? 'white' : 'ink'}>{project.index} — {project.kind}</Tag>
        <Soon label={soon} tone={white ? 'white' : 'ink'} />
      </div>
      <div className={`relative ${variant === 2 ? 'ml-auto text-right' : ''}`}>
        <h3 id={`flow-${project.slug}`} className={`font-light tracking-[-0.05em] [font-size:clamp(2.6rem,1rem+6vw,7.5rem)] [line-height:0.92] ${white ? '' : 'text-navy'}`}>
          {project.name}
        </h3>
        <p className={`mt-6 max-w-[40ch] text-lg leading-snug md:text-xl ${variant === 2 ? 'ml-auto' : ''} ${white ? 'text-white/90' : 'text-ink-soft'}`}>{project.summary}</p>
      </div>
    </article>
  );
}

export function FlowPrototype({ copy, plans, projects }: ProtoProps) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const flow = useRef<FlowState>({ pose: 0, grow: 1, energy: 0, px: 0.45, py: 0.1 });
  const { tier, reduced } = useGLTier();
  const [ready, setReady] = useState(false);
  const gl = tier === 'low' || tier === 'high';

  const first = projects[0];
  const plates = projects.slice(1, 4);
  const last = projects[4];

  const setEnergy = useCallback((v: number) => { flow.current.energy = v; }, []);

  // The ribbon draws itself once the first frame exists.
  const onReady = useCallback(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    const debugPose = Number(new URLSearchParams(window.location.search).get('pose'));
    if (debugPose) flow.current.pose = debugPose;
    const move = (e: PointerEvent) => {
      flow.current.px = (e.clientX / window.innerWidth) * 2 - 1;
      flow.current.py = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ motion: '(prefers-reduced-motion: no-preference)', desktop: '(min-width: 1024px)' }, (ctx) => {
        const { motion, desktop } = ctx.conditions as { motion: boolean; desktop: boolean };
        if (!motion) return;
        const state = flow.current;
        const pose = (from: number, to: number, trigger: string, start: string, end: string) =>
          gsap.fromTo(state, { pose: from }, { pose: to, ease: 'none', immediateRender: false, scrollTrigger: { trigger, start, end, scrub: 1.1 } });

        // The choreography is mounted in small steps, each in its own task, so setting up the
        // scroll scenes never blocks the main thread in one go (ScrollTriggers are created in page order).
        const steps: (() => void)[] = [
          () => {
          // Hero leaves with a slight lift while the ribbon unfolds into the sweep.
          gsap.to('.flow-hero-inner', { yPercent: -14, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.flow-hero', start: 'top top', end: 'bottom 25%', scrub: true } });
          pose(0, 1, '.flow-manifesto', 'top 90%', 'center center');
          },
          () => {
          // Manifesto: words light up with the scroll.
          const split = SplitText.create('.flow-manifesto-text', { type: 'words', aria: 'none' });
          gsap.fromTo(split.words, { opacity: 0.14 }, { opacity: 1, ease: 'none', stagger: 0.08, scrollTrigger: { trigger: '.flow-manifesto', start: 'top 62%', end: 'bottom 72%', scrub: 0.6 } });
          gsap.from('.flow-service', { y: 60, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '.flow-services', start: 'top 78%' } });
          },
          () => {
          // Work: the frame opens until the real recording fills the screen.
          pose(1, 2, '.flow-work', 'top 95%', 'top 20%');
          const inset = desktop ? [13, 17] : [20, 5];
          gsap.fromTo(
            '.flow-reel',
            { clipPath: `inset(${inset[0]}% ${inset[1]}% ${inset[0]}% ${inset[1]}% round 36px)` },
            { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power1.inOut', scrollTrigger: { trigger: '.flow-reel-pin', start: 'top top', end: '+=85%', pin: true, scrub: true } },
          );
          gsap.fromTo('.flow-reel-media', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.flow-reel-pin', start: 'top bottom', end: 'top top', scrub: true } });
          gsap.fromTo(
            '.flow-reel-tag',
            { x: () => window.innerWidth * (inset[1]! / 100), y: () => -window.innerHeight * (inset[0]! / 100) },
            { x: 0, y: 0, ease: 'power1.inOut', scrollTrigger: { trigger: '.flow-reel-pin', start: 'top top', end: '+=85%', scrub: true, invalidateOnRefresh: true } },
          );
          },
          () => {
          // Plates: a horizontal journey on large screens, a rising stack on small ones.
          if (desktop) {
            const track = root.current!.querySelector<HTMLElement>('.flow-track')!;
            const travel = gsap.to(track, {
              x: () => -(track.scrollWidth - window.innerWidth),
              ease: 'none',
              scrollTrigger: { trigger: '.flow-plates', start: 'top top', end: () => `+=${track.scrollWidth - window.innerWidth}`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
            });
            gsap.utils.toArray<HTMLElement>('.flow-num').forEach((el) => {
              gsap.fromTo(el, { xPercent: 22 }, { xPercent: -22, ease: 'none', scrollTrigger: { trigger: el.parentElement, containerAnimation: travel, start: 'left right', end: 'right left', scrub: true } });
            });
          } else {
            gsap.utils.toArray<HTMLElement>('.flow-plate').forEach((el) => {
              gsap.from(el, { y: 80, opacity: 0, scale: 0.94, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
            });
          }
          },
          () => {
          // Last project: mask reveal + counter-moving phone.
          gsap.fromTo('.flow-last-frame', { clipPath: 'inset(100% 0% 0% 0% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.flow-last', start: 'top 70%' } });
          gsap.fromTo('.flow-last-frame > div', { scale: 1.25 }, { scale: 1, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: '.flow-last', start: 'top 70%' } });
          gsap.fromTo('.flow-last-phone', { yPercent: 28 }, { yPercent: -22, ease: 'none', scrollTrigger: { trigger: '.flow-last', start: 'top bottom', end: 'bottom top', scrub: true } });
          SplitText.create('.flow-last-title', {
            type: 'words,chars', aria: 'none',
            onSplit: (self) => gsap.from(self.chars, { yPercent: 110, rotate: 6, duration: 1, ease: 'expo.out', stagger: 0.025, scrollTrigger: { trigger: '.flow-last', start: 'top 62%' } }),
          });
          },
          () => {
          // Finale: the ribbon closes into a ring around the price, then leaves with the page.
          pose(2, 3, '.flow-final', 'top 95%', 'top top');
          gsap.timeline({ scrollTrigger: { trigger: '.flow-final', start: 'top top', end: '+=75%', pin: true, scrub: 0.6 } })
            .fromTo('.flow-price', { scale: 0.72, opacity: 0.2 }, { scale: 1, opacity: 1, ease: 'power2.out', duration: 0.6 }, 0)
            .from('.flow-final-meta', { y: 30, opacity: 0, stagger: 0.1, duration: 0.3 }, 0.35);
          if (stage.current) {
            gsap.to(stage.current, { y: () => -window.innerHeight, ease: 'none', scrollTrigger: { trigger: '.flow-after', start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true } });
          }
          gsap.from('.flow-plan', { y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: '.flow-plans', start: 'top 80%' } });
          SplitText.create('.flow-talk', {
            type: 'words,chars', aria: 'none',
            onSplit: (self) => gsap.from(self.chars, { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: 0.04, scrollTrigger: { trigger: '.flow-talk', start: 'top 92%' } }),
          });
          },
        ];
        let dead = false;
        let timer = 0;
        const next = () => {
          if (dead) return;
          const step = steps.shift();
          if (!step) { ScrollTrigger.refresh(); return; }
          ctx.add(step);
          timer = window.setTimeout(next, 40);
        };
        timer = window.setTimeout(next, 0);
        return () => { dead = true; window.clearTimeout(timer); };
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="flow-sky relative overflow-x-clip text-ink [--color-navy:#092c69] [--color-action:#0864d7]">
      <ProtoSmoothScroll />

      {/* The ribbon lives behind the whole page. With reduced motion it is a single still in the hero. */}
      <div ref={stage} aria-hidden className={`pointer-events-none left-0 top-0 z-0 h-[100lvh] w-full transition-opacity duration-[1400ms] ${reduced ? 'absolute' : 'fixed'} ${ready ? 'opacity-100' : 'opacity-0'}`}>
        {gl ? <RibbonScene stateRef={flow} tier={tier as 'low' | 'high'} still={reduced} onReady={onReady} /> : null}
      </div>
      {tier === 'none' ? (
        // No GPU / data saver: a still of the same ribbon, rendered from the same shader.
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/proto/flow-ribbon.webp" alt="" aria-hidden width={1440} height={900} className="pointer-events-none absolute left-0 top-0 z-0 h-[100lvh] w-full object-cover object-right max-sm:h-[62svh] max-sm:object-center max-sm:opacity-65" />
      ) : null}

      {/* ───────── Hero ───────── */}
      <section aria-labelledby="flow-title" className="flow-hero relative z-10 flex min-h-[100svh] flex-col justify-end pb-24 pt-[calc(var(--header-h)+2rem)] md:pb-20">
        <div className="flow-hero-inner container-site">
          <h1 id="flow-title" className={`${DISPLAY} max-w-[11ch] text-ink md:max-w-none`}>
            <span className="flow-mask"><span className="flow-line font-light">{copy.titleA}</span></span>
            <span className="flow-mask"><span className="flow-line flow-line-2 font-semibold text-navy">{copy.titleB}</span></span>
          </h1>
          <div className="mt-6 grid gap-6 md:mt-14 md:gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div className="flow-fade">
              <p className="max-w-[22ch] text-2xl font-light leading-[1.15] tracking-[-0.02em] md:text-[2rem]">{copy.claim}</p>
              <p className="mt-4 flex items-baseline gap-2">
                <span className="text-ink-soft">{copy.from}</span>
                <span className="tabular text-4xl font-semibold tracking-[-0.04em] text-navy md:text-5xl">{copy.price}</span>
                <span className="text-lg text-ink-soft">{copy.perMonth}</span>
              </p>
            </div>
            <div className="flow-fade flow-fade-2 flex flex-wrap items-center gap-3">
              <Magnetic>
                <Link href={styleConfigurator('flow')} className="group inline-flex items-center gap-3 rounded-full bg-navy py-2 pl-7 pr-2 font-medium text-white transition-colors hover:bg-action">
                  {copy.cta}
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-navy transition-transform duration-500 group-hover:rotate-45"><Arrow /></span>
                </Link>
              </Magnetic>
              <Magnetic strength={0.25}>
                <a href="#flow-work" className="inline-flex items-center rounded-full bg-white/70 px-7 py-[1.1rem] font-medium text-ink shadow-[inset_0_0_0_1px_rgb(10_26_58/0.08)] transition-colors hover:bg-white md:backdrop-blur-md">{copy.ctaWork}</a>
              </Magnetic>
            </div>
          </div>
        </div>
        <div aria-hidden className="flow-fade flow-fade-3 container-site absolute inset-x-0 bottom-7 hidden items-center gap-3 text-[0.72rem] font-medium uppercase tracking-[0.16em] text-ink-soft md:flex">
          <span className="relative block h-9 w-px overflow-hidden bg-ink/15"><span className="flow-hint absolute inset-0 bg-ink" /></span>
          {copy.scroll}
        </div>
      </section>

      {/* ───────── Manifesto + services ───────── */}
      <section className="flow-manifesto relative z-10 flex min-h-[120vh] items-center py-32">
        <div className="container-site">
          <p className="flow-manifesto-text max-w-[20ch] font-light tracking-[-0.04em] text-navy [font-size:clamp(2.1rem,1rem+4.4vw,5.6rem)] [line-height:1.02] md:ml-[8%]">{copy.manifesto}</p>
        </div>
      </section>
      <section aria-labelledby="flow-services" className="flow-services relative z-10 pb-32 md:pb-48">
        <div className="container-site">
          <h2 id="flow-services" className="mb-10 text-[0.72rem] font-medium uppercase tracking-[0.16em] text-ink-soft">{copy.servicesTitle}</h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {copy.services.map((s, i) => (
              <li key={s.name} className="flow-service rounded-[1.75rem] bg-white/70 p-7 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.85),0_40px_80px_-60px_rgb(0_60_160/0.5)] md:bg-white/45 md:backdrop-blur-xl md:backdrop-saturate-150 md:p-9">
                <span className="tabular text-sm font-medium text-electric-ink">0{i + 1}</span>
                <h3 className="mt-16 text-[1.7rem] font-medium leading-[1.05] tracking-[-0.03em] text-navy md:mt-28 md:text-[2rem]">{s.name}</h3>
                <p className="mt-4 text-ink-soft">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── Work ───────── */}
      <section id="flow-work" aria-labelledby="flow-work-title" className="flow-work relative z-10 scroll-mt-24">
        <div className="container-site flex flex-wrap items-end justify-between gap-8 pb-10">
          <h2 id="flow-work-title" className={`${DISPLAY} font-light text-navy`}>{copy.workTitle}</h2>
          <p className="max-w-[30ch] pb-3 text-lg text-ink-soft md:text-xl">{copy.workLead}</p>
        </div>

        {/* 01 — the frame that becomes the screen */}
        {first ? (
          <article aria-labelledby={`flow-${first.slug}`}>
            <div className="flow-reel-pin relative h-[100svh] overflow-hidden">
              <div className="flow-reel absolute inset-0 [clip-path:inset(20%_5%_20%_5%_round_36px)] lg:[clip-path:inset(13%_17%_13%_17%_round_36px)]">
                <div className="flow-reel-media absolute inset-0 bg-sky-100">
                  {first.media.desktop ? <ProjectVideo video={first.media.desktop} alt={`${first.name} — ${first.kind}`} /> : null}
                </div>
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-navy/55 to-transparent" />
              </div>
              <div className="flow-reel-tag pointer-events-none absolute bottom-6 left-5 flex items-center gap-3 md:bottom-9 md:left-10">
                <span className="rounded-full bg-white px-4 py-2 text-[0.72rem] font-medium uppercase tracking-[0.14em] text-ink">{first.index} — {first.kind}</span>
              </div>
            </div>
            <div className="container-site grid gap-8 py-14 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:items-end md:py-20">
              <h3 id={`flow-${first.slug}`} className="font-light tracking-[-0.05em] text-navy [font-size:clamp(2.8rem,1rem+7vw,8.5rem)] [line-height:0.9]">{first.name}</h3>
              <div>
                <p className="max-w-[42ch] text-lg leading-snug text-ink-soft md:text-xl">{first.summary}</p>
                {first.url ? (
                  <a href={first.url} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 border-b border-ink/25 pb-1 font-medium text-ink transition-colors hover:border-action hover:text-action">
                    {copy.visit}<span className="sr-only">: {first.name}</span> <Arrow />
                  </a>
                ) : null}
              </div>
            </div>
          </article>
        ) : null}

        {/* 02–04 — typographic plates */}
        <div className="flow-plates relative overflow-hidden lg:h-[100svh]">
          <div className="flow-track flex flex-col gap-6 px-5 py-6 lg:h-full lg:w-max lg:flex-row lg:items-center lg:gap-[4vw] lg:px-[16vw] lg:py-0">
            {plates.map((p, i) => <Plate key={p.slug} project={p} soon={copy.soon} variant={(i % 3) as 0 | 1 | 2} onEnergy={setEnergy} />)}
          </div>
        </div>

        {/* 05 — browser and phone, real captures */}
        {last ? (
          <article aria-labelledby={`flow-${last.slug}`} className="flow-last container-site grid gap-12 py-28 md:py-44 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center">
            <div>
              <Tag>{last.index} — {last.kind}</Tag>
              <h3 id={`flow-${last.slug}`} className="mt-7 font-light tracking-[-0.05em] text-navy [font-size:clamp(2.6rem,1rem+4.2vw,5.4rem)] [line-height:0.94]">
                <span className="sr-only">{last.name}</span>
                <span aria-hidden className="flow-mask"><span className="flow-last-title block">{last.name}</span></span>
              </h3>
              <p className="mt-7 max-w-[40ch] text-lg leading-snug text-ink-soft md:text-xl">{last.summary}</p>
              {last.url ? (
                <a href={last.url} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 border-b border-ink/25 pb-1 font-medium text-ink transition-colors hover:border-action hover:text-action">
                  {copy.visit}<span className="sr-only">: {last.name}</span> <Arrow />
                </a>
              ) : null}
            </div>
            <div className="relative">
              <div className="flow-last-frame relative aspect-[16/10] overflow-hidden rounded-[28px] bg-sky-100 shadow-[0_70px_140px_-70px_rgb(0_50_150/0.7)]">
                {last.media.desktop ? <ProjectVideo video={last.media.desktop} alt={`${last.name} — ${last.kind}`} /> : last.media.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={last.media.cover.src} alt={`${last.name} — ${last.kind}`} width={last.media.cover.width} height={last.media.cover.height} loading="lazy" className="h-full w-full object-cover object-top" />
                ) : null}
              </div>
              {last.media.mobile ? (
                <div className="flow-last-phone absolute -bottom-[14%] -left-[4%] w-[24%] overflow-hidden rounded-[1.4rem] bg-white p-1.5 shadow-[0_40px_80px_-30px_rgb(0_40_120/0.65)] md:-left-[8%] md:rounded-[2rem] md:p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={last.media.mobile.poster} alt="" width={last.media.mobile.width} height={last.media.mobile.height} loading="lazy" className="aspect-[9/17] w-full rounded-[1rem] object-cover object-top md:rounded-[1.5rem]" />
                </div>
              ) : null}
            </div>
          </article>
        ) : null}
      </section>

      {/* ───────── Finale: the ring around the price ───────── */}
      <section aria-labelledby="flow-price" className="flow-final relative z-10 grid h-[100svh] place-items-center overflow-hidden">
        <div className="text-center">
          <p className="flow-final-meta mx-auto max-w-[20ch] text-xl font-light tracking-[-0.02em] text-ink md:text-3xl">{copy.claim}</p>
          <p id="flow-price" className="flow-price mt-3 flex items-baseline justify-center font-semibold tracking-[-0.07em] text-navy [font-size:clamp(5.2rem,19vw,17rem)] [line-height:0.95]">
            <span className="tabular">{copy.price}</span>
            <span className="ml-[0.08em] font-light tracking-[-0.04em] [font-size:0.22em]">{copy.perMonth}</span>
          </p>
          <p className="flow-final-meta tabular text-[0.78rem] font-medium uppercase tracking-[0.16em] text-ink-soft">{copy.perDay}</p>
        </div>
      </section>

      <section aria-labelledby="flow-plans" className="flow-after relative z-10 pb-40">
        <div className="flow-plans container-site">
          <h2 id="flow-plans" className="font-light tracking-[-0.05em] text-navy [font-size:clamp(2.4rem,1rem+4.6vw,6rem)] [line-height:0.95]">{copy.plansTitle}</h2>
          <ul className="mt-12 border-t border-ink/15">
            {plans.map((plan, i) => (
              <li key={plan.id} className="flow-plan">
                <Link href="/plans" className="group grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-4 border-b border-ink/15 py-7 transition-[padding] duration-500 hover:px-4 md:py-9">
                  <span className="tabular text-sm text-ink-faint">0{i + 1}</span>
                  <span className="font-light tracking-[-0.04em] text-ink transition-colors group-hover:text-action [font-size:clamp(2rem,1rem+3.4vw,4.6rem)] [line-height:1]">{plan.name}</span>
                  <span className="flex items-baseline gap-1.5">
                    <span className="tabular font-semibold tracking-[-0.04em] text-navy [font-size:clamp(1.6rem,1rem+2vw,3.2rem)]">{plan.price}</span>
                    <span className="text-ink-soft">{copy.perMonth}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap justify-between gap-4 text-ink-soft">
            <p>{copy.custom}</p>
            <p className="text-sm text-ink-faint">{copy.plansNote}</p>
          </div>
        </div>
        <div className="container-site mt-32 md:mt-48">
          <Link href={styleConfigurator('flow')} className="group flex items-end justify-between gap-6 text-navy">
            <span className="sr-only">{copy.finalTitle}</span>
            <span aria-hidden className="flow-mask"><span className={`flow-talk block whitespace-nowrap font-semibold tracking-[-0.06em] [font-size:clamp(4rem,21vw,22rem)] [line-height:0.86]`}>{copy.finalTitle}</span></span>
            <span aria-hidden className="mb-[3vw] grid h-16 w-16 shrink-0 place-items-center rounded-full bg-navy text-2xl text-white transition-[transform,background-color] duration-500 group-hover:rotate-45 group-hover:bg-action md:h-28 md:w-28 md:text-4xl"><Arrow /></span>
          </Link>
        </div>
      </section>
    </div>
  );
}
