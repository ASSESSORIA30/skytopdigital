'use client';

import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Announcer, FakeTag, btn, cx, money, useCopy, useLabLocale, useTimers } from '../ui';

type Tab = 'project' | 'invoices' | 'tickets' | 'files';
const TABS: Tab[] = ['project', 'invoices', 'tickets', 'files'];

const ca = {
  portal: 'Portal de clients',
  client: 'Hola, Cafeteria Exemple',
  fake: 'Dades fictícies',
  nav: 'Seccions del portal',
  tabs: { project: 'Projecte', invoices: 'Factures', tickets: 'Tiquets', files: 'Fitxers' } as Record<Tab, string>,
  projectName: 'Nova web amb reserves',
  progress: 'Progrés',
  milestones: [['Descoberta', 'done'], ['Disseny', 'done'], ['Desenvolupament', 'current'], ['Llançament', 'next']] as [string, 'done' | 'current' | 'next'][],
  states: { done: 'Fet', current: 'En curs', next: 'Pròximament' },
  approval: 'Pendent de la teva aprovació',
  approvalItem: 'Disseny de la pàgina de reserves v2',
  approve: 'Aprova el disseny',
  approved: 'Disseny aprovat. L’equip en rep l’avís (simulat).',
  meeting: 'Pròxima reunió',
  meetingWhen: 'Dijous, 10:00 · videotrucada',
  invNum: 'Número',
  invDate: 'Data',
  invAmount: 'Import',
  invStatus: 'Estat',
  paid: 'Pagada',
  due: 'Pendent',
  download: (n: string) => `Descarrega ${n}`,
  noFiles: 'Demo: aquí no hi ha fitxers reals per descarregar.',
  newTicket: 'Nou tiquet',
  subject: 'Què necessites?',
  subjectPh: 'Ex.: Canviar el text de la portada',
  createTicket: 'Crea el tiquet',
  ticketCreated: (n: string) => `Tiquet ${n} creat.`,
  open: 'Obert',
  inProgress: 'En curs',
  closed: 'Tancat',
  tickets: [['#14', 'Afegir el menú de cap de setmana', 'inProgress'], ['#12', 'Error a la foto del local', 'closed']] as [string, string, 'open' | 'inProgress' | 'closed'][],
  addFile: 'Afegeix un fitxer d’exemple',
  addFileNote: 'No es puja res: la demo només afegeix una fila de mostra.',
  sample: 'esborrany-carta-exemple.pdf',
  files: [['logo-final.svg', '18 kB'], ['fotos-local.zip', '24 MB'], ['textos-web.docx', '86 kB']] as [string, string][],
  today: 'avui',
  activity: 'Activitat recent',
  feed: [['L’equip ha pujat la versió 2 de la pàgina de reserves', 'fa 2 h'], ['Factura F-2026-0007 emesa', 'ahir'], ['Tiquet #14 en curs', 'fa 2 dies'], ['Reunió de seguiment completada', 'fa 5 dies']] as [string, string][],
};
const es: typeof ca = {
  portal: 'Portal de clientes',
  client: 'Hola, Cafetería Ejemplo',
  fake: 'Datos ficticios',
  nav: 'Secciones del portal',
  tabs: { project: 'Proyecto', invoices: 'Facturas', tickets: 'Tickets', files: 'Archivos' },
  projectName: 'Nueva web con reservas',
  progress: 'Progreso',
  milestones: [['Descubrimiento', 'done'], ['Diseño', 'done'], ['Desarrollo', 'current'], ['Lanzamiento', 'next']],
  states: { done: 'Hecho', current: 'En curso', next: 'Próximamente' },
  approval: 'Pendiente de tu aprobación',
  approvalItem: 'Diseño de la página de reservas v2',
  approve: 'Aprueba el diseño',
  approved: 'Diseño aprobado. El equipo recibe el aviso (simulado).',
  meeting: 'Próxima reunión',
  meetingWhen: 'Jueves, 10:00 · videollamada',
  invNum: 'Número',
  invDate: 'Fecha',
  invAmount: 'Importe',
  invStatus: 'Estado',
  paid: 'Pagada',
  due: 'Pendiente',
  download: (n) => `Descarga ${n}`,
  noFiles: 'Demo: aquí no hay archivos reales para descargar.',
  newTicket: 'Nuevo ticket',
  subject: '¿Qué necesitas?',
  subjectPh: 'Ej.: Cambiar el texto de la portada',
  createTicket: 'Crea el ticket',
  ticketCreated: (n) => `Ticket ${n} creado.`,
  open: 'Abierto',
  inProgress: 'En curso',
  closed: 'Cerrado',
  tickets: [['#14', 'Añadir el menú de fin de semana', 'inProgress'], ['#12', 'Error en la foto del local', 'closed']],
  addFile: 'Añade un archivo de ejemplo',
  addFileNote: 'No se sube nada: la demo solo añade una fila de muestra.',
  sample: 'borrador-carta-ejemplo.pdf',
  files: [['logo-final.svg', '18 kB'], ['fotos-local.zip', '24 MB'], ['textos-web.docx', '86 kB']],
  today: 'hoy',
  activity: 'Actividad reciente',
  feed: [['El equipo ha subido la versión 2 de la página de reservas', 'hace 2 h'], ['Factura F-2026-0007 emitida', 'ayer'], ['Ticket #14 en curso', 'hace 2 días'], ['Reunión de seguimiento completada', 'hace 5 días']],
};

