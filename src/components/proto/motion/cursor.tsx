'use client';
import { useRef } from 'react';
import { MQ, gsap, useGSAP } from './setup';
import styles from './motion.module.css';

/**
 * Follower for fine pointers. The native cursor stays; this dot trails it and changes state from the
 * closest `data-cursor` ancestor: "" → grows into a soft disc, "media" → steps aside (the project
 * frame takes over), any other text → becomes a labelled badge.
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const dot = el.firstElementChild as HTMLElement;
      const label = dot.firstElementChild as HTMLElement;
      const mm = gsap.matchMedia();
      mm.add(`${MQ.fine} and ${MQ.motion}`, () => {
        const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' });
        const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
        let shown = false;
        let mode: string | null = null;
        let blue = false;

        const paint = (next: string | null, onBlue: boolean) => {
          if (next === mode && onBlue === blue) return;
          mode = next;
          blue = onBlue;
          const badge = Boolean(next) && next !== 'media';
          if (badge) label.textContent = next;
          gsap.to(dot, {
            scale: next === 'media' ? 0 : badge ? 1 : next === '' ? 0.62 : 0.11,
            backgroundColor: badge ? '#001852' : onBlue ? '#ffffff' : '#0085f4',
            opacity: next === '' ? 0.22 : 1,
            duration: 0.45,
            ease: 'power3.out',
            overwrite: true,
          });
          gsap.to(label, { opacity: badge ? 1 : 0, duration: 0.25, overwrite: true });
        };
        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== 'mouse') return;
          if (!shown) {
            shown = true;
            gsap.set(el, { x: e.clientX, y: e.clientY, visibility: 'visible' });
          }
          xTo(e.clientX);
          yTo(e.clientY);
          const target = e.target instanceof Element ? e.target : null;
          const host = target?.closest('[data-cursor]');
          paint(host ? (host.getAttribute('data-cursor') ?? '') : null, Boolean(target?.closest('[data-tone="blue"]')));
        };
        const onOut = (e: PointerEvent) => {
          if (e.relatedTarget) return;
          shown = false;
          gsap.set(el, { visibility: 'hidden' });
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        document.addEventListener('pointerout', onOut);
        return () => {
          window.removeEventListener('pointermove', onMove);
          document.removeEventListener('pointerout', onOut);
        };
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={styles.cursor} aria-hidden>
      <div className={styles.cursorDot}>
        <span className={styles.cursorLabel} />
      </div>
    </div>
  );
}
