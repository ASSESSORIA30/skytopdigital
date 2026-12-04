'use client';

import { useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import s from './restaurant-menu.module.css';

const dishes = [
  { name: 'Doble caliu', cents: 1390, ca: 'Doble smash de vedella, cheddar i ceba caramel·litzada.', es: 'Doble smash de vacuno, cheddar y cebolla caramelizada.', allergens: { ca: 'Gluten, llet', es: 'Gluten, leche' } },
  { name: 'Lima cruixent', cents: 1250, ca: 'Pollastre cruixent, amanida de col, cogombrets i maionesa de llima.', es: 'Pollo crujiente, ensalada de col, pepinillos y mayonesa de lima.', allergens: { ca: 'Gluten, ou', es: 'Gluten, huevo' } },
  { name: 'Fum de bosc', cents: 1290, ca: 'Portobello a la brasa, formatge fumat i ruca.', es: 'Portobello a la brasa, queso ahumado y rúcula.', allergens: { ca: 'Gluten, llet', es: 'Gluten, leche' } },
];

export function RestaurantMenu({ locale }: { locale: Locale }) {
  const ca = locale === 'ca';
  const [selected, setSelected] = useState(0);
  const [quantities, setQuantities] = useState(dishes.map(() => 0));
  const rail = useRef<HTMLDivElement>(null);
  const order = useRef<HTMLDialogElement>(null);
  const count = quantities.reduce((total, quantity) => total + quantity, 0);
  const cents = quantities.reduce((total, quantity, index) => total + quantity * dishes[index]!.cents, 0);
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });
  const move = (index: number) => {
    const target = rail.current?.children[index] as HTMLElement | undefined;
    if (!target || !rail.current) return;
    rail.current.scrollTo({ left: target.offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  const quantity = (index: number, change: number) => {
    setQuantities((values) => values.map((value, position) => position === index ? Math.max(0, value + change) : value));
  };

  return (
    <div className={s.menu}>
      <div className={s.top}>
        <div><h1>Caliu</h1><p>{ca ? 'Cuina de brasa · Demo interactiva' : 'Cocina a la brasa · Demo interactiva'}</p></div>
        <button type="button" className={s.orderButton} onClick={() => order.current?.showModal()}>
          {ca ? 'La meva comanda' : 'Mi pedido'} <span aria-live="polite">{count}</span>
        </button>
      </div>
      <div
        ref={rail}
        className={s.rail}
        onScroll={(event) => {
          const el = event.currentTarget;
          setSelected(Math.min(dishes.length - 1, Math.round(el.scrollLeft / el.clientWidth)));
        }}
        tabIndex={0}
        aria-label={ca ? 'Plats de la carta' : 'Platos de la carta'}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            move(selected + (event.key === 'ArrowRight' ? 1 : -1));
          }
        }}
      >
        {dishes.map((dish, index) => (
          <article key={dish.name} className={s.dish} data-active={index === selected}>
            <div className={s.food} role="img" aria-label={dish.name} style={{ backgroundImage: `url(/projects/caliu/dish-${index}.webp)` }} />
            <div className={s.info}>
              <h2>{dish.name}</h2>
              <p>{dish[locale]}</p>
              <div className={s.purchase}>
                <strong>{currency.format(dish.cents / 100)}</strong>
                <button type="button" onClick={() => quantity(index, 1)}>{ca ? 'Afegeix a la comanda' : 'Añadir al pedido'}</button>
              </div>
              <details><summary>{ca ? 'Al·lèrgens' : 'Alérgenos'}</summary><p>{dish.allergens[locale]}</p></details>
            </div>
          </article>
        ))}
      </div>
      <nav className={s.controls} aria-label={ca ? 'Canvia de plat' : 'Cambiar de plato'}>
        <button type="button" disabled={selected === 0} onClick={() => move(selected - 1)}>Anterior</button>
        {dishes.map((dish, index) => (
          <button key={dish.name} type="button" aria-current={index === selected ? 'true' : undefined} onClick={() => move(index)}>
            <span className={s.thumbnail} aria-hidden style={{ backgroundImage: `url(/projects/caliu/dish-${index}.webp)` }} />
            {dish.name}
          </button>
        ))}
        <button type="button" disabled={selected === dishes.length - 1} onClick={() => move(selected + 1)}>{ca ? 'Següent' : 'Siguiente'}</button>
      </nav>
      <div className={s.back}><Link href="/">{ca ? 'Torna a SkyTopDigital' : 'Volver a SkyTopDigital'}</Link></div>
      <dialog ref={order} className={s.drawer} aria-labelledby="caliu-order">
        <form method="dialog"><button autoFocus>{ca ? 'Tanca' : 'Cerrar'}</button></form>
        <h2 id="caliu-order">{ca ? 'La teva comanda' : 'Tu pedido'}</h2>
        {count === 0 ? <p>{ca ? 'Encara no hi ha cap plat.' : 'Todavía no hay ningún plato.'}</p> : (
          <ul>
            {dishes.map((dish, index) => quantities[index]! > 0 && (
              <li key={dish.name}>
                <span>{quantities[index]} × {dish.name}</span>
                <button type="button" aria-label={`${ca ? 'Treu' : 'Quitar'} ${dish.name}`} onClick={() => quantity(index, -1)}>−</button>
                <button type="button" aria-label={`${ca ? 'Afegeix' : 'Añadir'} ${dish.name}`} onClick={() => quantity(index, 1)}>+</button>
              </li>
            ))}
          </ul>
        )}
        <p><strong>Total {currency.format(cents / 100)}</strong></p>
        <p>{ca ? 'Comanda de demostració. Les dades es queden en aquesta pàgina.' : 'Pedido de demostración. Los datos se quedan en esta página.'}</p>
      </dialog>
    </div>
  );
}