const INVOICES: [string, string, number, boolean][] = [
  ['F-2026-0007', '01/12', 89, false],
  ['F-2026-0006', '01/11', 89, true],
  ['F-2026-0005', '01/10', 89, true],
  ['F-2026-0004', '01/09', 89, true],
];

const ICON: Record<Tab, string> = {
  project: 'M4 15l4-5 3 3 5-7',
  invoices: 'M6 3h8v14l-2-1.5L10 17l-2-1.5L6 17zM8 7h4M8 10h4',
  tickets: 'M4 6h12v3a2 2 0 000 4v3H4v-3a2 2 0 000-4z',
  files: 'M4 5h5l2 2h5v9H4z',
};

export default function PortalDemo() {
  const c = useCopy({ ca, es });
  const locale = useLabLocale();
  const id = useId();
  const { later } = useTimers();
  const [tab, setTab] = useState<Tab>('project');
  const [approved, setApproved] = useState(false);
  const [tickets, setTickets] = useState(c.tickets);
  const [subject, setSubject] = useState('');
  const [files, setFiles] = useState<[string, string, boolean?][]>(c.files);
  const [msg, setMsg] = useState('');
  const [toast, setToast] = useState('');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const progress = approved ? 68 : 62;

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : (i + dir + TABS.length) % TABS.length;
    setTab(TABS[next]!);
    tabRefs.current[next]?.focus();
  };

  const flash = (t: string) => {
    setToast(t);
    later(() => setToast(''), 2600);
  };

  const statusPill = (s: 'open' | 'inProgress' | 'closed') => (
    <span className={cx('shrink-0 rounded-full px-2 py-0.5 text-xs font-medium', s === 'open' ? 'bg-sky-100 text-electric-ink' : s === 'inProgress' ? 'bg-[#fff1d6] text-warning' : 'bg-[#0f7a55]/12 text-success')}>{c[s]}</span>
  );

  return (
    <div className="relative grid min-h-full grid-cols-1 gap-4 bg-[radial-gradient(70%_60%_at_100%_0%,#bfe3ff_0%,transparent_60%),radial-gradient(60%_60%_at_0%_100%,#ffffff_0%,transparent_70%)] p-3 sm:p-5 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <nav className="glass glass-rim flex flex-col gap-3 rounded-[1.6rem] p-3 lg:p-4" aria-label={c.portal}>
        <div className="px-1">
          <p className="text-xs text-ink-faint">{c.portal}</p>
          <p className="text-sm font-semibold text-ink">{c.client}</p>
          <FakeTag className="mt-1.5">{c.fake}</FakeTag>
        </div>
        <div role="tablist" aria-label={c.nav} aria-orientation="vertical" className="-mx-1 flex gap-1 overflow-x-auto px-1 lg:flex-col lg:overflow-visible">
          {TABS.map((t, i) => (
            <button
              key={t}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`${id}-tab-${t}`}
              role="tab"
              type="button"
              aria-selected={tab === t}
              aria-controls={`${id}-panel`}
              tabIndex={tab === t ? 0 : -1}
              onClick={() => setTab(t)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={cx('flex min-h-10 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors', tab === t ? 'bg-white text-ink shadow-[0_6px_16px_-8px_rgb(0_60_140/0.45)]' : 'text-ink-soft hover:bg-white/60 hover:text-ink')}
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden><path d={ICON[t]} /></svg>
              {c.tabs[t]}
              {t === 'invoices' ? <span className="ml-auto h-2 w-2 rounded-full bg-warning" aria-hidden /> : null}
            </button>
          ))}
        </div>
      </nav>

      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} tabIndex={0} className="min-w-0 rounded-[1.6rem] outline-none">
        {tab === 'project' ? (
          <div key="p" className="aero-pop grid gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
            <section className="glass glass-rim rounded-[1.6rem] p-5">
              <p className="text-sm text-ink-soft">{c.progress}</p>
              <h2 className="text-2xl font-light tracking-[-0.02em] text-ink md:text-3xl">{c.projectName}</h2>
              <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center">
                <div className="relative h-36 w-36 shrink-0">
                  <svg viewBox="0 0 40 40" className="h-full w-full -rotate-90" aria-hidden>
                    <circle cx="20" cy="20" r="16" fill="none" stroke="#dcefff" strokeWidth="4.5" />
                    <circle cx="20" cy="20" r="16" fill="none" stroke="#0085f4" strokeWidth="4.5" strokeLinecap="round" pathLength={100} strokeDasharray="100" strokeDashoffset={100 - progress} className="transition-[stroke-dashoffset] duration-1000 ease-[var(--ease-altitude)]" />
                  </svg>
                  <span className="tabular absolute inset-0 grid place-items-center text-3xl font-semibold tracking-tight text-ink">{progress} %</span>
                </div>
                <ol className="flex-1 space-y-2.5">
                  {c.milestones.map(([n, s]) => (
                    <li key={n} className="flex items-center gap-3 text-sm">
                      <span className={cx('grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold', s === 'done' ? 'bg-action text-white' : s === 'current' ? 'bg-sky-100 text-electric-ink ring-2 ring-action' : 'bg-white/70 text-ink-faint ring-1 ring-ink/10')} aria-hidden>{s === 'done' ? '✓' : ''}</span>
                      <span className={cx('flex-1', s === 'next' ? 'text-ink-soft' : 'font-medium text-ink')}>{n}</span>
                      <span className="text-xs text-ink-faint">{c.states[s]}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
            <div className="flex flex-col gap-4">
              <section className={cx('rounded-[1.6rem] p-5 transition-colors duration-500', approved ? 'bg-[#0f7a55] text-white' : 'glass glass-rim')} aria-live="polite">
                <p className={cx('text-xs', approved ? 'text-white/85' : 'text-ink-faint')}>{c.approval}</p>
                <p className={cx('mt-1 font-semibold', !approved && 'text-ink')}>{c.approvalItem}</p>
                {approved ? <p className="mt-2 text-sm">{c.approved}</p> : <button type="button" onClick={() => setApproved(true)} className={cx(btn.primary, 'mt-3 w-full')}>{c.approve}</button>}
              </section>
              <section className="glass glass-rim rounded-[1.6rem] p-5">
                <p className="text-xs text-ink-faint">{c.meeting}</p>
                <p className="mt-1 font-semibold text-ink">{c.meetingWhen}</p>
              </section>
            </div>
            <section className="glass glass-rim rounded-[1.6rem] p-5 xl:col-span-2">
              <h3 className="text-sm font-semibold text-ink">{c.activity}</h3>
              <ol className="mt-3 space-y-1">
                {c.feed.map(([e, when], i) => (
                  <li key={e} className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-white/50">
                    <span className={cx('h-2 w-2 shrink-0 rounded-full', i === 0 ? 'bg-action' : 'bg-sky-300')} aria-hidden />
                    <span className="flex-1 text-ink">{e}</span>
                    <span className="shrink-0 text-xs text-ink-faint">{when}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        ) : null}

        {tab === 'invoices' ? (
          <section key="i" className="aero-pop glass glass-rim overflow-hidden rounded-[1.6rem]">
            <h2 className="sr-only">{c.tabs.invoices}</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[30rem] text-left text-sm">
                <thead className="text-xs text-ink-faint">
                  <tr className="border-b border-white/70">
                    <th scope="col" className="px-5 py-3 font-medium">{c.invNum}</th>
                    <th scope="col" className="px-3 py-3 font-medium">{c.invDate}</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">{c.invAmount}</th>
                    <th scope="col" className="px-3 py-3 font-medium">{c.invStatus}</th>
                    <th scope="col" className="px-5 py-3"><span className="sr-only">PDF</span></th>
                  </tr>
                </thead>
                <tbody>
                  {INVOICES.map(([n, d, a, paid]) => (
                    <tr key={n} className="border-b border-white/60 last:border-0">
                      <td className="tabular px-5 py-3 font-medium text-ink">{n}</td>
                      <td className="tabular px-3 py-3 text-ink-soft">{d}</td>
                      <td className="tabular px-3 py-3 text-right text-ink">{money(locale, a, 2)}</td>
                      <td className="px-3 py-3"><span className={cx('rounded-full px-2 py-0.5 text-xs font-medium', paid ? 'bg-[#0f7a55]/12 text-success' : 'bg-[#fff1d6] text-warning')}>{paid ? c.paid : c.due}</span></td>
                      <td className="px-5 py-3 text-right">
                        <button type="button" onClick={() => flash(c.noFiles)} aria-label={c.download(n)} className="inline-grid h-8 w-8 place-items-center rounded-full bg-white/80 text-ink-soft hover:bg-white hover:text-ink">
                          <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M10 3v10m-4-4l4 4 4-4M4 16h12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {tab === 'tickets' ? (
          <div key="t" className="aero-pop grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <section className="glass glass-rim rounded-[1.6rem] p-3">
              <h2 className="sr-only">{c.tabs.tickets}</h2>
              <ul className="space-y-2">
                {tickets.map(([n, t, s]) => (
                  <li key={n} className="aero-pop flex items-center gap-3 rounded-2xl bg-white/75 px-4 py-3">
                    <span className="tabular text-sm font-semibold text-electric-ink">{n}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-ink">{t}</span>
                    {statusPill(s)}
                  </li>
                ))}
              </ul>
            </section>
            <form
              className="glass glass-rim flex flex-col gap-3 rounded-[1.6rem] p-5"
              onSubmit={(e) => {
                e.preventDefault();
                const v = subject.trim();
                if (!v) return;
                const n = `#${15 + tickets.length - 2}`;
                setTickets((x) => [[n, v, 'open'], ...x]);
                setSubject('');
                setMsg(c.ticketCreated(n));
              }}
            >
              <h3 className="font-semibold text-ink">{c.newTicket}</h3>
              <label htmlFor={`${id}-subj`} className="text-sm text-ink-soft">{c.subject}</label>
              <textarea id={`${id}-subj`} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} rows={3} placeholder={c.subjectPh} className="rounded-xl bg-white/85 p-3 text-sm text-ink shadow-[inset_0_0_0_1px_rgb(10_26_58/0.12)] outline-none placeholder:text-ink-faint focus-visible:shadow-[inset_0_0_0_2px_var(--color-action)]" />
              <button type="submit" disabled={!subject.trim()} className={btn.primary}>{c.createTicket}</button>
            </form>
          </div>
        ) : null}

        {tab === 'files' ? (
          <section key="f" className="aero-pop glass glass-rim rounded-[1.6rem] p-3">
            <h2 className="sr-only">{c.tabs.files}</h2>
            <ul className="space-y-2">
              {files.map(([n, size, isNew]) => (
                <li key={n} className="aero-pop flex items-center gap-3 rounded-2xl bg-white/75 px-4 py-3">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-100 text-[10px] font-bold uppercase text-electric-ink" aria-hidden>{n.split('.').pop()}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{n}</span>
                  <span className="tabular text-xs text-ink-faint">{size}{isNew ? ` · ${c.today}` : ''}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-3 px-1 pb-1">
              <button
                type="button"
                disabled={files.length > c.files.length}
                onClick={() => {
                  setFiles((f) => [[c.sample, '210 kB', true], ...f]);
                  setMsg(c.sample);
                }}
                className={btn.ghost}
              >
                {c.addFile}
              </button>
              <p className="text-xs text-ink-faint">{c.addFileNote}</p>
            </div>
          </section>
        ) : null}
      </div>

      {toast ? <p role="status" className="aero-pop glass ring-1 ring-white/80 absolute bottom-4 left-1/2 z-20 w-max max-w-[90%] -translate-x-1/2 rounded-full px-4 py-2 text-sm text-ink">{toast}</p> : null}
      <Announcer message={msg} />
    </div>
  );
}
