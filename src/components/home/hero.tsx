'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Link } from '@/i18n/navigation';
import { SkySymbol } from '@/components/brand/symbol';
import { useReducedMotion } from '@/components/motion/use-reduced-motion';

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

export function Hero() {
  const t = useTranslations('home.hero');
  const tm = useTranslations('common.motion');
  const tc = useTranslations('common.cta');
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [scene, setScene] = useState<null | 'high' | 'low'>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  // Load the 3D scene after the page is interactive, only if WebGL is available and data saving is off.
  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    // The real-time scene is reserved for capable devices: large screens with a hardware GPU.
    // Phones, data-saver and software renderers keep the static symbol (fast LCP, low CPU).
    if (nav.connection?.saveData || !canUseWebGL() || window.matchMedia('(max-width: 767px)').matches) return;
    const low = (nav.deviceMemory ?? 8) < 4 || (navigator.hardwareConcurrency ?? 8) < 4;
    const start = () => setScene(low ? 'low' : 'high');
    const hasIdle = 'requestIdleCallback' in window;
    const id = hasIdle ? window.requestIdleCallback(start, { timeout: 1200 }) : window.setTimeout(start, 600);
    return () => (hasIdle ? window.cancelIdleCallback(id) : window.clearTimeout(id));
  }, []);

  useEffect(() => {
    if (!scene) return;
    const id = window.setTimeout(() => setReady(true), 250);
    return () => window.clearTimeout(id);
  }, [scene]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // One orchestrated moment: the headline expands from condensed to wide, like a horizon opening.
        const chars = gsap.utils.toArray<HTMLElement>('[data-char]');
        gsap.fromTo(
          chars,
          { '--w': 62, opacity: 0, yPercent: 40 },
          { '--w': 125, opacity: 1, yPercent: 0, duration: 1.6, ease: 'expo.out', stagger: 0.05, delay: 0.15 },
        );
        gsap.from('[data-hero-fade]', { opacity: 0, y: 24, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.7 });
        // Scroll: drive the 3D climb and lift the copy away.
        ScrollTrigger.create({
          trigger: root.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            progress.current = self.progress;
          },
        });
        gsap.to('[data-hero-copy]', {
          yPercent: -30,
          opacity: 0,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom 30%', scrub: true },
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const display = t('display');

  return (
    <section ref={root} className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-[var(--header-h)]" aria-labelledby="hero-title">
      {/* Horizon glow: the only light source, sits behind the clouds. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[18%] -z-10 mx-auto h-[38vh] max-w-6xl rounded-[50%] bg-electric/25 blur-[120px]" />

      {/* Static symbol: instant paint, and the permanent fallback (no WebGL / reduced data / reduced motion before load). */}
      <div aria-hidden className={`absolute inset-0 -z-10 flex items-start justify-center pt-[18vh] transition-opacity duration-1000 md:items-center md:pt-0 ${ready ? 'opacity-0' : 'opacity-100'}`}>
        <div className="md:translate-x-[18vw]"><SkySymbol className="symbol-drift h-[44vmin] w-[44vmin] opacity-90 drop-shadow-[0_30px_80px_rgba(0,133,244,0.35)]" /></div>
      </div>
      {scene ? (
        <div aria-hidden className={`absolute inset-0 -z-10 transition-opacity duration-1000 md:left-[22%] ${ready ? 'opacity-100' : 'opacity-0'}`}>
          <HeroScene progressRef={progress} reducedMotion={reduced || paused} quality={scene} />
        </div>
      ) : null}

      <div data-hero-copy className="container-site relative flex flex-1 flex-col justify-end pb-[12vh] md:justify-center md:pb-0">
        <h1 id="hero-title">
          <span className="sr-only">{display} </span>
          <span aria-hidden className="block font-extrabold leading-[0.86] tracking-[-0.02em] text-ice [font-size:var(--text-display)]">
            {display.split(' ').map((word, wi, words) => (
              <span key={wi} className="inline-block whitespace-nowrap">
                {word.split('').map((c, i) => (
                  <span key={i} data-char className="inline-block [font-variation-settings:'wdth'_var(--w,125)]">
                    {c}
                  </span>
                ))}
                {wi < words.length - 1 ? '\u00a0' : null}
              </span>
            ))}
          </span>
          <span data-hero-fade className="wdth-semi mt-6 block max-w-[30ch] text-xl font-medium leading-snug text-cyan-200 md:text-2xl">
            {t('sub')}
          </span>
        </h1>
        <p data-hero-fade className="mt-6 max-w-[52ch] text-lg text-mist">
          {t('lead')}
        </p>
        <div data-hero-fade className="mt-9 flex flex-wrap items-center gap-3">
          <Link href="/configurador" className="rounded-full bg-action px-7 py-4 font-medium text-white transition-colors hover:bg-action-hover">
            {tc('configure')}
          </Link>
          <Link href="/plans" className="rounded-full border border-line-strong px-7 py-4 font-medium text-ice transition-colors hover:border-cyan hover:text-cyan">
            {tc('seePlans')}
          </Link>
        </div>
      </div>

      <div className="container-site relative flex items-center justify-between pb-6 text-sm text-mist-600">
        <span aria-hidden className="flex items-center gap-3">
          <span className="block h-10 w-px origin-top animate-pulse bg-linear-to-b from-cyan to-transparent" />
          {t('scroll')}
        </span>
        {scene && !reduced ? (
          <button type="button" onClick={() => setPaused((p) => !p)} className="rounded-full border border-line px-3 py-1.5 text-xs text-mist hover:text-ice" aria-pressed={paused}>
            {paused ? tm('play') : tm('pause')}
          </button>
        ) : null}
      </div>
    </section>
  );
}
