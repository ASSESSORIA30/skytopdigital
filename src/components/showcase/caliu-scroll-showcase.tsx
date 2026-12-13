'use client';

import { useLayoutEffect, useRef } from 'react';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { dishes } from '@/app/[locale]/carta/dishes';
import s from './caliu-scroll-showcase.module.css';

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => n * n * (3 - 2 * n);
const number = (i: number) => String(i + 1).padStart(2, '0');

export function CaliuScrollShowcase({ locale }: { locale: Locale }) {
  const section = useRef<HTMLElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLElement>(null);
  const ca = locale === 'ca';
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });

  useLayoutEffect(() => {
    const root = section.current, stage = sticky.current, frame = panel.current;
    if (!root || !stage || !frame) return;
    const scenes = Array.from(frame.querySelectorAll<HTMLElement>('[data-caliu-scene]'));
    const marks = Array.from(frame.querySelectorAll<HTMLElement>('[data-caliu-mark]'));
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0, selected = -1;
    const update = () => {
      raf = 0;
      if (media.matches) return;
      const rect = root.getBoundingClientRect();
      const height = stage.getBoundingClientRect().height;
      const distance = Math.max(1, rect.height - height);
      const travel = clamp(-rect.top / distance);
      const expand = smooth(clamp(travel / .18));
      const position = clamp((travel - .18) / .72) * (dishes.length - 1);
      const lower = Math.floor(position), fraction = position - lower;
      const active = Math.min(dishes.length - 1, Math.round(position));
      frame.style.setProperty('--expand', String(expand));
      root.dataset.fullscreen = String(expand > .98 && rect.top <= 0 && rect.bottom >= height - 1);
      scenes.forEach((scene, i) => {
        const delta = i - position;
        scene.style.setProperty('--scene-opacity', String(i === lower ? 1 : i === lower + 1 ? fraction : 0));
        scene.style.setProperty('--scene-shift', String(delta * 88) + '%');
        scene.style.setProperty('--word-shift', String(delta * 20) + '%');
        scene.style.setProperty('--copy-opacity', String(clamp(1 - Math.abs(delta) * 2)));
        scene.style.setProperty('--scene-z', String(i === lower + 1 ? 2 : 1));
      });
      if (active !== selected) {
        selected = active;
        root.dataset.selected = String(active);
        if (counter.current) counter.current.textContent = number(active);
        scenes.forEach((scene, i) => scene.setAttribute('aria-hidden', String(i !== active)));
        marks.forEach((mark, i) => mark.dataset.active = String(i === active));
      }
    };
    const schedule = () => { if (!raf && !media.matches) raf = requestAnimationFrame(update); };
    const mode = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      selected = -1;
      if (media.matches) {
        root.dataset.enhanced = 'false';
        root.dataset.fullscreen = 'false';
        delete root.dataset.selected;
        frame.style.removeProperty('--expand');
        scenes.forEach(scene => {
          scene.removeAttribute('aria-hidden');
          ['--scene-opacity','--scene-shift','--word-shift','--copy-opacity','--scene-z'].forEach(property => scene.style.removeProperty(property));
        });
        return;
      }
      root.dataset.enhanced = 'true';
      update();
    };
    mode();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    media.addEventListener('change', mode);
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    observer.observe(stage);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      media.removeEventListener('change', mode);
    };
  }, []);

  return (
    <section ref={section} className={s.section} id="caliu-experience" aria-labelledby="caliu-home-title">
      <div ref={sticky} className={s.sticky}>
        <div ref={panel} className={s.panel}>
          <div className={s.chrome}>
            <div className={s.brand}>
              <h2 id="caliu-home-title">Caliu<span>.</span></h2>
              <div><p>{ca ? 'Cuina de brasa' : 'Cocina a la brasa'}</p><small>{ca ? 'Projecte de demostració · SkyTopDigital' : 'Proyecto de demostración · SkyTopDigital'}</small></div>
            </div>
            <Link href="/carta" prefetch={false} className={s.visit}>{ca ? 'Obre la carta' : 'Abrir la carta'} <span aria-hidden>↗</span></Link>
          </div>
          <div className={s.scenes}>
            {dishes.map((dish, i) => (
              <article key={dish.theme} data-caliu-scene={dish.theme} className={s.scene}>
                <span className={s.watermark} aria-hidden="true">{dish.name.join(' ')}</span>
                <div className={s.copy}>
                  <span className={s.cut}><i aria-hidden/>{dish.cut[locale]}</span>
                  <h3>{dish.name[0]} <em>{dish.name[1]}</em></h3>
                  <p>{dish.description[locale]}</p>
                  <strong className={s.price}>{currency.format(dish.cents / 100)}</strong>
                </div>
                <div className={s.art} aria-hidden="true">
                  {/* All photos come from the original Caliu demo. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={s.far} alt="" src={dish.theme === 'crimson' ? '/projects/caliu/bacon.webp' : '/projects/caliu/ingredient-' + i + '.webp'} loading="lazy" decoding="async" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={s.near} alt="" src={dish.theme === 'crimson' ? '/projects/caliu/brie.webp' : '/projects/caliu/ingredient-' + (i + 3) + '.webp'} loading="lazy" decoding="async" />
                  <div className={s.plate}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt="" src={'/projects/caliu/burger-' + i + '.webp'} loading="lazy" decoding="async" />
                  </div>
                </div>
                <aside className={s.ingredients}>
                  <b>{ca ? 'Ingredients' : 'Ingredientes'}</b>
                  <ul>{dish.ingredients[locale].map(ingredient => <li key={ingredient}>{ingredient}</li>)}</ul>
                  <p><b>{ca ? 'Al·lèrgens' : 'Alérgenos'}</b> {dish.allergens[locale]}</p>
                </aside>
              </article>
            ))}
          </div>
          <div className={s.footer}>
            <div className={s.counter}>{ca ? 'PLAT' : 'PLATO'} <b ref={counter}>01</b> / 04</div>
            <div className={s.marks} aria-hidden="true">{dishes.map((dish, i) => <span key={dish.theme} data-caliu-mark data-active={i === 0}/>)}</div>
            <span className={s.scrollHint}>{ca ? 'Fes scroll per descobrir-los' : 'Haz scroll para descubrirlos'} <b aria-hidden>↓</b></span>
          </div>
        </div>
      </div>
    </section>
  );
}
