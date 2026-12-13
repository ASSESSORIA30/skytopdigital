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
  const ca = locale === 'ca';
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });

  useLayoutEffect(() => {
    const root = section.current;
    if (!root) return;
    const slides = Array.from(root.querySelectorAll<HTMLElement>('[data-caliu-slide]'));
    const first = slides[0];
    if (!first) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    const update = () => {
      raf = 0;
      if (media.matches) return;
      const vh = Math.max(1, window.innerHeight);
      const rect = first.getBoundingClientRect();
      // The first real, in-flow scene grows as it arrives, then holds briefly at full width.
      // No scene is hidden by a JS-selected opacity or placed inside a zero-height absolute stack.
      const expand = smooth(clamp((vh * .65 - rect.top) / (vh * .9)));
      first.style.setProperty('--expand', String(expand));
      root.dataset.fullscreen = String(expand > .98 && root.getBoundingClientRect().bottom > vh);
      slides.forEach(slide => {
        const box = slide.getBoundingClientRect();
        // Small scroll-linked depth cue only. The product is always visible.
        const entry = clamp(box.top / vh);
        slide.style.setProperty('--art-offset', String(entry * 6) + '%');
      });
    };
    const schedule = () => { if (!raf && !media.matches) raf = requestAnimationFrame(update); };
    const mode = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      root.dataset.enhanced = String(!media.matches);
      if (media.matches) {
        root.dataset.fullscreen = 'false';
        first.style.removeProperty('--expand');
        slides.forEach(slide => slide.style.removeProperty('--art-offset'));
      } else update();
    };
    mode();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    media.addEventListener('change', mode);
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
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
      <div className={s.intro}>
        <div>
          <p className={s.kicker}>{ca ? 'PROJECTE DE DEMOSTRACIÓ / RESTAURACIÓ' : 'PROYECTO DE DEMOSTRACIÓN / RESTAURACIÓN'}</p>
          <h2 id="caliu-home-title">Caliu<span>.</span></h2>
          <p>{ca ? 'Una carta que entra pels ulls. Descobreix les quatre hamburgueses a mesura que fas scroll.' : 'Una carta que entra por los ojos. Descubre las cuatro hamburguesas a medida que haces scroll.'}</p>
        </div>
        <a href="#caliu-plat-1" className={s.enter}>{ca ? 'Explora la carta amb el scroll' : 'Explora la carta con el scroll'} <span aria-hidden>↓</span></a>
      </div>
      <div className={s.stack}>
        {dishes.map((dish, i) => (
          <div className={s.slide} data-caliu-slide={i} id={'caliu-plat-' + (i + 1)} key={dish.theme}>
            <article data-caliu-scene={dish.theme} className={s.scene} aria-labelledby={'caliu-dish-' + i}>
              <span className={s.watermark} aria-hidden="true">{dish.name.join(' ')}</span>
              <div className={s.chrome}>
                <div className={s.brand}><b>Caliu<span>.</span></b><small>{ca ? 'Cuina de brasa' : 'Cocina a la brasa'}</small></div>
                <Link href="/carta" prefetch={false} className={s.visit}>{ca ? 'Obre la carta' : 'Abrir la carta'} <span aria-hidden>↗</span></Link>
              </div>
              <div className={s.body}>
                <div className={s.copy}>
                  <span className={s.cut}><i aria-hidden/>{dish.cut[locale]}</span>
                  <h3 id={'caliu-dish-' + i}>{dish.name[0]} <em>{dish.name[1]}</em></h3>
                  <p>{dish.description[locale]}</p>
                  <strong className={s.price}>{currency.format(dish.cents / 100)}</strong>
                </div>
                <Link className={s.art} href="/carta" prefetch={false}
                  aria-label={(ca ? 'Obre la carta de Caliu: ' : 'Abrir la carta de Caliu: ') + dish.name.join(' ')}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={s.far} alt="" src={dish.theme === 'crimson' ? '/projects/caliu/bacon.webp' : '/projects/caliu/ingredient-' + i + '.webp'} loading="lazy" decoding="async" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={s.near} alt="" src={dish.theme === 'crimson' ? '/projects/caliu/brie.webp' : '/projects/caliu/ingredient-' + (i + 3) + '.webp'} loading="lazy" decoding="async" />
                  <div className={s.plate}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt={dish.name.join(' ')} src={'/projects/caliu/burger-' + i + '.webp'} loading={i === 0 ? 'eager' : 'lazy'} decoding="async" />
                  </div>
                  <span className={s.imageCta} aria-hidden="true">{ca ? 'Obre la carta' : 'Abrir la carta'} ↗</span>
                </Link>
                <aside className={s.ingredients}>
                  <b>{ca ? 'Ingredients' : 'Ingredientes'}</b>
                  <ul>{dish.ingredients[locale].map(ingredient => <li key={ingredient}>{ingredient}</li>)}</ul>
                  <p><b>{ca ? 'Al·lèrgens' : 'Alérgenos'}</b> {dish.allergens[locale]}</p>
                </aside>
              </div>
              <div className={s.footer}>
                <span className={s.counter}>{ca ? 'PLAT' : 'PLATO'} <b>{number(i)}</b> / 04</span>
                <nav aria-label={ca ? 'Hamburgueses de Caliu' : 'Hamburguesas de Caliu'} className={s.marks}>
                  {dishes.map((other,j) => <a href={'#caliu-plat-' + (j + 1)} key={other.theme} aria-label={other.name.join(' ')} aria-current={i === j ? 'true' : undefined}><span/></a>)}
                </nav>
                <span className={s.scrollHint}>{i === dishes.length - 1 ? (ca ? 'Continua explorant SkyTop' : 'Sigue explorando SkyTop') : (ca ? 'Fes scroll per al següent plat' : 'Haz scroll para el siguiente plato')} <b aria-hidden>↓</b></span>
              </div>
            </article>
          </div>
        ))}
      </div>
    </section>
  );
}
