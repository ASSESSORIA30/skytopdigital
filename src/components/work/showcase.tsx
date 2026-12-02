'use client';

import { useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Cinematic portfolio: on desktop the projects travel horizontally while the page scrolls (pinned),
 * each scene's devices drifting at their own depth. On phones or with reduced motion it is a simple
 * vertical sequence.
 */
export function Showcase({ children, count }: { children: ReactNode; count: number }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1024px)', () => {
        const track = root.current!.querySelector<HTMLElement>('[data-track]')!;
        const distance = () => track.scrollWidth - window.innerWidth;
        const tween = gsap.to(track, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: () => `+=${distance()}`, scrub: 0.8, pin: true, invalidateOnRefresh: true },
        });
        gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
          gsap.fromTo(el, { xPercent: Number(el.dataset.parallax) }, { xPercent: -Number(el.dataset.parallax), ease: 'none', scrollTrigger: { trigger: el.closest('[data-scene]'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );
  return (
    <div ref={root} className="relative overflow-hidden" style={{ ['--count' as string]: count }}>
      <div data-track className="flex flex-col gap-24 lg:h-[100svh] lg:w-max lg:flex-row lg:items-center lg:gap-0">
        {children}
      </div>
    </div>
  );
}
