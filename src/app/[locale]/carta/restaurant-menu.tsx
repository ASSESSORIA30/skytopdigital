'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { useReducedMotion } from '@/components/motion/use-reduced-motion';
import { dishes } from './dishes';
import s from './restaurant-menu.module.css';

gsap.registerPlugin(useGSAP);

const imagePath = (name: string, index: number) => `/projects/caliu/${name}-${index}.webp`;
const brasaBacon = '/projects/caliu/bacon.webp';
const brasaBrie = '/projects/caliu/brie.webp';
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
    let wheelTotal = 0;
    let wheelHandled = false;
    let lastWheelAt = -Infinity;

    const onWheel = (event: WheelEvent) => {
      if (order.current?.open || event.ctrlKey || event.metaKey) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      if (event.cancelable) event.preventDefault();

      // Trackpads emit a burst of events, including momentum after the fingers lift.
      const now = performance.now();
      if (now - lastWheelAt > 180) {
        wheelTotal = 0;
        wheelHandled = false;
      }
      lastWheelAt = now;
      if (wheelHandled) return;

      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight
        : 1;
      wheelTotal += event.deltaY * unit;
      if (Math.abs(wheelTotal) < 24) return;
      wheelHandled = true;
      step(Math.sign(wheelTotal));
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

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
    const wordmark = incoming.querySelector('[data-wordmark]');
    const floating = incoming.querySelectorAll('[data-float]');
    if (fresh) {
      tl.set(incoming, { '--field-opacity': 0 }, 0)
        .set(wordmark, { xPercent: 21 * sign, opacity: 0 }, 0)
        .set(photo, { xPercent: 88 * sign, rotation: 9 * sign, scale: 0.92 }, 0)
        .set(floating, { xPercent: 70 * sign, yPercent: -18, rotation: 18 * sign }, 0)
        .set(incoming.querySelector('[data-copy]'), { y: 16, opacity: 0 }, 0);
    }
    tl.set(panels, { zIndex: 0 }, 0).set(incoming, { zIndex: 1, opacity: 1 }, 0);
    // The background dissolves on top of the old scene while the two photographs travel independently.
    for (const panel of outgoing) {
      tl.to(panel.querySelector('[data-food]'), { xPercent: -98 * sign, rotation: -7 * sign, scale: 0.94, duration: 0.86 }, 0)
        .to(panel.querySelector('[data-wordmark]'), { xPercent: -19 * sign, opacity: 0, duration: 0.53 }, 0)
        .to(panel.querySelector('[data-copy]'), { y: -8, opacity: 0, duration: 0.25 }, 0)
        .to(panel.querySelectorAll('[data-float]'), { xPercent: -53 * sign, duration: 0.62 }, 0)
        .to(panel, { opacity: 0, duration: 0.2 }, 0.68);
    }
    tl.to(incoming, { '--field-opacity': 1, duration: 0.44 }, 0.36)
      .to(wordmark, { xPercent: 0, opacity: 1, duration: 0.75 }, 0.08)
      .to(photo, { xPercent: 0, rotation: 0, scale: 1, duration: 0.86 }, 0)
      .to(floating, { xPercent: 0, yPercent: 0, rotation: 0, duration: 0.82, stagger: 0.035 }, 0)
      .to(incoming.querySelector('[data-copy]'), { y: 0, opacity: 1, duration: 0.48 }, 0.08);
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
            if (e.touches.length || e.changedTouches.length !== 1) return;
            const dx = e.changedTouches[0]!.clientX - start.x;
            const dy = e.changedTouches[0]!.clientY - start.y;
            const distance = Math.abs(dx) > Math.abs(dy) ? dx : dy;
            if (Math.abs(distance) > 42) step(distance < 0 ? 1 : -1);
          }}
        >
          {dishes.map((item, i) => (
            <article key={item.theme} data-scene={item.theme} className={s.scene} inert={i !== selected} aria-hidden={i !== selected}>
              <div className={s.wordmark} data-wordmark aria-hidden>{item.name.join(" ")}</div>
              <div className={s.art} aria-hidden>
                <div className={s.halo} />
                <img className={`${s.mist} ${s.mistStart}`} alt="" src={item.theme === 'crimson' ? brasaBacon : imagePath('ingredient', i)} />
                <img className={`${s.mist} ${s.mistEnd}`} alt="" src={item.theme === 'crimson' ? brasaBrie : imagePath('ingredient', i + 3)} />
                <img data-float className={s.accent} alt="" src={item.theme === 'crimson' ? brasaBrie : imagePath('ingredient', i + 3)} />
                <img data-float className={`${s.accent} ${s.accentEnd}`} alt="" src={item.theme === 'crimson' ? brasaBacon : imagePath('ingredient', i)} />
                <img data-float className={s.far} alt="" src={item.theme === 'crimson' ? brasaBacon : imagePath('ingredient', i)} />
                <div className={s.plate}><img data-food alt="" src={imagePath('burger', i)} fetchPriority={i === 0 ? 'high' : 'auto'} /></div>
                <img data-float className={s.near} alt="" src={item.theme === 'crimson' ? brasaBrie : imagePath('ingredient', i + 3)} />
              </div>
              <div className={s.copy} data-copy>
                <p className={s.label}><i />{item.cut[locale]}</p>
                <h1>{item.name[0]} <em>{item.name[1]}</em></h1>
                <p className={s.description}>{item.description[locale]}</p>
              </div>
              <div className={s.purchase}>
                <strong>{price(item.cents)}</strong>
                <button type="button" onClick={() => quantity(i, 1)}>{ca ? 'Afegeix a la comanda' : 'Añadir al pedido'} <span aria-hidden>＋</span></button>
              </div>
              <aside className={s.ingredients}>
                <h2>{ca ? "Ingredients" : "Ingredientes"}</h2>
                <ul>{item.ingredients[locale].map((ingredient) => <li key={ingredient}>{ingredient}</li>)}</ul>
                <p><strong>{ca ? "Al·lèrgens" : "Alérgenos"}</strong> {item.allergens[locale]}</p>
              </aside>
            </article>
          ))}
        </div>
        <nav className={s.controls} aria-label={ca ? 'Canvia de plat' : 'Cambiar de plato'}>
          <span className={s.counter}>{ca ? 'Plat' : 'Plato'} <b>{String(selected + 1).padStart(2, '0')}</b> / {String(dishes.length).padStart(2, '0')}</span>
          <div className={s.selector}>
            <button className={s.arrow} aria-label="Anterior" onClick={() => step(-1)}>←</button>
            {dishes.map((item, i) => <button key={item.theme} className={s.thumb} aria-label={item.name.join(' ')} aria-current={selected === i ? 'true' : undefined}
              onClick={() => { direction.current = Math.sign(i - selected); setSelected(i); }}>
              <img src={imagePath('burger', i)} alt="" />
            </button>)}
            <button className={s.arrow} aria-label={ca ? 'Següent' : 'Siguiente'} onClick={() => step(1)}>→</button>
          </div>
        </nav>
      </div>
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
