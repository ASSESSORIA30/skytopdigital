'use client';

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import type { Locale } from '@/i18n/routing';
import { Announcer, FakeTag, btn, cx, money, useCopy, useCountUp, useLabLocale } from '../ui';

type Stage = 'lead' | 'contacted' | 'proposal' | 'won';
const STAGES: Stage[] = ['lead', 'contacted', 'proposal', 'won'];
const PROB: Record<Stage, number> = { lead: 0.1, contacted: 0.3, proposal: 0.6, won: 1 };

interface Deal { id: string; company: string; contact: string; product: string; value: number; stage: Stage; days: number }

const ca = {
  title: 'Pipeline comercial',
  workspace: 'CRM · Estudi Demo',
  fake: 'Dades fictícies',
  stages: { lead: 'Nou', contacted: 'Contactat', proposal: 'Proposta', won: 'Guanyat' } as Record<Stage, string>,
  open: 'Pipeline obert',
  weighted: 'Previsió ponderada',
  won: 'Guanyat',
  hint: 'Arrossega les targetes entre columnes o fes servir les fletxes. Obre una targeta per veure’n el detall.',
  moveLeft: (c: string, s: string) => `Mou ${c} a ${s}`,
  moveRight: (c: string, s: string) => `Mou ${c} a ${s}`,
  moved: (c: string, s: string, w: string) => `${c} mogut a ${s}. Previsió ponderada: ${w}.`,
  days: (n: number) => `fa ${n} d`,
  drag: 'Arrossega',
  detail: 'Detall de l’oportunitat',
  close: 'Tanca el detall',
  contact: 'Contacte',
  value: 'Import',
  stage: 'Fase',
  probability: 'Probabilitat',
  next: 'Pròxim pas',
  activity: 'Activitat',
  nextSteps: { lead: 'Primera trucada de descoberta', contacted: 'Enviar proposta personalitzada', proposal: 'Reunió de tancament', won: 'Inici del projecte' } as Record<Stage, string>,
  log: ['Formulari web rebut', 'Trucada de 12 min', 'Proposta enviada per correu'],
  deals: [
    ['Cafeteria Exemple', 'Laia', 'Web i reserves', 2400, 'lead', 2],
    ['Estudi Demo', 'Marc', 'CRM a mida', 6800, 'contacted', 5],
    ['Clínica Prova', 'Núria', 'Agent d’IA', 3900, 'proposal', 3],
    ['Ferreteria Mostra', 'Pau', 'Botiga online', 1800, 'lead', 1],
    ['Taller Fictici', 'Jordi', 'Automatitzacions', 4800, 'contacted', 8],
    ['Hotel Imaginari', 'Clara', 'Web 3D', 9200, 'proposal', 6],
    ['Acadèmia Inventada', 'Oriol', 'Portal de clients', 2950, 'won', 12],
    ['Gimnàs Exemple', 'Anna', 'WhatsApp IA', 3300, 'lead', 4],
  ] as [string, string, string, number, Stage, number][],
};
const es: typeof ca = {
  title: 'Pipeline comercial',
  workspace: 'CRM · Estudio Demo',
  fake: 'Datos ficticios',
  stages: { lead: 'Nuevo', contacted: 'Contactado', proposal: 'Propuesta', won: 'Ganado' },
  open: 'Pipeline abierto',
  weighted: 'Previsión ponderada',
  won: 'Ganado',
  hint: 'Arrastra las tarjetas entre columnas o usa las flechas. Abre una tarjeta para ver su detalle.',
  moveLeft: (c, s) => `Mueve ${c} a ${s}`,
  moveRight: (c, s) => `Mueve ${c} a ${s}`,
  moved: (c, s, w) => `${c} movido a ${s}. Previsión ponderada: ${w}.`,
  days: (n) => `hace ${n} d`,
  drag: 'Arrastra',
  detail: 'Detalle de la oportunidad',
  close: 'Cierra el detalle',
  contact: 'Contacto',
  value: 'Importe',
  stage: 'Fase',
  probability: 'Probabilidad',
  next: 'Próximo paso',
  activity: 'Actividad',
  nextSteps: { lead: 'Primera llamada de descubrimiento', contacted: 'Enviar propuesta personalizada', proposal: 'Reunión de cierre', won: 'Inicio del proyecto' },
  log: ['Formulario web recibido', 'Llamada de 12 min', 'Propuesta enviada por correo'],
  deals: [
    ['Cafetería Ejemplo', 'Laia', 'Web y reservas', 2400, 'lead', 2],
    ['Estudio Demo', 'Marc', 'CRM a medida', 6800, 'contacted', 5],
    ['Clínica Prueba', 'Núria', 'Agente de IA', 3900, 'proposal', 3],
    ['Ferretería Muestra', 'Pau', 'Tienda online', 1800, 'lead', 1],
    ['Taller Ficticio', 'Jordi', 'Automatizaciones', 4800, 'contacted', 8],
    ['Hotel Imaginario', 'Clara', 'Web 3D', 9200, 'proposal', 6],
    ['Academia Inventada', 'Oriol', 'Portal de clientes', 2950, 'won', 12],
    ['Gimnasio Ejemplo', 'Anna', 'WhatsApp IA', 3300, 'lead', 4],
  ],
};

