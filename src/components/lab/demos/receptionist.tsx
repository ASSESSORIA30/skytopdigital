'use client';

import { useEffect, useRef, useState } from 'react';
import { FakeTag, Segmented, btn, cx, useCopy, useReduced, useTimers } from '../ui';
import s from '../lab.module.css';

type Scenario = 'book' | 'reschedule' | 'hours';
type Line = { who: 'caller' | 'ai'; text: string; step: number; intent?: true; slot?: true };

const ca = {
  business: 'Clínica Dental Exemple',
  title: 'Recepcionista virtual',
  fake: 'Dades fictícies',
  scenario: 'Escenari de la trucada',
  scenarios: { book: 'Demanar cita', reschedule: 'Canviar cita', hours: 'Consulta' } as Record<Scenario, string>,
  start: 'Inicia la trucada',
  hang: 'Penja',
  again: 'Torna a trucar',
  incoming: 'Trucada entrant',
  idle: 'Cap trucada activa',
  ended: 'Trucada finalitzada',
  caller: 'Client',
  ai: 'Recepcionista IA',
  transcript: 'Transcripció en directe',
  waiting: 'Inicia la trucada per veure la transcripció.',
  timeline: 'Cronologia',
  steps: ['Trucada atesa', 'Intenció detectada', 'Agenda consultada', 'Proposta feta', 'Confirmació enviada'],
  intent: 'Intenció',
  intents: { book: 'Nova cita · revisió', reschedule: 'Canvi de cita', hours: 'Informació d’horaris' } as Record<Scenario, string>,
  appointment: { book: 'Dijous 14, 10:30 · Revisió', reschedule: 'Divendres 15, 17:00 · Higiene', hours: 'Dissabte, 9:00–13:00' } as Record<Scenario, string>,
  proposal: 'Proposta',
  sms: 'SMS de confirmació enviat (simulat)',
  note: 'Simulació al teu navegador, sense àudio ni trucades reals.',
  scripts: {
    book: [
      { who: 'ai', text: 'Clínica Dental Exemple, bon dia. Sóc l’assistent virtual, en què et puc ajudar?', step: 0 },
      { who: 'caller', text: 'Hola, voldria demanar hora per a una revisió.', step: 1, intent: true },
      { who: 'ai', text: 'És clar. Miro l’agenda… Aquesta setmana tinc dijous a les 10:30 o divendres a les 16:00.', step: 2 },
      { who: 'caller', text: 'Dijous a les 10:30 em va bé.', step: 3, slot: true },
      { who: 'ai', text: 'Perfecte, queda reservat dijous a les 10:30. T’envio un SMS amb la confirmació.', step: 4 },
    ],
    reschedule: [
      { who: 'ai', text: 'Clínica Dental Exemple, bona tarda. En què et puc ajudar?', step: 0 },
      { who: 'caller', text: 'Tinc hora dimarts però no hi podré anar. La puc canviar?', step: 1, intent: true },
      { who: 'ai', text: 'Cap problema. Tinc lliure divendres a les 17:00 o dilluns a les 9:30.', step: 2 },
      { who: 'caller', text: 'Divendres a les cinc, si us plau.', step: 3, slot: true },
      { who: 'ai', text: 'Fet: he mogut la cita a divendres a les 17:00 i he alliberat la de dimarts.', step: 4 },
    ],
    hours: [
      { who: 'ai', text: 'Clínica Dental Exemple, bon dia. En què et puc ajudar?', step: 0 },
      { who: 'caller', text: 'Obriu dissabte al matí?', step: 1, intent: true },
      { who: 'ai', text: 'Sí, dissabte obrim de 9:00 a 13:00. Vols que et reservi hora?', step: 2 },
      { who: 'caller', text: 'Ara no, gràcies. Ja trucaré.', step: 3, slot: true },
      { who: 'ai', text: 'D’acord! T’envio els horaris per SMS. Que vagi bé.', step: 4 },
    ],
  } as Record<Scenario, Line[]>,
};
const es: typeof ca = {
  business: 'Clínica Dental Ejemplo',
  title: 'Recepcionista virtual',
  fake: 'Datos ficticios',
  scenario: 'Escenario de la llamada',
  scenarios: { book: 'Pedir cita', reschedule: 'Cambiar cita', hours: 'Consulta' },
  start: 'Inicia la llamada',
  hang: 'Cuelga',
  again: 'Vuelve a llamar',
  incoming: 'Llamada entrante',
  idle: 'Ninguna llamada activa',
  ended: 'Llamada finalizada',
  caller: 'Cliente',
  ai: 'Recepcionista IA',
  transcript: 'Transcripción en directo',
  waiting: 'Inicia la llamada para ver la transcripción.',
  timeline: 'Cronología',
  steps: ['Llamada atendida', 'Intención detectada', 'Agenda consultada', 'Propuesta hecha', 'Confirmación enviada'],
  intent: 'Intención',
  intents: { book: 'Nueva cita · revisión', reschedule: 'Cambio de cita', hours: 'Información de horarios' },
  appointment: { book: 'Jueves 14, 10:30 · Revisión', reschedule: 'Viernes 15, 17:00 · Higiene', hours: 'Sábado, 9:00–13:00' },
  proposal: 'Propuesta',
  sms: 'SMS de confirmación enviado (simulado)',
  note: 'Simulación en tu navegador, sin audio ni llamadas reales.',
  scripts: {
    book: [
      { who: 'ai', text: 'Clínica Dental Ejemplo, buenos días. Soy el asistente virtual, ¿en qué te puedo ayudar?', step: 0 },
      { who: 'caller', text: 'Hola, querría pedir hora para una revisión.', step: 1, intent: true },
      { who: 'ai', text: 'Claro. Miro la agenda… Esta semana tengo el jueves a las 10:30 o el viernes a las 16:00.', step: 2 },
      { who: 'caller', text: 'El jueves a las 10:30 me va bien.', step: 3, slot: true },
      { who: 'ai', text: 'Perfecto, queda reservado el jueves a las 10:30. Te envío un SMS con la confirmación.', step: 4 },
    ],
    reschedule: [
      { who: 'ai', text: 'Clínica Dental Ejemplo, buenas tardes. ¿En qué te puedo ayudar?', step: 0 },
      { who: 'caller', text: 'Tengo hora el martes pero no podré ir. ¿La puedo cambiar?', step: 1, intent: true },
      { who: 'ai', text: 'Ningún problema. Tengo libre el viernes a las 17:00 o el lunes a las 9:30.', step: 2 },
      { who: 'caller', text: 'El viernes a las cinco, por favor.', step: 3, slot: true },
      { who: 'ai', text: 'Hecho: he movido la cita al viernes a las 17:00 y he liberado la del martes.', step: 4 },
    ],
    hours: [
      { who: 'ai', text: 'Clínica Dental Ejemplo, buenos días. ¿En qué te puedo ayudar?', step: 0 },
      { who: 'caller', text: '¿Abrís el sábado por la mañana?', step: 1, intent: true },
      { who: 'ai', text: 'Sí, el sábado abrimos de 9:00 a 13:00. ¿Quieres que te reserve hora?', step: 2 },
      { who: 'caller', text: 'Ahora no, gracias. Ya llamaré.', step: 3, slot: true },
      { who: 'ai', text: '¡De acuerdo! Te envío los horarios por SMS. Que vaya bien.', step: 4 },
    ],
  },
};

