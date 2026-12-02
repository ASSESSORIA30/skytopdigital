'use client';

import { useId, useState } from 'react';
import { FakeTag, btn, cx, money, seeded, useCopy, useLabLocale } from '../ui';

type Service = 'cut' | 'color' | 'style';

const ca = {
  business: 'Perruqueria Demo',
  title: 'Reserva la teva hora',
  fake: 'Dades fictícies',
  service: 'Servei',
  services: { cut: ['Tall i assecat', 45, 28], color: ['Color', 90, 55], style: ['Pentinat d’esdeveniment', 60, 40] } as Record<Service, [string, number, number]>,
  min: 'min',
  day: 'Dia',
  slots: 'Hores lliures',
  pickDay: 'Tria un dia per veure les hores lliures.',
  full: 'Aquest dia ja està complet. Prova’n un altre.',
  closed: 'tancat',
  noSlots: 'sense hores',
  summary: 'Resum',
  name: 'El teu nom',
  confirm: 'Confirma la reserva',
  confirmed: 'Reserva confirmada',
  reminder: 'Recordatori programat 24 hores abans (simulat: no s’envia res).',
  another: 'Fes una altra reserva',
  price: 'Preu',
  when: 'Quan',
  available: (n: number) => `${n} hores lliures`,
  note: 'Disponibilitat inventada i calculada al teu navegador.',
  defaultName: 'Client Demo',
};
const es: typeof ca = {
  business: 'Peluquería Demo',
  title: 'Reserva tu hora',
  fake: 'Datos ficticios',
  service: 'Servicio',
  services: { cut: ['Corte y secado', 45, 28], color: ['Color', 90, 55], style: ['Peinado de evento', 60, 40] },
  min: 'min',
  day: 'Día',
  slots: 'Horas libres',
  pickDay: 'Elige un día para ver las horas libres.',
  full: 'Este día ya está completo. Prueba otro.',
  closed: 'cerrado',
  noSlots: 'sin horas',
  summary: 'Resumen',
  name: 'Tu nombre',
  confirm: 'Confirma la reserva',
  confirmed: 'Reserva confirmada',
  reminder: 'Recordatorio programado 24 horas antes (simulado: no se envía nada).',
  another: 'Haz otra reserva',
  price: 'Precio',
  when: 'Cuándo',
  available: (n) => `${n} horas libres`,
  note: 'Disponibilidad inventada y calculada en tu navegador.',
  defaultName: 'Cliente Demo',
};

const ALL_SLOTS = ['09:30', '10:15', '11:00', '11:45', '12:30', '16:00', '16:45', '17:30', '18:15', '19:00'];

function slotsFor(date: Date, service: Service) {
  if (date.getDay() === 0) return null; // closed on Sundays
  const r = seeded(date.getFullYear() * 400 + date.getMonth() * 31 + date.getDate() + service.length * 7);
  const list = ALL_SLOTS.filter((s) => (date.getDay() === 6 ? s < '14:00' : true) && r() > 0.45);
  return date.getDate() % 9 === 4 ? [] : list;
}

