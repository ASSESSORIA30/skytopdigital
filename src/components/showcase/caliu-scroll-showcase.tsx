'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { RestaurantMenu } from '@/app/[locale]/carta/restaurant-menu';
import { dishes } from '@/app/[locale]/carta/dishes';
import s from './caliu-scroll-showcase.module.css';

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => n * n * (3 - 2 * n);
const EXPAND = .18;
const DISHES = .78;
const dishAt = (progress: number) => Math.min(dishes.length - 1, Math.floor(clamp((progress - EXPAND) / DISHES) * dishes.length));

/** One continuous chapter: card -> pinned full screen -> the four original menu transitions -> page. */
export function CaliuScrollShowcase({ locale }: { locale: Locale }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const enabled = useRef(false);
  const selectedRef = useRef(0);
  const [selected, setSelected] = useState(0);
  const [scrollDriven, setScrollDriven] = useState(false);
  const ca = locale === 'ca';

  useLayoutEffect(() => {
    const root = section.current, rail = track.current, stage = sticky.current;
    if (!root || !rail || !stage) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = rail.getBoundingClientRect();
      const height = stage.getBoundingClientRect().height;
      const visible = rect.top < innerHeight && rect.bottom > 0;
      root.dataset.caliuVisible = String(visible);
      if (!enabled.current) return;
      const distance = Math.max(1, rect.height - height);
      const progress = clamp(-rect.top / distance);
      const expansion = smooth(clamp(progress / EXPAND));
      root.style.setProperty('--expand', String(expansion));
      root.dataset.progress = progress.toFixed(5);
      root.dataset.fullscreen = String(progress >= EXPAND && rect.top <= 1 && rect.bottom >= height - 1);
      const next = dishAt(progress);
      if (next !== selectedRef.current) {
        selectedRef.current = next;
        setSelected(next);
      }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    const mode = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      enabled.current = !media.matches;
      root.dataset.enhanced = String(enabled.current);
      setScrollDriven(enabled.current);
      if (!enabled.current) {
        root.dataset.fullscreen = 'false';
        root.style.removeProperty('--expand');
        delete root.dataset.progress;
      }
      update();
    };
    mode();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    media.addEventListener('change', mode);
    const observer = new ResizeObserver(schedule);
    observer.observe(rail);
    observer.observe(stage);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      media.removeEventListener('change', mode);
      enabled.current = false;
      root.dataset.fullscreen = 'false';
    };
  }, []);

  const selectDish = (index: number) => {
    if (!enabled.current || !track.current || !sticky.current) {
      selectedRef.current = index;
      setSelected(index);
      return;
    }
    const rect = track.current.getBoundingClientRect();
    const distance = Math.max(1, rect.height - sticky.current.getBoundingClientRect().height);
    // Controls and scrolling share a single source of truth. No wheel interception and no looping.
    const progress = EXPAND + ((index + .5) / dishes.length) * DISHES;
    window.scrollTo({ top: window.scrollY + rect.top + distance * progress, behavior: 'instant' });
  };

  return (
    <section ref={section} className={s.section} id="caliu-experience" aria-labelledby="caliu-home-title">
      <div className={s.intro}>
        <div>
          <p className={s.kicker}>{ca ? 'DEMO WEB / RESTAURACIÓ' : 'DEMO WEB / RESTAURACIÓN'}</p>
          <h2 id="caliu-home-title">{ca ? 'Una carta que entra pels ulls.' : 'Una carta que entra por los ojos.'}</h2>
        </div>
        <Link href="/carta" prefetch={false} className={s.enter}>{ca ? 'Obre la carta interactiva' : 'Abrir la carta interactiva'} <span aria-hidden>↗</span></Link>
      </div>
      <div className={s.track} ref={track} data-caliu-track>
        <div className={s.sticky} ref={sticky} data-caliu-sticky>
          <div className={s.frame} data-caliu-frame>
            <RestaurantMenu locale={locale} embedded={{ selected, onSelect: selectDish, scrollDriven }} />
          </div>
          <div className={s.invitation} aria-hidden="true">
            <span>{ca ? 'Fes scroll. Entra a Caliu.' : 'Haz scroll. Entra en Caliu.'}</span>
            <span className={s.arrow}>↓</span>
          </div>
        </div>
      </div>
    </section>
  );
}
