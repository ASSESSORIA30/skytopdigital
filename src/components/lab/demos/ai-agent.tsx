'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { SkySymbol } from '@/components/brand/symbol';
import { FakeTag, btn, cx, useCopy, useReduced, useTimers } from '../ui';

type Intent = 'greet' | 'hours' | 'price' | 'book' | 'location' | 'human' | 'unknown' | 'day' | 'time';
type Msg = { from: 'user' | 'bot' | 'human' | 'system'; text: string };

const ca = {
  brand: 'Clínica Demo',
  role: 'Fisioteràpia · assistent virtual',
  fake: 'Dades fictícies',
  online: 'En línia',
  placeholder: 'Escriu una pregunta…',
  send: 'Envia',
  inputLabel: 'Missatge per a l’assistent',
  typing: 'L’assistent està escrivint',
  restart: 'Torna a començar',
  brain: 'Què entén l’agent',
  intent: 'Intenció detectada',
  confidence: 'Confiança',
  lead: 'Fitxa del contacte',
  fields: { service: 'Servei', day: 'Dia', time: 'Hora', status: 'Estat' },
  empty: '—',
  statuses: { browsing: 'Informant-se', qualified: 'Qualificat', booked: 'Cita reservada', handoff: 'Traspassat a l’equip' },
  intents: { greet: 'Salutació', hours: 'Horaris', price: 'Preus', book: 'Reservar cita', location: 'Ubicació', human: 'Parlar amb una persona', unknown: 'No reconeguda', day: 'Tria de dia', time: 'Tria d’hora' } as Record<Intent, string>,
  note: 'Respostes guionades al teu navegador: aquesta demo no fa servir cap API.',
  welcome: 'Hola! Sóc l’assistent de Clínica Demo. Et puc ajudar amb horaris, preus o per reservar una sessió.',
  chips: ['Quins horaris teniu?', 'Quant costa una sessió?', 'Vull reservar cita', 'On sou?', 'Vull parlar amb una persona'],
  days: ['Dijous', 'Divendres', 'Dilluns'],
  times: ['10:30', '13:00', '17:30'],
  r: {
    greet: 'Hola de nou! Què necessites?',
    hours: 'Obrim de dilluns a divendres de 9:00 a 20:00 i dissabtes de 9:00 a 13:00.',
    price: 'Una sessió de fisioteràpia costa 45 € i el bo de 5 sessions, 200 € (preus fictícis de la demo). Vols reservar?',
    book: 'Perfecte. Quin dia et va millor?',
    day: (d: string) => `${d} tinc aquests forats lliures:`,
    time: (d: string, t: string) => `Fet! Sessió reservada ${d.toLowerCase()} a les ${t}. T’enviaré un recordatori el dia abans.`,
    location: 'Som al carrer Exemple, 12 (adreça fictícia). Hi ha aparcament públic a dos minuts.',
    human: 'Cap problema. Et passo amb una persona de l’equip i li deixo el resum de la conversa.',
    handoffSystem: 'Conversa traspassada a l’equip amb un resum',
    humanJoin: 'Hola, sóc la Marta, de recepció (personatge fictici). Ja he llegit la conversa: en què et puc ajudar?',
    humanAfter: 'Gràcies! Ho miro ara mateix.',
    unknown: 'No n’estic segur. Et puc ajudar amb horaris, preus, reserves o passar-te amb l’equip.',
  },
  service: 'Fisioteràpia',
  team: 'Marta · equip',
};
const es: typeof ca = {
  brand: 'Clínica Demo',
  role: 'Fisioterapia · asistente virtual',
  fake: 'Datos ficticios',
  online: 'En línea',
  placeholder: 'Escribe una pregunta…',
  send: 'Enviar',
  inputLabel: 'Mensaje para el asistente',
  typing: 'El asistente está escribiendo',
  restart: 'Volver a empezar',
  brain: 'Qué entiende el agente',
  intent: 'Intención detectada',
  confidence: 'Confianza',
  lead: 'Ficha del contacto',
  fields: { service: 'Servicio', day: 'Día', time: 'Hora', status: 'Estado' },
  empty: '—',
  statuses: { browsing: 'Informándose', qualified: 'Cualificado', booked: 'Cita reservada', handoff: 'Traspasado al equipo' },
  intents: { greet: 'Saludo', hours: 'Horarios', price: 'Precios', book: 'Reservar cita', location: 'Ubicación', human: 'Hablar con una persona', unknown: 'No reconocida', day: 'Elección de día', time: 'Elección de hora' },
  note: 'Respuestas guionizadas en tu navegador: esta demo no usa ninguna API.',
  welcome: '¡Hola! Soy el asistente de Clínica Demo. Te puedo ayudar con horarios, precios o para reservar una sesión.',
  chips: ['¿Qué horarios tenéis?', '¿Cuánto cuesta una sesión?', 'Quiero reservar cita', '¿Dónde estáis?', 'Quiero hablar con una persona'],
  days: ['Jueves', 'Viernes', 'Lunes'],
  times: ['10:30', '13:00', '17:30'],
  r: {
    greet: '¡Hola de nuevo! ¿Qué necesitas?',
    hours: 'Abrimos de lunes a viernes de 9:00 a 20:00 y sábados de 9:00 a 13:00.',
    price: 'Una sesión de fisioterapia cuesta 45 € y el bono de 5 sesiones, 200 € (precios ficticios de la demo). ¿Quieres reservar?',
    book: 'Perfecto. ¿Qué día te va mejor?',
    day: (d) => `El ${d.toLowerCase()} tengo estos huecos libres:`,
    time: (d, t) => `¡Hecho! Sesión reservada el ${d.toLowerCase()} a las ${t}. Te enviaré un recordatorio el día antes.`,
    location: 'Estamos en la calle Ejemplo, 12 (dirección ficticia). Hay aparcamiento público a dos minutos.',
    human: 'Ningún problema. Te paso con una persona del equipo y le dejo el resumen de la conversación.',
    handoffSystem: 'Conversación traspasada al equipo con un resumen',
    humanJoin: 'Hola, soy Marta, de recepción (personaje ficticio). Ya he leído la conversación: ¿en qué te puedo ayudar?',
    humanAfter: '¡Gracias! Lo miro ahora mismo.',
    unknown: 'No estoy seguro. Te puedo ayudar con horarios, precios, reservas o pasarte con el equipo.',
  },
  service: 'Fisioterapia',
  team: 'Marta · equipo',
};