const STAGE_TONE: Record<Stage, string> = { lead: 'bg-sky-300', contacted: 'bg-brand-cyan', proposal: 'bg-electric', won: 'bg-[#0f7a55]' };

function Total({ label, value, locale, strong }: { label: string; value: number; locale: Locale; strong?: boolean }) {
  const v = useCountUp(value);
  return (
    <div className={cx('rounded-2xl px-4 py-2.5', strong ? 'bg-navy text-white' : 'bg-white/70')}>
      <p className={cx('text-xs', strong ? 'text-sky-200' : 'text-ink-faint')}>{label}</p>
      <p className="tabular text-xl font-semibold tracking-tight md:text-2xl">{money(locale, Math.round(v))}</p>
    </div>
  );
}

export default function CrmDemo() {
  const c = useCopy({ ca, es });
  const locale = useLabLocale();
  const [deals, setDeals] = useState<Deal[]>(() => c.deals.map(([company, contact, product, value, stage, days], i) => ({ id: `d${i}`, company, contact, product, value, stage, days })));
  const [openId, setOpenId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; over: Stage | null } | null>(null);
  const start = useRef<{ id: string; x: number; y: number; pointer: number; active: boolean } | null>(null);
  const suppressClick = useRef(false);
  const drawer = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const open = deals.filter((d) => d.stage !== 'won').reduce((a, d) => a + d.value, 0);
  const weighted = deals.reduce((a, d) => a + d.value * PROB[d.stage], 0);
  const won = deals.filter((d) => d.stage === 'won').reduce((a, d) => a + d.value, 0);

  const move = (id: string, stage: Stage) => {
    const next = deals.map((d) => (d.id === id ? { ...d, stage, days: 0 } : d));
    const deal = next.find((d) => d.id === id)!;
    const w = next.reduce((a, d) => a + d.value * PROB[d.stage], 0);
    setDeals(next);
    setMsg(c.moved(deal.company, c.stages[stage], money(locale, Math.round(w))));
  };

  const colAt = (x: number, y: number): Stage | null => {
    for (const el of document.elementsFromPoint(x, y)) {
      const col = (el as HTMLElement).dataset?.col as Stage | undefined;
      if (col) return col;
    }
    return null;
  };

  const onDown = (e: RPointerEvent<HTMLElement>, id: string) => {
    const handle = (e.target as HTMLElement).closest('[data-handle]');
    if (e.button !== 0 || (e.pointerType !== 'mouse' && !handle)) return;
    if ((e.target as HTMLElement).closest('[data-nodrag]')) return;
    start.current = { id, x: e.clientX, y: e.clientY, pointer: e.pointerId, active: false };
    // Touch drags start on the handle: capture at once so the browser does not scroll.
    if (handle) e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPointerEvent<HTMLElement>) => {
    const s = start.current;
    if (!s || s.pointer !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.active && Math.hypot(dx, dy) < 6) return;
    if (!s.active && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    s.active = true;
    setDrag({ id: s.id, dx, dy, over: colAt(e.clientX, e.clientY) });
  };
  const onUp = (e: RPointerEvent<HTMLElement>) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (s.active) {
      suppressClick.current = true;
      window.setTimeout(() => (suppressClick.current = false), 0);
      const target = colAt(e.clientX, e.clientY);
      const deal = deals.find((d) => d.id === s.id);
      if (target && deal && deal.stage !== target) move(s.id, target);
    }
    setDrag(null);
  };

  const openDeal = (id: string, el: HTMLElement) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    opener.current = el;
    setOpenId(id);
  };
  const closeDeal = () => {
    setOpenId(null);
    opener.current?.focus();
  };

  useEffect(() => {
    if (!openId) return;
    drawer.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenId(null);
        opener.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [openId]);

  const current = deals.find((d) => d.id === openId) ?? null;

  return (
    <div className="relative flex min-h-full flex-col bg-[radial-gradient(90%_70%_at_100%_0%,#bfe3ff_0%,transparent_60%),radial-gradient(70%_60%_at_0%_100%,#dcefff_0%,transparent_70%)] p-3 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm text-ink-soft">{c.workspace}<FakeTag>{c.fake}</FakeTag></p>
          <h2 className="mt-1 text-2xl font-light tracking-[-0.02em] text-ink md:text-3xl">{c.title}</h2>
        </div>
        <div className="grid w-full grid-cols-3 gap-2 sm:w-auto">
          <Total label={c.open} value={open} locale={locale} />
          <Total label={c.weighted} value={weighted} locale={locale} strong />
          <Total label={c.won} value={won} locale={locale} />
        </div>
      </div>
      <p className="mt-3 text-sm text-ink-faint">{c.hint}</p>

      <div className="-mx-3 mt-4 flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-2 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-4 lg:overflow-visible">
        {STAGES.map((stage, si) => {
          const list = deals.filter((d) => d.stage === stage);
          const sum = list.reduce((a, d) => a + d.value, 0);
          const over = drag?.over === stage;
          return (
            <section
              key={stage}
              data-col={stage}
              aria-label={c.stages[stage]}
              className={cx(
                'glass-soft flex w-[78%] shrink-0 snap-start flex-col rounded-[1.4rem] p-2.5 transition-[background-color,box-shadow] duration-300 sm:w-[46%] lg:w-auto',
                over && 'bg-white/85 shadow-[0_0_0_2px_var(--color-action),0_20px_40px_-20px_rgb(0_60_140/0.5)]',
              )}
            >
              <header className="flex items-center gap-2 px-1.5 pb-2 pt-1">
                <span className={cx('h-2.5 w-2.5 rounded-full', STAGE_TONE[stage])} aria-hidden />
                <h3 className="text-sm font-semibold text-ink">{c.stages[stage]}</h3>
                <span className="tabular rounded-full bg-white/80 px-1.5 text-xs text-ink-faint">{list.length}</span>
                <span className="tabular ml-auto text-xs font-medium text-ink-soft">{money(locale, sum)}</span>
              </header>
              <ul className="flex min-h-24 flex-1 flex-col gap-2">
                {list.map((d) => {
                  const dragging = drag?.id === d.id;
                  return (
                    <li
                      key={`${d.id}-${d.stage}`}
                      className={cx('aero-pop relative', dragging && 'z-30')}
                      style={dragging ? { transform: `translate(${drag.dx}px, ${drag.dy}px) rotate(2deg)`, animation: 'none', opacity: 1 } : undefined}
                    >
                      <div
                        onPointerDown={(e) => onDown(e, d.id)}
                        onPointerMove={onMove}
                        onPointerUp={onUp}
                        onPointerCancel={() => {
                          start.current = null;
                          setDrag(null);
                        }}
                        className={cx(
                          'group rounded-2xl bg-white/90 p-3 shadow-[0_1px_0_white_inset,0_6px_18px_-10px_rgb(0_40_100/0.35)] ring-1 ring-ink/5 transition-shadow',
                          dragging ? 'cursor-grabbing shadow-[0_24px_50px_-16px_rgb(0_60_140/0.55)] ring-action/40' : 'md:cursor-grab',
                        )}
                      >
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={(e) => openDeal(d.id, e.currentTarget)}
                            className="min-w-0 flex-1 rounded-lg text-left"
                            aria-haspopup="dialog"
                          >
                            <span className="block truncate text-sm font-semibold text-ink">{d.company}</span>
                            <span className="block truncate text-xs text-ink-faint">{d.contact} · {d.product}</span>
                          </button>
                          <span data-handle className="grid h-7 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-md text-ink-faint hover:bg-sky-50" title={c.drag} aria-hidden>
                            <svg viewBox="0 0 10 16" className="h-3.5 w-2.5" fill="currentColor">{[2, 8, 14].flatMap((y) => [2, 8].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.4" />))}</svg>
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-center gap-1.5">
                          <span className="tabular text-sm font-semibold text-electric-ink">{money(locale, d.value)}</span>
                          <span className="text-[11px] text-ink-faint">{c.days(d.days)}</span>
                          <span className="ml-auto flex gap-1" data-nodrag>
                            <button
                              type="button"
                              disabled={si === 0}
                              onClick={() => move(d.id, STAGES[si - 1]!)}
                              aria-label={si > 0 ? c.moveLeft(d.company, c.stages[STAGES[si - 1]!]) : undefined}
                              className="grid h-7 w-7 place-items-center rounded-full bg-sky-50 text-ink-soft transition-colors hover:bg-sky-100 hover:text-ink disabled:opacity-30"
                            >
                              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden><path d="M12 5l-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            </button>
                            <button
                              type="button"
                              disabled={si === STAGES.length - 1}
                              onClick={() => move(d.id, STAGES[si + 1]!)}
                              aria-label={si < STAGES.length - 1 ? c.moveRight(d.company, c.stages[STAGES[si + 1]!]) : undefined}
                              className="grid h-7 w-7 place-items-center rounded-full bg-sky-50 text-ink-soft transition-colors hover:bg-sky-100 hover:text-ink disabled:opacity-30"
                            >
                              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden><path d="M8 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            </button>
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      {current ? (
        <>
          <div className="absolute inset-0 z-40 bg-ink/10 backdrop-blur-[2px]" onClick={closeDeal} aria-hidden />
          <div
            ref={drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="crm-drawer-title"
            tabIndex={-1}
            className="glass glass-rim absolute inset-y-2 right-2 z-50 flex w-[calc(100%-1rem)] max-w-sm flex-col gap-4 overflow-y-auto rounded-[1.6rem] p-5 outline-none sm:inset-y-3 sm:right-3"
            onKeyDown={(e) => {
              if (e.key !== 'Tab') return;
              const f = drawer.current?.querySelectorAll<HTMLElement>('button, select, input');
              if (!f?.length) return;
              const first = f[0]!;
              const last = f[f.length - 1]!;
              if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
              } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
              }
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-ink-faint">{c.detail}</p>
                <h3 id="crm-drawer-title" className="mt-1 text-xl font-semibold tracking-tight text-ink">{current.company}</h3>
                <p className="text-sm text-ink-soft">{current.product}</p>
              </div>
              <button type="button" onClick={closeDeal} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/80 text-ink hover:bg-white" aria-label={c.close}>
                <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-white/70 p-3"><dt className="text-xs text-ink-faint">{c.contact}</dt><dd className="font-medium text-ink">{current.contact}</dd></div>
              <div className="rounded-xl bg-white/70 p-3"><dt className="text-xs text-ink-faint">{c.probability}</dt><dd className="tabular font-medium text-ink">{Math.round(PROB[current.stage] * 100)} %</dd></div>
            </dl>
            <div>
              <label htmlFor="crm-value" className="flex justify-between text-sm font-medium text-ink">
                {c.value}
                <span className="tabular text-electric-ink">{money(locale, current.value)}</span>
              </label>
              <input
                id="crm-value"
                type="range"
                min={500}
                max={20000}
                step={100}
                value={current.value}
                onChange={(e) => setDeals((all) => all.map((d) => (d.id === current.id ? { ...d, value: Number(e.target.value) } : d)))}
                className="mt-2 w-full accent-[var(--color-action)]"
              />
            </div>
            <div>
              <label htmlFor="crm-stage" className="text-sm font-medium text-ink">{c.stage}</label>
              <select
                id="crm-stage"
                value={current.stage}
                onChange={(e) => move(current.id, e.target.value as Stage)}
                className="mt-1.5 min-h-10 w-full rounded-xl border-0 bg-white/85 px-3 text-sm text-ink shadow-[inset_0_0_0_1px_rgb(10_26_58/0.12)]"
              >
                {STAGES.map((s) => <option key={s} value={s}>{c.stages[s]}</option>)}
              </select>
            </div>
            <div className="rounded-xl bg-sky-50 p-3">
              <p className="text-xs text-ink-faint">{c.next}</p>
              <p className="text-sm font-medium text-ink">{c.nextSteps[current.stage]}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-ink">{c.activity}</p>
              <ol className="mt-2 space-y-2 border-l border-sky-200 pl-4">
                {c.log.slice(0, STAGES.indexOf(current.stage) + 1).map((l, i) => (
                  <li key={l} className="relative text-sm text-ink-soft">
                    <span className="absolute -left-[1.3rem] top-1.5 h-2 w-2 rounded-full bg-action" aria-hidden />
                    {l}
                    <span className="tabular ml-2 text-xs text-ink-faint">{c.days(current.days + 3 * (2 - i))}</span>
                  </li>
                ))}
              </ol>
            </div>
            <button type="button" onClick={closeDeal} className={cx(btn.ghost, 'mt-auto')}>{c.close}</button>
          </div>
        </>
      ) : null}
      <Announcer message={msg} />
    </div>
  );
}
