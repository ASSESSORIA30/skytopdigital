'use client';

import { useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Scroll choreography for the services "ascent": each layer's giant name widens from condensed to
 * expanded as it reaches the centre of the viewport, and the altimeter line fills. Pure enhancement:
 * without JS or with reduced motion everything is already in its final state.
 */
export function AscentMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('[data-layer]').forEach((layer) => {
          const name = layer.querySelector('[data-layer-name]');
          if (name) {
            gsap.fromTo(name, { '--w': 70, xPercent: -4 }, { '--w': 125, xPercent: 0, ease: 'none', scrollTrigger: { trigger: layer, start: 'top 85%', end: 'top 30%', scrub: true } });
          }
          gsap.from(layer.querySelectorAll('[data-layer-detail]'), {
            opacity: 0,
            y: 28,
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.08,
            scrollTrigger: { trigger: layer, start: 'top 70%', once: true },
          });
        });
        gsap.fromTo('[data-altimeter]', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 60%', end: 'bottom 60%', scrub: true } });
      });
      return () => mm.revert();
    },
    { scope: root },
  );
  return (
    <div ref={root} className="relative">
      <div aria-hidden className="absolute bottom-0 left-0 top-0 hidden w-px bg-line md:block">
        <div data-altimeter className="h-full w-px origin-top bg-cyan" />
      </div>
      {children}
    </div>
  );
}