export default function BookingsDemo() {
  const c = useCopy({ ca, es });
  const locale = useLabLocale();
  const id = useId();
  const loc = locale === 'ca' ? 'ca-ES' : 'es-ES';
  const [today] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [service, setService] = useState<Service>('cut');
  const [day, setDay] = useState<number | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState(c.defaultName);
  const [done, setDone] = useState(false);

  // Two weeks starting on the Monday of the current week.
  const start = new Date(today);
  start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
  const weekday = new Intl.DateTimeFormat(loc, { weekday: 'short' });
  const long = new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long' });
  const monthLabel = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' }).format(today).replace(/^./, (x) => x.toUpperCase());
  const selected = day !== null ? days[day]! : null;
  const slots = selected ? slotsFor(selected, service) : null;
  const [sName, sMin, sPrice] = c.services[service];

  const reset = () => {
    setDone(false);
    setDay(null);
    setSlot(null);
  };

  return (
    <div className="grid min-h-full grid-cols-1 gap-4 bg-[radial-gradient(70%_60%_at_0%_0%,#ffffff_0%,transparent_60%),radial-gradient(70%_70%_at_100%_100%,#bfe3ff_0%,transparent_70%)] p-3 sm:p-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm text-ink-soft">{c.business}<FakeTag>{c.fake}</FakeTag></p>
          <h2 className="mt-1 text-2xl font-light tracking-[-0.02em] text-ink md:text-3xl">{c.title}</h2>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">{c.service}</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(c.services) as Service[]).map((k) => {
              const [n, m, p] = c.services[k];
              return (
                <label key={k} className={cx('relative cursor-pointer rounded-2xl p-3 transition-[background-color,box-shadow] duration-300', service === k ? 'bg-white shadow-[0_0_0_2px_var(--color-action),0_10px_24px_-14px_rgb(0_60_140/0.5)]' : 'glass-soft hover:bg-white/75')}>
                  <input type="radio" name={`${id}-svc`} value={k} checked={service === k} onChange={() => { setService(k); setSlot(null); setDone(false); }} className="peer sr-only" />
                  <span className="block text-sm font-semibold text-ink">{n}</span>
                  <span className="tabular block text-xs text-ink-soft">{m} {c.min} · {money(locale, p)}</span>
                  <span className="pointer-events-none absolute inset-0 rounded-2xl peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action" />
                </label>
              );
            })}
          </div>
        </fieldset>

        <section className="glass glass-rim rounded-[1.5rem] p-4" aria-labelledby={`${id}-cal`}>
          <h3 id={`${id}-cal`} className="text-sm font-medium text-ink">{c.day} · {monthLabel}</h3>
          <div className="mt-3 grid grid-cols-7 gap-1.5 text-center text-xs text-ink-faint" aria-hidden>
            {days.slice(0, 7).map((d) => <span key={d.toISOString()}>{weekday.format(d).replace('.', '')}</span>)}
          </div>
          <div className="mt-1.5 grid grid-cols-7 gap-1.5">
            {days.map((d, i) => {
              const past = d < today;
              const sl = slotsFor(d, service);
              const unavailable = past || !sl || sl.length === 0;
              const sel = day === i;
              return (
                <button
                  key={d.toISOString()}
                  type="button"
                  disabled={unavailable}
                  aria-pressed={sel}
                  aria-label={`${long.format(d)}${!sl ? `, ${c.closed}` : sl.length === 0 && !past ? `, ${c.noSlots}` : !past ? `, ${c.available(sl.length)}` : ''}`}
                  onClick={() => { setDay(i); setSlot(null); setDone(false); }}
                  className={cx(
                    'tabular relative grid aspect-square min-h-10 place-items-center rounded-xl text-sm transition-[background-color,color,transform] duration-300',
                    sel ? 'bg-action font-semibold text-white shadow-[0_10px_20px_-10px_rgb(0_112_224/0.9)]' : unavailable ? 'text-ink-faint/60 line-through decoration-ink/20' : 'bg-white/80 text-ink hover:-translate-y-px hover:bg-white',
                    d.getTime() === today.getTime() && !sel && 'ring-1 ring-action/50',
                  )}
                >
                  {d.getDate()}
                  {!unavailable && !sel ? <span className="absolute bottom-1 h-1 w-1 rounded-full bg-brand-cyan" aria-hidden /> : null}
                </button>
              );
            })}
          </div>
        </section>

        <section aria-labelledby={`${id}-slots`}>
          <h3 id={`${id}-slots`} className="text-sm font-medium text-ink">{c.slots}{selected ? ` · ${long.format(selected)}` : ''}</h3>
          {!selected ? <p className="mt-2 text-sm text-ink-soft">{c.pickDay}</p> : slots && slots.length === 0 ? <p className="mt-2 text-sm text-ink-soft">{c.full}</p> : (
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {slots?.map((s) => (
                <button
                  key={`${day}-${s}`}
                  type="button"
                  aria-pressed={slot === s}
                  onClick={() => { setSlot(s); setDone(false); }}
                  className={cx('aero-pop tabular min-h-11 rounded-xl text-sm font-medium transition-[background-color,color] duration-300', slot === s ? 'bg-action text-white' : 'bg-white/85 text-ink shadow-[inset_0_0_0_1px_rgb(10_26_58/0.08)] hover:bg-white')}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <aside className={cx('flex flex-col gap-4 self-start rounded-[1.6rem] p-5 lg:sticky lg:top-0', done ? 'bg-navy text-white shadow-[var(--shadow-float)]' : 'glass glass-rim')} aria-labelledby={`${id}-sum`} aria-live="polite">
        <h3 id={`${id}-sum`} className={cx('text-lg font-semibold tracking-tight', !done && 'text-ink')}>{done ? c.confirmed : c.summary}</h3>
        <dl className="space-y-3 text-sm">
          <div><dt className={done ? 'text-sky-200' : 'text-ink-faint'}>{c.service}</dt><dd className="font-medium">{sName} · {sMin} {c.min}</dd></div>
          <div><dt className={done ? 'text-sky-200' : 'text-ink-faint'}>{c.when}</dt><dd className="font-medium first-letter:uppercase">{selected && slot ? `${long.format(selected)}, ${slot}` : '—'}</dd></div>
          <div><dt className={done ? 'text-sky-200' : 'text-ink-faint'}>{c.price}</dt><dd className="tabular text-2xl font-semibold tracking-tight">{money(locale, sPrice)}</dd></div>
        </dl>
        {done ? (
          <>
            <p className="aero-pop rounded-xl bg-white/10 p-3 text-sm">{c.reminder}</p>
            <button type="button" onClick={reset} className="inline-flex min-h-11 items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-navy hover:bg-sky-50">{c.another}</button>
          </>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); if (slot) setDone(true); }} className="space-y-3">
            <div>
              <label htmlFor={`${id}-name`} className="text-sm font-medium text-ink">{c.name}</label>
              <input id={`${id}-name`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" className="mt-1 min-h-11 w-full rounded-xl bg-white/85 px-3 text-ink shadow-[inset_0_0_0_1px_rgb(10_26_58/0.12)] outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-action)]" />
            </div>
            <button type="submit" disabled={!slot || !name.trim()} className={cx(btn.primary, 'min-h-12 w-full text-base')}>{c.confirm}</button>
          </form>
        )}
        <p className={cx('text-xs', done ? 'text-sky-200' : 'text-ink-faint')}>{c.note}</p>
      </aside>
    </div>
  );
}
