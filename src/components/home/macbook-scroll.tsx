'use client';

import { useRef } from 'react';
import { useTranslations } from 'next-intl';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Link } from '@/i18n/navigation';
import { SkySymbol } from '@/components/brand/symbol';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** A long, premium landing page drawn in HTML, shown scrolling inside the laptop screen. */
function ScreenSite() {
  return (
    <div data-screen className="w-full bg-white text-ink">
      <div className="sky-backdrop relative h-[62%] min-h-[16rem] p-[5%]">
        <div className="flex items-center justify-between text-[0.7rem] font-semibold"><span className="flex items-center gap-1.5"><SkySymbol className="h-5 w-5" />Atelier</span><span className="flex gap-3 font-normal text-ink-soft"><span>Work</span><span>Studio</span><span>Contact</span></span></div>
        <p className="mt-[8%] max-w-[60%] text-[clamp(1rem,3.2vw,2.6rem)] font-light leading-[1.02] tracking-tight">Espais que es recorden.</p>
        <span className="mt-4 inline-block rounded-full bg-action px-4 py-1.5 text-[0.65rem] font-medium text-white">Descobreix</span>
        <div className="glass glass-rim absolute bottom-[10%] right-[6%] h-[48%] w-[34%] rounded-2xl" />
      </div>
      <div className="grid grid-cols-3 gap-[3%] p-[5%]">
        {['#dcefff', '#bfe3ff', '#e6f4fb'].map((c, i) => (
          <div key={i}>
            <div className="aspect-[4/5] rounded-xl" style={{ background: `linear-gradient(160deg, ${c}, #ffffff)` }} />
            <div className="mt-2 h-1.5 w-3/4 rounded bg-ink/20" />
            <div className="mt-1 h-1.5 w-1/2 rounded bg-ink/10" />
          </div>
        ))}
      </div>
      <div className="mx-[5%] rounded-2xl bg-navy p-[5%] text-white">
        <p className="text-[clamp(0.8rem,2vw,1.6rem)] font-light">Projectes 2026</p>
        <div className="mt-3 flex gap-2">{[60, 30, 80, 50].map((h, i) => <span key={i} className="w-6 rounded bg-electric/70" style={{ height: h * 0.6 }} />)}</div>
      </div>
      <div className="h-24" />
    </div>
  );
}

export function MacbookScroll() {
  const t = useTranslations('home.macbook');
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference) and (min-width: 768px)', () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: '+=160%', scrub: 0.6, pin: '[data-pin]' } });
        tl.fromTo('[data-lid]', { rotateX: -72 }, { rotateX: 0, ease: 'power2.out', duration: 0.45 })
          .fromTo('[data-laptop]', { scale: 0.82, yPercent: 12 }, { scale: 1, yPercent: 0, ease: 'power2.out', duration: 0.45 }, 0)
          .fromTo('[data-copy]', { opacity: 1, y: 0 }, { opacity: 0.15, y: -30, duration: 0.3 }, 0.35)
          .to('[data-screen]', { yPercent: -48, ease: 'none', duration: 0.55 }, 0.45);
      });
      return () => mm.revert();
    },
    { scope: root },
  );
  return (
    <section ref={root} aria-labelledby="macbook-title" className="relative overflow-hidden bg-linear-to-b from-canvas via-white to-canvas">
      <div data-pin className="relative flex min-h-[100svh] flex-col items-center justify-center gap-10 py-20">
        <div data-copy className="container-site max-w-4xl text-center">
          <h2 id="macbook-title" className="font-light tracking-[-0.035em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('title')}</h2>
          <p className="mx-auto mt-5 max-w-[52ch] text-lg text-ink-soft">{t('lead')}</p>
          <Link href={{ pathname: '/serveis/[slug]', params: { slug: 'webs-premium' } }} className="mt-7 inline-flex rounded-full bg-action px-6 py-3.5 font-medium text-white hover:bg-action-hover">{t('cta')}</Link>
        </div>
        <div data-laptop aria-hidden className="w-[min(92vw,62rem)] [perspective:2600px]">
          {/* Lid hinges at its bottom edge: rotateX(-72deg) is almost closed, 0 is fully open. */}
          <div data-lid className="relative origin-bottom [transform-style:preserve-3d]">
            <div className="rounded-t-[1.6rem] bg-linear-to-b from-[#eef2f7] to-[#cfd8e3] p-[1.1%] shadow-[var(--shadow-float)]">
              <div className="relative overflow-hidden rounded-[1rem] bg-ink">
                <div className="aspect-[16/10] overflow-hidden">
                  <ScreenSite />
                </div>
                <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-white/25 via-transparent to-transparent" />
              </div>
            </div>
          </div>
          <div className="relative -mt-px h-4 rounded-b-[40%_100%] bg-linear-to-b from-[#e3e9f1] to-[#b4c0cf] shadow-[0_40px_60px_-30px_rgb(0_40_100/0.55)] md:h-5">
            <div className="absolute left-1/2 top-0 h-1/2 w-[14%] -translate-x-1/2 rounded-b-xl bg-[#c3ccd8]" />
          </div>
        </div>
      </div>
    </section>
  );
}
