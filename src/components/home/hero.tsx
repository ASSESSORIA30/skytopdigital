'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Link } from '@/i18n/navigation';
import { useReducedMotion } from '@/components/motion/use-reduced-motion';
import { BrowserWindow, ChatScreen, DashCard, MiniSite, Phone, Toast } from '@/components/aero/mockups';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const HeroScene = dynamic(() => import('@/components/three/hero-scene'), { ssr: false });

function canUseWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    // Software rasterisers (SwiftShader, llvmpipe) would burn the CPU: treat them as "no WebGL".
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|software|basic render/i.test(renderer);
  } catch {
    return false;
  }
}

/**
 * SKYTOP AERO hero. Daylight sky, the symbol in liquid glass (WebGL on capable desktops, a pre-rendered
 * poster elsewhere), and floating glass interfaces that show what we build: a website, an AI chat on a
 * phone, a sales dashboard and an automation notification. They respond to the pointer in depth and
 * spread apart as the visitor scrolls.
 */
export function Hero() {
  const t = useTranslations('home.hero');
  const tm = useTranslations('common.motion');
  const tc = useTranslations('common.cta');
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [scene, setScene] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    if (nav.connection?.saveData || window.matchMedia('(max-width: 1023px)').matches) return;
    if ((nav.deviceMemory ?? 8) < 4 || (navigator.hardwareConcurrency ?? 8) < 4 || !canUseWebGL()) return;
    const start = () => setScene(true);
    const hasIdle = 'requestIdleCallback' in window;
    const id = hasIdle ? window.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 700);
    return () => (hasIdle ? window.cancelIdleCallback(id) : window.clearTimeout(id));
  }, []);

  useEffect(() => {
    if (!scene) return;
    const id = window.setTimeout(() => setReady(true), 600);
    return () => window.clearTimeout(id);
  }, [scene]);

  // Pointer parallax for the floating interfaces (depth set per element with data-depth).
  useEffect(() => {
    if (reduced) return;
    const el = stage.current;
    if (!el) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>('[data-depth]'));
    const setters = items.map((it) => ({ x: gsap.quickTo(it, 'x', { duration: 1.2, ease: 'power3.out' }), y: gsap.quickTo(it, 'y', { duration: 1.2, ease: 'power3.out' }), d: Number(it.dataset.depth) }));
    const onMove = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      setters.forEach((s) => {
        s.x(nx * s.d * 40);
        s.y(ny * s.d * 28);
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduced]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
        // The text intro only runs on large screens: on phones the copy paints immediately (fast LCP).
        if (window.matchMedia('(min-width: 1024px)').matches) {
          intro
            .from('[data-hero-line]', { yPercent: 110, opacity: 0, duration: 1.4, stagger: 0.12 }, 0.1)
            .from('[data-hero-fade]', { y: 24, opacity: 0, duration: 1.1, stagger: 0.08 }, 0.5);
        }
        intro.from('[data-depth]', { y: 80, opacity: 0, scale: 0.92, duration: 1.6, stagger: 0.12 }, 0.35);
        ScrollTrigger.create({
          trigger: root.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            progress.current = self.progress;
          },
        });
        // Spatial exit: interfaces spread apart in depth while the copy rises.
        gsap.utils.toArray<HTMLElement>('[data-spread]').forEach((el) => {
          const [sx = 0, sy = 0] = (el.dataset.spread ?? '0,0').split(',').map(Number);
          gsap.to(el, { xPercent: sx, yPercent: sy, rotate: sx / 12, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } });
        });
        gsap.to('[data-hero-copy]', { yPercent: -18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom 20%', scrub: true } });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const chat = [
    { me: true, text: t('mock.chat1') },
    { me: false, text: t('mock.chat2') },
    { me: true, text: t('mock.chat3') },
  ];

  return (
    <section ref={root} className="relative isolate min-h-[100svh] overflow-hidden" aria-labelledby="hero-title">
      {/* Daylight sky (instant paint) + poster of the glass symbol for phones and non-WebGL devices. */}
      <div aria-hidden className="sky-backdrop absolute inset-0 -z-20" />
      <div aria-hidden className={`absolute inset-0 -z-10 transition-opacity duration-[1400ms] ${ready ? 'opacity-0' : 'opacity-100'}`}>
        <picture>
          <source media="(min-width: 1024px)" srcSet="/aero/hero-glass.webp" />
          <img src="/aero/hero-glass-mobile.webp" alt="" className="h-full w-full object-cover object-[70%_40%] lg:object-center" fetchPriority="high" />
        </picture>
      </div>
      {scene ? (
        <div aria-hidden className={`absolute inset-0 -z-10 transition-opacity duration-[1400ms] ${ready ? 'opacity-100' : 'opacity-0'}`}>
          <HeroScene progressRef={progress} reducedMotion={reduced || paused} quality="high" />
        </div>
      ) : null}
      {/* Soft light veil behind the copy for legibility over the sky. */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-full bg-linear-to-b from-white/85 via-white/70 to-white/10 lg:w-[62%] lg:bg-linear-to-r lg:from-white/75 lg:via-white/35 lg:to-transparent" />

      <div className="container-site grid min-h-[100svh] items-center gap-10 pb-16 pt-28 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:pt-24">
        <div data-hero-copy className="relative z-10 max-w-2xl">
          <Link data-hero-fade href="/lab" className="glass-soft inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm text-ink-soft hover:text-ink">
            <span className="rounded-full bg-action px-2.5 py-0.5 text-xs font-medium text-white">Lab</span>
            {t('labPill')}
          </Link>
          <h1 id="hero-title" className="mt-7 text-ink">
            <span className="block overflow-hidden pb-[0.06em]">
              <span data-hero-line className="block font-light tracking-[-0.035em] [font-size:clamp(2.9rem,1.2rem+6.4vw,7.6rem)] [line-height:0.95]">
                {t('line1')}
              </span>
            </span>
            <span className="block overflow-hidden pb-[0.08em]">
              <span data-hero-line className="block font-semibold tracking-[-0.04em] text-navy [font-size:clamp(2.9rem,1.2rem+6.4vw,7.6rem)] [line-height:0.95]">
                {t('line2')}
              </span>
            </span>
          </h1>
          <p data-hero-fade className="mt-7 max-w-[44ch] text-lg leading-relaxed text-ink-soft md:text-xl">{t('lead')}</p>

          <div data-hero-fade className="glass glass-rim mt-8 inline-flex flex-wrap items-end gap-x-4 gap-y-1 rounded-3xl px-6 py-4">
            <span className="w-full text-sm text-ink-soft">{t('priceFrom')}</span>
            <span className="tabular text-5xl font-semibold tracking-tight text-ink md:text-6xl">
              {t('price')}
              <span className="text-2xl font-normal text-ink-soft">{t('perMonth')}</span>
            </span>
            <span className="max-w-[20ch] pb-2 text-xs leading-snug text-ink-faint">{t('priceNote')}</span>
          </div>

          <div data-hero-fade className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/configurador" className="rounded-full bg-action px-7 py-4 font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] transition-colors hover:bg-action-hover">
              {tc('configure')}
            </Link>
            <Link href="/lab" className="glass-soft rounded-full px-7 py-4 font-medium text-ink transition-colors hover:bg-white/80">
              {t('labCta')}
            </Link>
          </div>
        </div>

        {/* Floating interfaces. Purely illustrative, hidden from assistive tech. */}
        <div ref={stage} aria-hidden className="relative h-[30rem] lg:h-[40rem]">
          <div data-depth="0.6" data-spread="-30,-25" className="absolute left-0 top-0 w-[70%] max-w-[22rem] lg:left-[-10%] lg:top-[2%] lg:w-[46%]">
            <BrowserWindow url="studio.demo">
              <MiniSite headline={t('mock.webHeadline')} />
            </BrowserWindow>
          </div>
          <div data-depth="1.4" data-spread="25,-10" className="absolute right-0 top-[22%] w-[10.5rem] md:w-[12rem] lg:right-[-4%] lg:top-[34%]">
            <Phone className="aero-float">
              <ChatScreen name={t('mock.phoneName')} messages={chat} typing={t('mock.typing')} demo={t('mock.demo')} />
            </Phone>
          </div>
          <div data-depth="1" data-spread="-20,30" className="absolute bottom-0 left-[2%] w-[14rem] md:w-[15rem] lg:bottom-[2%] lg:left-[-4%]">
            <DashCard title={t('mock.dashTitle')} label={t('mock.dashValue')} value="128" demo={t('mock.demo')} />
          </div>
          <div data-depth="1.8" data-spread="35,40" className="absolute bottom-[8%] right-[30%] hidden md:block lg:bottom-[0%] lg:right-[14%]">
            <Toast title={t('mock.toast')} sub={t('mock.toastSub')} />
          </div>
        </div>
      </div>

      <div className="container-site absolute inset-x-0 bottom-5 flex items-center justify-between text-sm text-ink-faint">
        <span aria-hidden className="flex items-center gap-3">
          <span className="block h-9 w-[1.5px] animate-pulse rounded bg-linear-to-b from-action to-transparent" />
          {t('scroll')}
        </span>
        {scene && !reduced ? (
          <button type="button" onClick={() => setPaused((p) => !p)} className="glass-soft rounded-full px-3 py-1.5 text-xs text-ink-soft hover:text-ink" aria-pressed={paused}>
            {paused ? tm('play') : tm('pause')}
          </button>
        ) : null}
      </div>
    </section>
  );
}
