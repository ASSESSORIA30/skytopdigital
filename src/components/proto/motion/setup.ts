import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, CustomEase);

/** Media conditions shared by every act (gsap.matchMedia). */
export const MQ = {
  motion: '(prefers-reduced-motion: no-preference)',
  desktop: '(min-width: 901px)',
  fine: '(hover: hover) and (pointer: fine) and (min-width: 901px)',
} as const;

/** House eases, created once on the client. */
export function eases() {
  return {
    flight: CustomEase.get('flight') ?? CustomEase.create('flight', '0.16,1,0.3,1'),
    lift: CustomEase.get('lift') ?? CustomEase.create('lift', '0.7,0,0.2,1'),
  };
}

export { gsap, ScrollTrigger, SplitText, useGSAP };
