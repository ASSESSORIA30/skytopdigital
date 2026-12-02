'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { FakeTag, btn, cx, useCopy, useReduced, useTimers } from '../ui';

type Status = 'idle' | 'running' | 'done' | 'skipped';

const ca = {
  title: 'Nou contacte des de la web',
  sub: 'Flux d’automatització · Estudi Demo',
  fake: 'Dades fictícies',
  run: 'Executa',
  running: 'Executant…',
  reset: 'Reinicia',
  log: 'Registre d’execució',
  empty: 'Prem «Executa» per enviar un formulari de prova pel flux.',
  on: 'Activat',
  toggle: (n: string) => `Activa el pas: ${n}`,
  status: { idle: 'En espera', running: 'En curs', done: 'Fet', skipped: 'Omès' } as Record<Status, string>,
  trigger: 'Disparador',
  payload: 'Dades d’entrada',
  json: '{ "nom": "Laia", "empresa": "Cafeteria Exemple", "servei": "web" }',
  finished: (ms: string, n: number) => `Execució completada en ${ms} s · ${n} passos`,
  steps: [
    { t: 'Formulari web rebut', d: 'Cafeteria Exemple demana pressupost per a una web.', log: 'Formulari rebut de cafeteria@exemple.test' },
    { t: 'Crea el contacte al CRM', d: 'Desa el contacte i l’oportunitat a la fase «Nou».', log: 'Contacte creat al CRM · oportunitat #D-0142' },
    { t: 'Classifica amb IA', d: 'Detecta el servei, la urgència i la mida del projecte.', log: 'IA: servei «Web i reserves», urgència mitjana' },
    { t: 'WhatsApp de benvinguda', d: 'Envia un missatge amb el resum i un enllaç per agendar.', log: 'WhatsApp enviat a +34 600 000 000 (fictici)' },
    { t: 'Avisa l’equip', d: 'Correu al comercial assignat amb el resum de la IA.', log: 'Correu enviat a equip@estudi-demo.test' },
    { t: 'Tasca de seguiment', d: 'Crea una tasca per trucar d’aquí a 24 hores.', log: 'Tasca creada: trucar demà a les 10:00' },
  ],
};
const es: typeof ca = {
  title: 'Nuevo contacto desde la web',
  sub: 'Flujo de automatización · Estudio Demo',
  fake: 'Datos ficticios',
  run: 'Ejecutar',
  running: 'Ejecutando…',
  reset: 'Reiniciar',
  log: 'Registro de ejecución',
  empty: 'Pulsa «Ejecutar» para enviar un formulario de prueba por el flujo.',
  on: 'Activado',
  toggle: (n) => `Activa el paso: ${n}`,
  status: { idle: 'En espera', running: 'En curso', done: 'Hecho', skipped: 'Omitido' },
  trigger: 'Disparador',
  payload: 'Datos de entrada',
  json: '{ "nombre": "Laia", "empresa": "Cafetería Ejemplo", "servicio": "web" }',
  finished: (ms, n) => `Ejecución completada en ${ms} s · ${n} pasos`,
  steps: [
    { t: 'Formulario web recibido', d: 'Cafetería Ejemplo pide presupuesto para una web.', log: 'Formulario recibido de cafeteria@ejemplo.test' },
    { t: 'Crea el contacto en el CRM', d: 'Guarda el contacto y la oportunidad en la fase «Nuevo».', log: 'Contacto creado en el CRM · oportunidad #D-0142' },
    { t: 'Clasifica con IA', d: 'Detecta el servicio, la urgencia y el tamaño del proyecto.', log: 'IA: servicio «Web y reservas», urgencia media' },
    { t: 'WhatsApp de bienvenida', d: 'Envía un mensaje con el resumen y un enlace para agendar.', log: 'WhatsApp enviado a +34 600 000 000 (ficticio)' },
    { t: 'Avisa al equipo', d: 'Correo al comercial asignado con el resumen de la IA.', log: 'Correo enviado a equipo@estudio-demo.test' },
    { t: 'Tarea de seguimiento', d: 'Crea una tarea para llamar dentro de 24 horas.', log: 'Tarea creada: llamar mañana a las 10:00' },
  ],
};