export default function ReceptionistDemo() {
  const c = useCopy({ ca, es });
  const reduced = useReduced();
  const { later, clear } = useTimers();
  const [scenario, setScenario] = useState<Scenario>('book');
  const [state, setState] = useState<'idle' | 'live' | 'ended'>('idle');
  const [shown, setShown] = useState(0);
  const [speaking, setSpeaking] = useState<'caller' | 'ai' | null>(null);
  const [secs, setSecs] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const script = c.scripts[scenario];

  useEffect(() => {
    if (state !== 'live') return;
    const id = window.setInterval(() => setSecs((x) => x + 1), 1000);
    return () => window.clearInterval(id);
  }, [state]);

  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [shown, reduced]);

  const start = () => {
    clear();
    setShown(0);
    setSecs(0);
    setState('live');
    const gap = reduced ? 700 : 2300;
    script.forEach((l, i) => {
      later(() => setSpeaking(l.who), 600 + i * gap);
      later(() => setShown(i + 1), 600 + i * gap + (reduced ? 200 : 1100));
    });
    later(() => {
      setSpeaking(null);
      setState('ended');
    }, 600 + script.length * gap);
  };
  const hang = () => {
    clear();
    setSpeaking(null);
    setState('ended');
  };

  const lines = script.slice(0, shown);
  const step = lines.length ? lines[lines.length - 1]!.step : -1;
  const hasIntent = lines.some((l) => l.intent);
  const hasSlot = lines.some((l) => l.slot);
  const mmss = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  return (
    <div className="grid min-h-full grid-cols-1 gap-4 bg-[radial-gradient(70%_60%_at_100%_0%,#bfe3ff_0%,transparent_60%)] p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <div className="flex flex-col gap-4">
        <section className="relative overflow-hidden rounded-[1.6rem] bg-[radial-gradient(120%_100%_at_70%_0%,#0a4fa3_0%,#022a6e_45%,#001852_100%)] p-5 text-white shadow-[var(--shadow-float)]" aria-label={c.title}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-sky-200">{c.business}</p>
              <h2 className="mt-1 text-2xl font-light tracking-[-0.02em]">{c.title}</h2>
            </div>
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium">{c.fake}</span>
          </div>
          <div className="mt-6 flex items-center gap-4">
            <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white/15">
              {state === 'live' ? <span className={cx(s.ring, 'absolute inset-0 rounded-full border border-brand-cyan')} aria-hidden /> : null}
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z" /></svg>
            </span>
            <div className="min-w-0">
              <p className="font-semibold">{state === 'live' ? c.incoming : state === 'ended' ? c.ended : c.idle}</p>
              <p className="tabular text-sm text-sky-200" aria-hidden>{state === 'idle' ? '--:--' : mmss}</p>
            </div>
            <div className={cx(s.stage, 'ml-auto flex h-12 items-center gap-[3px]')} data-run={speaking ? 'true' : 'false'} aria-hidden>
              {Array.from({ length: 16 }).map((_, i) => (
                <span key={i} className={cx(s.wave, 'w-[3px] rounded-full transition-colors', speaking === 'caller' ? 'bg-white' : 'bg-brand-cyan', !speaking && 'opacity-40')} style={{ height: `${25 + ((i * 41) % 75)}%`, animationDelay: `${(i * 97) % 600}ms` }} />
              ))}
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {state === 'live' ? (
              <button type="button" onClick={hang} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#e5484d] px-5 text-sm font-medium text-white hover:bg-[#c0262d]">{c.hang}</button>
            ) : (
              <button type="button" onClick={start} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-navy hover:bg-sky-50">{state === 'ended' ? c.again : c.start}</button>
            )}
          </div>
        </section>

        <Segmented legend={c.scenario} name="rec-scenario" value={scenario} onChange={(v) => { clear(); setScenario(v); setState('idle'); setShown(0); setSpeaking(null); setSecs(0); }} options={(['book', 'reschedule', 'hours'] as Scenario[]).map((x) => ({ value: x, label: c.scenarios[x] }))} />

        <section className="glass glass-rim rounded-[1.4rem] p-4" aria-labelledby="rec-tl">
          <h3 id="rec-tl" className="text-sm font-semibold text-ink">{c.timeline}</h3>
          <ol className="mt-3 space-y-2.5">
            {c.steps.map((label, i) => {
              const done = i <= step;
              return (
                <li key={label} className="flex items-center gap-3 text-sm">
                  <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold transition-colors duration-500', done ? 'bg-action text-white' : 'bg-white/70 text-ink-faint ring-1 ring-ink/10')} aria-hidden>
                    {done ? '✓' : i + 1}
                  </span>
                  <span className={cx('transition-colors duration-500', done ? 'font-medium text-ink' : 'text-ink-soft')}>{label}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <div className="flex min-h-[26rem] flex-col gap-4">
        <section className="glass glass-rim flex min-h-[18rem] flex-1 flex-col overflow-hidden rounded-[1.6rem]" aria-labelledby="rec-tr">
          <div className="flex items-center justify-between border-b border-white/70 px-4 py-3">
            <h3 id="rec-tr" className="text-sm font-semibold text-ink">{c.transcript}</h3>
            <FakeTag>{c.fake}</FakeTag>
          </div>
          <ol ref={list} role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-4" data-lenis-prevent>
            {lines.length === 0 ? <li className="text-sm text-ink-soft">{c.waiting}</li> : null}
            {lines.map((l, i) => (
              <li key={`${scenario}-${i}`} className={cx('aero-pop flex gap-3', l.who === 'caller' && 'flex-row-reverse text-right')}>
                <span className={cx('mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-bold', l.who === 'ai' ? 'bg-navy text-white' : 'bg-white text-ink shadow-sm')} aria-hidden>{l.who === 'ai' ? 'IA' : 'C'}</span>
                <div className="max-w-[85%]">
                  <p className="text-xs text-ink-faint">{l.who === 'ai' ? c.ai : c.caller}</p>
                  <p className={cx('mt-0.5 rounded-2xl px-3.5 py-2 text-[0.95rem] leading-snug', l.who === 'ai' ? 'rounded-tl-md bg-white text-ink shadow-sm' : 'rounded-tr-md bg-sky-100 text-ink')}>{l.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={cx('rounded-[1.3rem] p-4 transition-[background-color,opacity] duration-500', hasIntent ? 'glass glass-rim' : 'border border-dashed border-ink/20 opacity-70')}>
            <p className="text-xs text-ink-faint">{c.intent}</p>
            <p className="mt-1 font-semibold text-ink">{hasIntent ? c.intents[scenario] : '—'}</p>
          </div>
          <div className={cx('rounded-[1.3rem] p-4 transition-[background-color,opacity] duration-500', hasSlot ? 'bg-action text-white shadow-[0_14px_30px_-14px_rgb(0_112_224/0.8)]' : 'border border-dashed border-ink/20 opacity-70')}>
            <p className={cx('text-xs', hasSlot ? 'text-white/85' : 'text-ink-faint')}>{c.proposal}</p>
            <p className={cx('mt-1 font-semibold', !hasSlot && 'text-ink')}>{hasSlot ? c.appointment[scenario] : '—'}</p>
            {step >= 4 ? <p className="aero-pop mt-1 text-xs text-white/90">{c.sms}</p> : null}
          </div>
        </div>
        <p className="px-1 text-xs text-ink-faint">{c.note}</p>
      </div>
    </div>
  );
}