const fold = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const RULES: [Intent, RegExp][] = [
  ['human', /persona|huma|humano|parlar amb|hablar con|equip|recepcio|agent/],
  ['book', /cita|reserv|sessio|sesion|visita|demanar hora|pedir hora/],
  ['price', /preu|precio|quant|cuanto|costa|cuesta|tarifa|bo |bono/],
  ['hours', /horari|horario|obri|abri|obert|abierto|tanca|cierra/],
  ['location', /on sou|donde|adreca|direccion|ubicacio|aparca|carrer|calle/],
  ['greet', /^(hola|bon dia|bona tarda|buenas|buenos dias|hey)\b/],
];

export default function AiAgentDemo() {
  const c = useCopy({ ca, es });
  const reduced = useReduced();
  const { later, clear } = useTimers();
  const id = useId();
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'bot', text: c.welcome }]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [chips, setChips] = useState<string[]>(c.chips);
  const [flow, setFlow] = useState<'idle' | 'day' | 'time' | 'handoff'>('idle');
  const [intent, setIntent] = useState<{ name: Intent; conf: number } | null>(null);
  const [lead, setLead] = useState<{ service?: string; day?: string; time?: string; status: keyof typeof ca.statuses }>({ status: 'browsing' });
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [msgs, typing, reduced]);

  const reply = (out: Msg[], nextChips: string[], delay = 750) => {
    setTyping(true);
    setChips([]);
    let t = reduced ? 150 : delay;
    out.forEach((m, i) => {
      later(() => {
        setMsgs((all) => [...all, m]);
        if (i === out.length - 1) {
          setTyping(false);
          setChips(nextChips);
        }
      }, t);
      t += reduced ? 150 : 900;
    });
  };

  const send = (raw: string) => {
    const value = raw.trim();
    if (!value || typing) return;
    setMsgs((all) => [...all, { from: 'user', text: value }]);
    setText('');
    const q = fold(value);

    if (flow === 'handoff') {
      reply([{ from: 'human', text: c.r.humanAfter }], []);
      return;
    }
    if (flow === 'day') {
      const d = c.days.find((x) => q.includes(fold(x)));
      if (d) {
        setIntent({ name: 'day', conf: 0.97 });
        setLead((l) => ({ ...l, day: d, status: 'qualified' }));
        setFlow('time');
        reply([{ from: 'bot', text: c.r.day(d) }], c.times);
        return;
      }
    }
    if (flow === 'time') {
      const t = c.times.find((x) => q.includes(x));
      if (t) {
        setIntent({ name: 'time', conf: 0.98 });
        setLead((l) => ({ ...l, time: t, status: 'booked' }));
        setFlow('idle');
        reply([{ from: 'bot', text: c.r.time(lead.day ?? c.days[0]!, t) }], [c.chips[3]!, c.chips[4]!]);
        return;
      }
    }

    const hit = RULES.find(([, re]) => re.test(q));
    const name: Intent = hit ? hit[0] : 'unknown';
    setIntent({ name, conf: hit ? 0.86 + (q.length % 10) / 100 : 0.31 });
    switch (name) {
      case 'book':
        setFlow('day');
        setLead((l) => ({ ...l, service: c.service, status: 'qualified' }));
        reply([{ from: 'bot', text: c.r.book }], c.days);
        break;
      case 'human':
        setFlow('handoff');
        setLead((l) => ({ ...l, status: 'handoff' }));
        reply([{ from: 'bot', text: c.r.human }, { from: 'system', text: c.r.handoffSystem }, { from: 'human', text: c.r.humanJoin }], []);
        break;
      case 'price':
        setLead((l) => ({ ...l, service: c.service }));
        reply([{ from: 'bot', text: c.r.price }], [c.chips[2]!, c.chips[0]!]);
        break;
      case 'hours':
        reply([{ from: 'bot', text: c.r.hours }], [c.chips[2]!, c.chips[3]!]);
        break;
      case 'location':
        reply([{ from: 'bot', text: c.r.location }], [c.chips[2]!, c.chips[4]!]);
        break;
      case 'greet':
        reply([{ from: 'bot', text: c.r.greet }], c.chips);
        break;
      default:
        reply([{ from: 'bot', text: c.r.unknown }], c.chips);
    }
  };

  const restart = () => {
    clear();
    setMsgs([{ from: 'bot', text: c.welcome }]);
    setTyping(false);
    setChips(c.chips);
    setFlow('idle');
    setIntent(null);
    setLead({ status: 'browsing' });
  };

  return (
    <div className="grid min-h-full grid-cols-1 gap-4 bg-[radial-gradient(80%_70%_at_100%_0%,#93d1ff_0%,transparent_60%),radial-gradient(60%_60%_at_0%_100%,#dcefff_0%,transparent_70%)] p-3 sm:p-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section className="glass glass-rim flex min-h-[34rem] flex-col overflow-hidden rounded-[1.6rem]" aria-label={`${c.brand} · ${c.role}`}>
        <header className="flex items-center gap-3 border-b border-white/70 px-4 py-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-sm"><SkySymbol className="h-6 w-6" /></span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{c.brand}</p>
            <p className="flex items-center gap-1.5 truncate text-xs text-ink-faint"><span className="h-2 w-2 rounded-full bg-[#28c840]" aria-hidden />{c.online} · {c.role}</p>
          </div>
          <FakeTag className="ml-auto hidden sm:inline-flex">{c.fake}</FakeTag>
          <button type="button" onClick={restart} className="ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/70 text-ink-soft hover:bg-white hover:text-ink sm:ml-0" aria-label={c.restart} title={c.restart}>
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M4 10a6 6 0 106-6H7m0 0l2.5-2.5M7 4l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </header>
        <div ref={list} role="log" aria-live="polite" aria-relevant="additions" className="flex-1 overflow-y-auto p-4" data-lenis-prevent>
        <ol className="space-y-2.5">
          {msgs.map((m, i) => (
            <li
              key={i}
              className={cx(
                'aero-pop max-w-[84%] text-[0.95rem] leading-snug',
                m.from === 'user' && 'ml-auto rounded-2xl rounded-br-md bg-action px-3.5 py-2.5 text-white',
                m.from === 'bot' && 'rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-ink shadow-sm',
                m.from === 'human' && 'rounded-2xl rounded-bl-md bg-navy px-3.5 py-2.5 text-white',
                m.from === 'system' && 'mx-auto max-w-full rounded-full bg-sky-100 px-3 py-1 text-center text-xs font-medium text-electric-ink',
              )}
            >
              {m.from === 'human' ? <span className="mb-0.5 block text-[11px] font-semibold text-sky-200">{c.team}</span> : null}
              {m.text}
            </li>
          ))}
          {typing ? (
            <li className="flex w-16 items-center gap-1 rounded-2xl rounded-bl-md bg-white px-3.5 py-3 shadow-sm">
              <span className="sr-only">{c.typing}</span>
              {[0, 1, 2].map((d) => <span key={d} aria-hidden className="aero-dot h-1.5 w-1.5 rounded-full bg-ink-faint" style={{ animationDelay: `${d * 0.15}s` }} />)}
            </li>
          ) : null}
        </ol>
        </div>
        {chips.length ? (
          <div className="flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:thin]">
            {chips.map((ch) => (
              <button key={ch} type="button" onClick={() => send(ch)} className={cx(btn.chip, 'shrink-0')}>{ch}</button>
            ))}
          </div>
        ) : null}
        <form
          className="flex items-center gap-2 border-t border-white/70 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <label htmlFor={`${id}-in`} className="sr-only">{c.inputLabel}</label>
          <input
            id={`${id}-in`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={c.placeholder}
            autoComplete="off"
            maxLength={200}
            className="min-h-11 flex-1 rounded-full bg-white/85 px-4 text-[0.95rem] text-ink shadow-[inset_0_0_0_1px_rgb(10_26_58/0.1)] outline-none placeholder:text-ink-faint focus-visible:shadow-[inset_0_0_0_2px_var(--color-action)]"
          />
          <button type="submit" disabled={!text.trim() || typing} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-action text-white transition-colors hover:bg-action-hover disabled:opacity-40" aria-label={c.send}>
            <svg viewBox="0 0 20 20" className="h-4.5 w-4.5" aria-hidden><path d="M3.5 10h12M11 5.5l4.5 4.5-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </form>
      </section>

      <aside className="flex flex-col gap-3" aria-label={c.brain}>
        <section className="glass glass-rim rounded-[1.4rem] p-4">
          <h3 className="text-sm font-semibold text-ink">{c.brain}</h3>
          <div className="mt-3 rounded-xl bg-white/70 p-3">
            <p className="text-xs text-ink-faint">{c.intent}</p>
            <p className="mt-0.5 text-lg font-semibold tracking-tight text-ink">{intent ? c.intents[intent.name] : c.empty}</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs text-ink-faint">{c.confidence}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-sky-100">
                <span className={cx('block h-full rounded-full transition-[width] duration-700 ease-[var(--ease-altitude)]', intent && intent.conf < 0.5 ? 'bg-warning' : 'bg-action')} style={{ width: `${(intent?.conf ?? 0) * 100}%` }} />
              </span>
              <span className="tabular w-10 text-right text-xs font-medium text-ink">{intent ? `${Math.round(intent.conf * 100)} %` : ''}</span>
            </div>
          </div>
        </section>
        <section className="glass glass-rim rounded-[1.4rem] p-4">
          <h3 className="text-sm font-semibold text-ink">{c.lead}</h3>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {(['service', 'day', 'time'] as const).map((k) => (
              <div key={k} className={cx('rounded-xl p-3 transition-colors duration-500', lead[k] ? 'bg-white' : 'bg-white/50')}>
                <dt className="text-xs text-ink-faint">{c.fields[k]}</dt>
                <dd className="font-medium text-ink">{lead[k] ?? c.empty}</dd>
              </div>
            ))}
            <div className={cx('rounded-xl p-3 transition-colors duration-500', lead.status === 'handoff' ? 'bg-navy text-white' : lead.status === 'booked' ? 'bg-[#0f7a55] text-white' : 'bg-white/50')}>
              <dt className={cx('text-xs', lead.status === 'handoff' || lead.status === 'booked' ? 'text-white/80' : 'text-ink-faint')}>{c.fields.status}</dt>
              <dd className="font-medium">{c.statuses[lead.status]}</dd>
            </div>
          </dl>
        </section>
        <p className="px-1 text-xs leading-relaxed text-ink-faint">{c.note}</p>
      </aside>
    </div>
  );
}