const ICONS = [
  'M4 5h12v10H4zM4 8h12', // form
  'M10 4a3 3 0 110 6 3 3 0 010-6zM4 16c1-3 3.5-4 6-4s5 1 6 4', // contact
  'M10 3l1.6 3.9L16 8l-4.4 1.1L10 13l-1.6-3.9L4 8l4.4-1.1z', // spark
  'M4 15l1-3.5A6 6 0 1110 16a6 6 0 01-2.8-.7z', // chat
  'M3.5 5.5h13v9h-13zM3.5 5.5l6.5 5 6.5-5', // mail
  'M5 4h10v12H5zM8 8l1.5 1.5L12.5 7M8 12.5h4', // task
];

export default function AutomationDemo() {
  const c = useCopy({ ca, es });
  const reduced = useReduced();
  const { later, clear } = useTimers();
  const [enabled, setEnabled] = useState<boolean[]>(() => c.steps.map(() => true));
  const [status, setStatus] = useState<Status[]>(() => c.steps.map(() => 'idle'));
  const [packet, setPacket] = useState<number | null>(null);
  const [log, setLog] = useState<{ time: string; text: string; tone: 'ok' | 'skip' | 'end' }[]>([]);
  const [running, setRunning] = useState(false);
  const [runs, setRuns] = useState(0);
  const nodes = useRef<(HTMLLIElement | null)[]>([]);
  const flow = useRef<HTMLOListElement>(null);
  const [tops, setTops] = useState<number[]>([]);

  useLayoutEffect(() => {
    const measure = () => {
      const base = flow.current?.getBoundingClientRect().top ?? 0;
      setTops(nodes.current.map((n) => (n ? n.getBoundingClientRect().top - base + 34 : 0)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (flow.current) ro.observe(flow.current);
    return () => ro.disconnect();
  }, []);

  const step = reduced ? 350 : 820;

  const run = () => {
    clear();
    setRunning(true);
    setLog([]);
    setStatus(c.steps.map(() => 'idle'));
    const t0 = 120;
    let elapsed = 0;
    c.steps.forEach((s, i) => {
      const at = i * step;
      later(() => {
        setPacket(i);
        if (enabled[i]) setStatus((st) => st.map((x, k) => (k === i ? 'running' : x)));
      }, at);
      later(() => {
        const ms = t0 + i * (enabled[i] ? 310 : 5) + (i === 2 ? 640 : 0);
        elapsed = ms;
        setStatus((st) => st.map((x, k) => (k === i ? (enabled[i] ? 'done' : 'skipped') : x)));
        setLog((l) => [...l, { time: `+${(ms / 1000).toFixed(2)} s`, text: enabled[i] ? s.log : `${c.status.skipped}: ${s.t}`, tone: enabled[i] ? 'ok' : 'skip' }]);
      }, at + step * 0.7);
    });
    later(() => {
      setPacket(null);
      setRunning(false);
      setRuns((r) => r + 1);
      setLog((l) => [...l, { time: '', text: c.finished((elapsed / 1000 + 0.2).toFixed(1), enabled.filter(Boolean).length), tone: 'end' }]);
    }, c.steps.length * step + 200);
  };

  const reset = () => {
    clear();
    setRunning(false);
    setPacket(null);
    setLog([]);
    setStatus(c.steps.map(() => 'idle'));
  };

  return (
    <div className="flex min-h-full flex-col gap-4 bg-[radial-gradient(70%_60%_at_0%_0%,#ffffff_0%,transparent_60%),linear-gradient(160deg,#eef7ff_0%,#bfe3ff_100%)] p-3 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm text-ink-soft">{c.sub}<FakeTag>{c.fake}</FakeTag></p>
          <h2 className="mt-1 text-2xl font-light tracking-[-0.02em] text-ink md:text-3xl">{c.title}</h2>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={reset} className={btn.ghost}>{c.reset}</button>
          <button type="button" onClick={run} disabled={running} className={btn.primary}>
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M6 4.5v11l9-5.5z" fill="currentColor" /></svg>
            {running ? c.running : c.run}
          </button>
        </div>
      </div>

      <div className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <ol ref={flow} className="relative space-y-3 pl-0">
          {/* Rail + travelling data packet. */}
          <span aria-hidden className="absolute bottom-8 left-[2.15rem] top-8 w-[2px] rounded bg-linear-to-b from-navy/40 via-electric/50 to-electric/20" />
          {packet !== null && tops[packet] !== undefined ? (
            <span
              aria-hidden
              className="absolute left-[2.15rem] z-10 h-4 w-4 -translate-x-[calc(50%-1px)] -translate-y-1/2 rounded-full bg-electric shadow-[0_0_0_6px_rgb(0_133_244/0.18),0_0_22px_#31c8ff] transition-[top] duration-500 ease-[var(--ease-altitude)]"
              style={{ top: tops[packet] }}
            />
          ) : null}
          {c.steps.map((s, i) => {
            const st = status[i]!;
            const on = enabled[i]!;
            return (
              <li
                key={s.t}
                ref={(el) => {
                  nodes.current[i] = el;
                }}
                className={cx(
                  'relative flex items-center gap-3 rounded-[1.3rem] p-3 pl-3.5 transition-[background-color,box-shadow,opacity] duration-500',
                  on ? 'glass glass-rim' : 'border border-dashed border-ink/20 bg-white/30',
                  st === 'running' && 'shadow-[0_0_0_2px_var(--color-action),var(--shadow-glass)]',
                  !on && 'opacity-80',
                )}
              >
                <span className={cx('relative z-[1] grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors duration-500', i === 0 ? 'bg-navy text-white' : st === 'done' ? 'bg-action text-white' : on ? 'bg-white text-electric-ink shadow-sm' : 'bg-white/60 text-ink-faint')} aria-hidden>
                  <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round"><path d={ICONS[i]} /></svg>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-ink-faint">{i === 0 ? c.trigger : `${i}`}</p>
                  <h3 className={cx('text-sm font-semibold sm:text-base', on ? 'text-ink' : 'text-ink-soft line-through decoration-ink/30')}>{s.t}</h3>
                  <p className="hidden text-sm text-ink-soft sm:block">{s.d}</p>
                </div>
                <span className={cx('hidden shrink-0 rounded-full px-2 py-0.5 text-xs font-medium sm:inline', st === 'done' ? 'bg-[#0f7a55]/12 text-success' : st === 'running' ? 'bg-sky-100 text-electric-ink' : st === 'skipped' ? 'bg-ink/5 text-ink-faint' : 'text-ink-faint')}>
                  {c.status[st]}
                </span>
                {i > 0 ? (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={c.toggle(s.t)}
                    disabled={running}
                    onClick={() => setEnabled((e) => e.map((x, k) => (k === i ? !x : x)))}
                    className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 disabled:opacity-50', on ? 'bg-action' : 'bg-ink/20')}
                  >
                    <span className={cx('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] duration-300', on ? 'left-6' : 'left-1')} />
                  </button>
                ) : null}
              </li>
            );
          })}
        </ol>

        <section className="glass glass-rim flex min-h-[16rem] flex-col overflow-hidden rounded-[1.4rem]" aria-labelledby="auto-log">
          <div className="flex items-center justify-between border-b border-white/70 px-4 py-3">
            <h3 id="auto-log" className="text-sm font-semibold text-ink">{c.log}</h3>
            <span className="tabular text-xs text-ink-faint">run #{String(runs + 24).padStart(3, '0')}</span>
          </div>
          <div className="border-b border-white/70 bg-navy/[0.03] px-4 py-3">
            <p className="text-xs text-ink-faint">{c.payload}</p>
            <pre className="mt-1 overflow-x-auto font-mono text-[11px] leading-relaxed text-ink-soft">{c.json}</pre>
          </div>
          <ol role="log" aria-live="polite" className="flex-1 space-y-1.5 overflow-y-auto p-4 font-mono text-[12px] leading-relaxed" data-lenis-prevent>
            {log.length === 0 ? <li className="font-sans text-sm text-ink-soft">{c.empty}</li> : null}
            {log.map((l, i) => (
              <li key={i} className={cx('aero-pop flex gap-3', l.tone === 'end' && 'mt-2 rounded-lg bg-[#0f7a55]/10 px-2 py-1.5 font-sans text-sm font-medium text-success')}>
                {l.time ? <span className="tabular w-14 shrink-0 text-ink-faint">{l.time}</span> : null}
                <span className={cx(l.tone === 'skip' ? 'text-ink-faint' : l.tone === 'ok' ? 'text-ink' : '')}>
                  {l.tone === 'ok' ? <span className="text-success" aria-hidden>✓ </span> : null}
                  {l.text}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
