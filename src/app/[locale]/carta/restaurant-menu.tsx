'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { useReducedMotion } from '@/components/motion/use-reduced-motion';
import { dishes } from './dishes';
import s from './restaurant-menu.module.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const imagePath = (name: string, index: number) => `/projects/caliu/${name}-${index}.webp`;
const wrap = gsap.utils.wrap(0, dishes.length);

export function RestaurantMenu({ locale }: { locale: Locale }) {
  const ca = locale === 'ca';
  const [selected, setSelected] = useState(0);
  const [quantities, setQuantities] = useState<number[]>(dishes.map(() => 0));
  const root = useRef<HTMLDivElement>(null);
  const order = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const current = useRef(0);
  const direction = useRef(1);
  const motion = useRef<gsap.core.Timeline | null>(null);
  const reduced = useReducedMotion();
  const dish = dishes[selected]!;
  const count = quantities.reduce((total, n) => total + n, 0);
  const cents = quantities.reduce((total, n, i) => total + n * dishes[i]!.cents, 0);
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });
  const price = (value: number) => currency.format(value / 100);
  const step = (delta: number) => {
    direction.current = Math.sign(delta);
    setSelected((value) => wrap(value + delta));
  };
  const quantity = (index: number, change: number) => {
    setQuantities((values) => values.map((n, i) => i === index ? Math.max(0, n + change) : n));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || order.current?.open || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowRight' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useGSAP(() => {
    if (reduced) return;
    gsap.fromTo('[data-reveal]', { y: 30, opacity: 0.3 }, {
      y: 0, opacity: 1, stagger: 0.12, ease: 'none',
      scrollTrigger: { trigger: '#fitxa', start: 'top 96%', end: 'top 52%', scrub: true },
    });
  }, { scope: root, dependencies: [reduced], revertOnUpdate: true });

  useGSAP(() => {
    if (current.current === selected) {
      if (reduced) motion.current?.progress(1);
      return;
    }
    const panels = Array.from(root.current!.querySelectorAll<HTMLElement>('[data-scene]'));
    const incoming = panels[selected]!;
    const sign = direction.current;
    // Keep every visible layer at its current position when a second input interrupts the mix.
    motion.current?.kill();
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    motion.current = tl;
    const outgoing = panels.filter((panel) => panel !== incoming && Number(gsap.getProperty(panel, 'opacity')) > 0);
    const fresh = Number(gsap.getProperty(incoming, 'opacity')) === 0;
    const photo = incoming.querySelector('[data-food]');
    const floating = incoming.querySelectorAll('[data-float]');
    if (fresh) {
      tl.set(photo, { xPercent: 31 * sign, rotation: 9 * sign, scale: 0.92 }, 0)
        .set(floating, { xPercent: 70 * sign, yPercent: -18, rotation: 18 * sign }, 0)
        .set(incoming.querySelector('[data-copy]'), { y: 16, opacity: 0 }, 0);
    }
    tl.set(panels, { zIndex: 0 }, 0).set(incoming, { zIndex: 1 }, 0);
    // The background dissolves on top of the old scene while the two photographs travel independently.
    for (const panel of outgoing) {
      tl.to(panel.querySelector('[data-food]'), { xPercent: -27 * sign, rotation: -7 * sign, scale: 0.94, duration: 0.64 }, 0)
        .to(panel.querySelector('[data-copy]'), { y: -8, opacity: 0, duration: 0.25 }, 0)
        .to(panel.querySelectorAll('[data-float]'), { xPercent: -53 * sign, duration: 0.62 }, 0)
        .to(panel, { opacity: 0, duration: 0.29 }, 0.35);
    }
    tl.to(incoming, { opacity: 1, duration: 0.63 }, 0)
      .to(photo, { xPercent: 0, rotation: 0, scale: 1, duration: 0.78 }, 0)
      .to(floating, { xPercent: 0, yPercent: 0, rotation: 0, duration: 0.82, stagger: 0.035 }, 0)
      .to(incoming.querySelector('[data-copy]'), { y: 0, opacity: 1, duration: 0.48 }, 0.08)
      .fromTo('[data-detail-copy]', { opacity: 0.35 }, { opacity: 1, duration: 0.42 }, 0.12);
    current.current = selected;
    if (reduced) tl.progress(1);
  }, { scope: root, dependencies: [selected, reduced] });

  return (
    <div ref={root} className={s.menu}>
      <div className={s.screen}>
        <header className={s.bar}>
          <div className={s.identity}><b>Caliu<span>.</span></b><span>{ca ? 'Cuina de brasa' : 'Cocina a la brasa'}</span></div>
          <Link href="/" className={s.demoCredit}>Demo de SkyTopDigital ↗</Link>
          <div className={s.tools}>
            <Link href="/carta" locale={ca ? 'es' : 'ca'} hrefLang={ca ? 'es' : 'ca'} aria-label={ca ? 'Castellano' : 'Català'}>{ca ? 'ES' : 'CA'}</Link>
            <button type="button" className={s.orderButton} aria-haspopup="dialog" onClick={() => order.current?.showModal()}>
              {ca ? 'Comanda' : 'Pedido'} <span aria-live="polite">{count}</span>
            </button>
          </div>
        </header>
        <div className={s.stage}
          onTouchStart={(e) => { const p = e.touches[0]!; touch.current = e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null; }}
          onTouchCancel={() => { touch.current = null; }}
          onTouchEnd={(e) => {
            const start = touch.current;
            touch.current = null;
            if (!start) return;
            const dx = e.changedTouches[0]!.clientX - start.x;
            const dy = e.changedTouches[0]!.clientY - start.y;
            if (Math.abs(dx) > 42 && Math.abs(dx) > 1.4 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
          }}
        >
          {dishes.map((item, i) => (
            <article key={item.theme} data-scene={item.theme} className={s.scene} inert={i !== selected} aria-hidden={i !== selected}>
              <div className={s.art} aria-hidden>
                <div className={s.halo} />
                <img data-float className={s.far} alt="" src={imagePath('ingredient', i)} />
                <div className={s.plate}><img data-food alt="" src={imagePath('burger', i)} fetchPriority={i === 0 ? 'high' : 'auto'} /></div>
                <img data-float className={s.near} alt="" src={imagePath('ingredient', i + 3)} />
              </div>
              <div className={s.copy} data-copy>
                <p className={s.label}><i />{item.cut[locale]}</p>
                <h1>{item.name[0]} <em>{item.name[1]}</em></h1>
              </div>
              <div className={s.purchase}>
                <strong>{price(item.cents)}</strong>
                <button type="button" onClick={() => quantity(i, 1)}>{ca ? 'Afegeix a la comanda' : 'Añadir al pedido'} <span aria-hidden>＋</span></button>
              </div>
            </article>
          ))}
        </div>
        <nav className={s.controls} aria-label={ca ? 'Canvia de plat' : 'Cambiar de plato'}>
          <span className={s.counter}>{ca ? 'Plat' : 'Plato'} <b>0{selected + 1}</b> / 03</span>
          <div className={s.selector}>
            <button className={s.arrow} aria-label="Anterior" onClick={() => step(-1)}>←</button>
            {dishes.map((item, i) => <button key={item.theme} className={s.thumb} aria-label={item.name.join(' ')} aria-current={selected === i ? 'true' : undefined}
              onClick={() => { direction.current = Math.sign(i - selected); setSelected(i); }}>
              <img src={imagePath('burger', i)} alt="" />
            </button>)}
            <button className={s.arrow} aria-label={ca ? 'Següent' : 'Siguiente'} onClick={() => step(1)}>→</button>
          </div>
          <a className={s.detailLink} href="#fitxa">{ca ? 'Veure el plat' : 'Ver el plato'} <span aria-hidden>↓</span></a>
        </nav>
      </div>
      <section id="fitxa" className={s.details} aria-labelledby="fitxa-title">
        <div data-detail-copy className={s.detailGrid}>
          <div data-reveal><h2 id="fitxa-title">{dish.name.join(' ')}</h2><p>{dish.description[locale]}</p></div>
          <div data-reveal><h3>{ca ? 'Ingredients' : 'Ingredientes'}</h3><ul>{dish.ingredients[locale].map((ingredient) => <li key={ingredient}>{ingredient}</li>)}</ul></div>
          <div data-reveal><h3>{ca ? 'Al·lèrgens' : 'Alérgenos'}</h3><p>{dish.allergens[locale]}</p></div>
        </div>
        <footer><span>Demo de SkyTopDigital</span><Link href="/">{ca ? 'Torna a la portada' : 'Volver a la portada'} ↗</Link></footer>
      </section>
      <dialog ref={order} className={s.drawer} aria-labelledby="caliu-order">
        <form method="dialog"><button autoFocus>{ca ? 'Tanca' : 'Cerrar'} ×</button></form>
        <h2 id="caliu-order">{ca ? 'La teva comanda' : 'Tu pedido'}</h2>
        {count === 0 ? <p>{ca ? 'Encara no hi ha cap plat.' : 'Todavía no hay ningún plato.'}</p> : (
          <ul>{dishes.map((item, i) => quantities[i]! > 0 && (
            <li key={item.theme}>
              <div><b>{item.name.join(' ')}</b><small>{quantities[i]} × {price(item.cents)}</small></div>
              <button aria-label={`${ca ? 'Treu' : 'Quitar'} ${item.name.join(' ')}`} onClick={() => quantity(i, -1)}>−</button>
              <button aria-label={`${ca ? 'Afegeix' : 'Añadir'} ${item.name.join(' ')}`} onClick={() => quantity(i, 1)}>+</button>
            </li>))}</ul>
        )}
        <p className={s.total} aria-live="polite">Total <strong>{price(cents)}</strong></p>
        <p>{ca ? 'Comanda de demostració de SkyTopDigital.' : 'Pedido de demostración de SkyTopDigital.'}</p>
      </dialog>
    </div>
  );
}
