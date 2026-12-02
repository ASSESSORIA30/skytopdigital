'use client';

import { useEffect, useRef, useState } from 'react';
import { Phone } from '@/components/aero/mockups';
import { FakeTag, cx, money, useCopy, useLabLocale, useReduced, useTimers } from '../ui';

type Node = 'start' | 'order' | 'occasion' | 'chosen' | 'confirm' | 'hours' | 'human';
type Bubble =
  | { kind: 'text'; me: boolean; text: string; from?: 'human' }
  | { kind: 'catalog' }
  | { kind: 'summary' }
  | { kind: 'system'; text: string };

const ca = {
  shop: 'Floristeria Exemple',
  business: 'Compte d’empresa',
  fake: 'Dades fictícies',
  replies: 'Respostes suggerides',
  inputHint: 'Tria una resposta suggerida',
  side: 'Què queda registrat',
  tags: 'Etiquetes',
  status: 'Estat',
  statuses: { open: 'Conversa oberta', order: 'Comanda en curs', done: 'Comanda confirmada', human: 'Atesa per una persona' },
  noTags: 'Encara cap',
  note: 'Conversa guionada al teu navegador. No s’envia cap missatge real.',
  typing: 'escrivint…',
  bouquets: [['Ram Brisa', 35], ['Ram Cel', 49], ['Ram Glacera', 65]] as [string, number][],
  delivery: 'Entrega a domicili',
  pickup: 'Recollida a la botiga',
  total: 'Total',
  msgs: {
    start: 'Hola! 🌷 Sóc l’assistent de Floristeria Exemple. En què et puc ajudar?',
    order: 'Genial! Per a quina ocasió és?',
    occasion: 'Tenim aquestes opcions per a avui:',
    chosen: (b: string) => `Bona tria, el ${b}! El podem entregar divendres entre 10:00 i 14:00 (+6 €). Ho confirmo?`,
    confirm: 'Aquí tens el resum. T’he enviat un enllaç de pagament de prova: en aquesta demo no es cobra res.',
    hours: 'Obrim de dilluns a dissabte de 9:30 a 20:00. Som al carrer Fictici, 8.',
    human: 'Et passo amb la botiga.',
    system: 'Conversa traspassada a l’equip',
    humanJoin: 'Hola! Sóc la Júlia, de la botiga (personatge fictici). Continuo jo amb la teva comanda.',
  },
  opts: {
    order: 'Encarregar un ram',
    hours: 'Horari i adreça',
    human: 'Parlar amb la botiga',
    occasions: ['Aniversari', 'Agrair', 'Naixement'],
    yes: 'Sí, confirma',
    pickup: 'Prefereixo recollir-lo',
    restart: 'Començar de nou',
  },
};
const es: typeof ca = {
  shop: 'Floristería Ejemplo',
  business: 'Cuenta de empresa',
  fake: 'Datos ficticios',
  replies: 'Respuestas sugeridas',
  inputHint: 'Elige una respuesta sugerida',
  side: 'Qué queda registrado',
  tags: 'Etiquetas',
  status: 'Estado',
  statuses: { open: 'Conversación abierta', order: 'Pedido en curso', done: 'Pedido confirmado', human: 'Atendida por una persona' },
  noTags: 'Todavía ninguna',
  note: 'Conversación guionizada en tu navegador. No se envía ningún mensaje real.',
  typing: 'escribiendo…',
  bouquets: [['Ramo Brisa', 35], ['Ramo Cielo', 49], ['Ramo Glaciar', 65]],
  delivery: 'Entrega a domicilio',
  pickup: 'Recogida en la tienda',
  total: 'Total',
  msgs: {
    start: '¡Hola! 🌷 Soy el asistente de Floristería Ejemplo. ¿En qué te puedo ayudar?',
    order: '¡Genial! ¿Para qué ocasión es?',
    occasion: 'Tenemos estas opciones para hoy:',
    chosen: (b) => `¡Buena elección, el ${b}! Lo podemos entregar el viernes entre 10:00 y 14:00 (+6 €). ¿Lo confirmo?`,
    confirm: 'Aquí tienes el resumen. Te he enviado un enlace de pago de prueba: en esta demo no se cobra nada.',
    hours: 'Abrimos de lunes a sábado de 9:30 a 20:00. Estamos en la calle Ficticia, 8.',
    human: 'Te paso con la tienda.',
    system: 'Conversación traspasada al equipo',
    humanJoin: '¡Hola! Soy Júlia, de la tienda (personaje ficticio). Sigo yo con tu pedido.',
  },
  opts: {
    order: 'Encargar un ramo',
    hours: 'Horario y dirección',
    human: 'Hablar con la tienda',
    occasions: ['Aniversario', 'Agradecer', 'Nacimiento'],
    yes: 'Sí, confirma',
    pickup: 'Prefiero recogerlo',
    restart: 'Empezar de nuevo',
  },
};

const time = (i: number) => `10:${String(14 + i).padStart(2, '0')}`;

export default function WhatsappDemo() {
  const c = useCopy({ ca, es });
  const locale = useLabLocale();
  const reduced = useReduced();
  const { later, clear } = useTimers();
  const [bubbles, setBubbles] = useState<Bubble[]>([{ kind: 'text', me: false, text: c.msgs.start }]);
  const [node, setNode] = useState<Node>('start');
  const [typing, setTyping] = useState(false);
  const [order, setOrder] = useState<{ occasion?: string; bouquet?: number; delivery?: boolean }>({});
  const [status, setStatus] = useState<keyof typeof ca.statuses>('open');
  const screen = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = screen.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [bubbles, typing, reduced]);

  const botSay = (items: Bubble[], next: Node) => {
    setTyping(true);
    let t = reduced ? 100 : 700;
    items.forEach((b, i) => {
      later(() => {
        setBubbles((all) => [...all, b]);
        if (i === items.length - 1) {
          setTyping(false);
          setNode(next);
        }
      }, t);
      t += reduced ? 100 : 850;
    });
  };

  const choose = (label: string, action: () => void) => {
    if (typing) return;
    setBubbles((all) => [...all, { kind: 'text', me: true, text: label }]);
    action();
  };

  const restart = () => {
    clear();
    setBubbles([{ kind: 'text', me: false, text: c.msgs.start }]);
    setNode('start');
    setTyping(false);
    setOrder({});
    setStatus('open');
  };

  const handoff = () => {
    setStatus('human');
    botSay([{ kind: 'text', me: false, text: c.msgs.human }, { kind: 'system', text: c.msgs.system }, { kind: 'text', me: false, from: 'human', text: c.msgs.humanJoin }], 'human');
  };

  const options: { label: string; run: () => void }[] = (() => {
    switch (node) {
      case 'start':
      case 'hours':
        return [
          { label: c.opts.order, run: () => { setStatus('order'); botSay([{ kind: 'text', me: false, text: c.msgs.order }], 'order'); } },
          ...(node === 'start' ? [{ label: c.opts.hours, run: () => botSay([{ kind: 'text', me: false, text: c.msgs.hours }], 'hours') }] : []),
          { label: c.opts.human, run: handoff },
        ];
      case 'order':
        return c.opts.occasions.map((o) => ({ label: o, run: () => { setOrder({ occasion: o }); botSay([{ kind: 'text', me: false, text: c.msgs.occasion }, { kind: 'catalog' }], 'occasion'); } }));
      case 'occasion':
        return c.bouquets.map(([n, p], i) => ({ label: `${n} · ${money(locale, p)}`, run: () => { setOrder((o) => ({ ...o, bouquet: i })); botSay([{ kind: 'text', me: false, text: c.msgs.chosen(n) }], 'chosen'); } }));
      case 'chosen':
        return [
          { label: c.opts.yes, run: () => { setOrder((o) => ({ ...o, delivery: true })); setStatus('done'); botSay([{ kind: 'summary' }, { kind: 'text', me: false, text: c.msgs.confirm }], 'confirm'); } },
          { label: c.opts.pickup, run: () => { setOrder((o) => ({ ...o, delivery: false })); setStatus('done'); botSay([{ kind: 'summary' }, { kind: 'text', me: false, text: c.msgs.confirm }], 'confirm'); } },
          { label: c.opts.human, run: handoff },
        ];
      default:
        return [{ label: c.opts.restart, run: restart }];
    }
  })();

  const b = order.bouquet !== undefined ? c.bouquets[order.bouquet]! : null;
  const total = b ? b[1] + (order.delivery ? 6 : 0) : 0;
  const tags = [order.occasion, b?.[0], order.delivery === undefined ? undefined : order.delivery ? c.delivery : c.pickup].filter(Boolean) as string[];

  return (
    <div className="grid min-h-full grid-cols-1 items-start gap-5 bg-[radial-gradient(70%_70%_at_50%_100%,#93d1ff_0%,transparent_70%),radial-gradient(60%_50%_at_0%_0%,#ffffff_0%,transparent_60%)] p-3 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center">
      <div className="flex justify-center lg:py-2">
        <Phone className="w-full max-w-[21rem]">
          <div className="flex h-[36rem] flex-col bg-[#efeae2]">
            <div className="flex items-center gap-2.5 bg-[#f0f2f5] px-4 pb-2.5 pt-9">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#25d366]/20 text-sm" aria-hidden>🌷</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{c.shop}</p>
                <p className="text-[11px] text-ink-faint">{typing ? c.typing : c.business}</p>
              </div>
            </div>
            <ol ref={screen} role="log" aria-live="polite" aria-label={c.shop} className="flex-1 space-y-1.5 overflow-y-auto bg-[radial-gradient(circle_at_1px_1px,rgb(10_26_58/0.06)_1px,transparent_0)] bg-[length:14px_14px] p-3" data-lenis-prevent>
              {bubbles.map((m, i) => {
                if (m.kind === 'system') return <li key={i} className="aero-pop mx-auto w-fit rounded-lg bg-[#fff5c4] px-2.5 py-1 text-center text-[11px] text-ink-soft shadow-sm">{m.text}</li>;
                if (m.kind === 'catalog')
                  return (
                    <li key={i} className="aero-pop max-w-[88%] rounded-lg rounded-tl-none bg-white p-1.5 shadow-sm">
                      <ul className="grid grid-cols-3 gap-1.5">
                        {c.bouquets.map(([n, p], k) => (
                          <li key={n} className="overflow-hidden rounded-md bg-sky-50">
                            <span className="block aspect-square" style={{ background: `radial-gradient(circle at 50% 40%, ${['#ffd1dc', '#bfe3ff', '#e6f4fb'][k]} 0 30%, ${['#7fc6ff', '#0085f4', '#93d1ff'][k]} 31% 45%, #dff3e4 46%)` }} aria-hidden />
                            <span className="block truncate px-1 pt-1 text-[10px] font-medium text-ink">{n}</span>
                            <span className="tabular block px-1 pb-1 text-[10px] text-ink-soft">{money(locale, p)}</span>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                if (m.kind === 'summary')
                  return (
                    <li key={i} className="aero-pop max-w-[88%] rounded-lg rounded-tl-none bg-white p-3 text-[13px] text-ink shadow-sm">
                      <p className="font-semibold">{c.shop}</p>
                      <p className="mt-1 flex justify-between gap-4"><span>{b?.[0]}</span><span className="tabular">{b ? money(locale, b[1]) : ''}</span></p>
                      <p className="flex justify-between gap-4 text-ink-soft"><span>{order.delivery ? c.delivery : c.pickup}</span><span className="tabular">{money(locale, order.delivery ? 6 : 0)}</span></p>
                      <p className="mt-1 flex justify-between gap-4 border-t border-ink/10 pt-1 font-semibold"><span>{c.total}</span><span className="tabular">{money(locale, total)}</span></p>
                    </li>
                  );
                return (
                  <li
                    key={i}
                    className={cx(
                      'aero-pop relative w-fit max-w-[84%] rounded-lg px-2.5 pb-4 pt-1.5 text-[13px] leading-snug text-ink shadow-sm',
                      m.me ? 'ml-auto rounded-tr-none bg-[#d9fdd3]' : 'rounded-tl-none bg-white',
                    )}
                  >
                    {m.from === 'human' ? <span className="block text-[11px] font-semibold text-[#0f7a55]">Júlia</span> : null}
                    {m.text}
                    <span className="tabular absolute bottom-0.5 right-2 text-[10px] text-ink-faint" aria-hidden>
                      {time(i)}{m.me ? <span className="ml-0.5 text-[#0a7ec2]">✓✓</span> : null}
                    </span>
                  </li>
                );
              })}
              {typing ? (
                <li className="flex w-14 items-center gap-1 rounded-lg rounded-tl-none bg-white px-3 py-2.5 shadow-sm" aria-hidden>
                  {[0, 1, 2].map((d) => <span key={d} className="aero-dot h-1.5 w-1.5 rounded-full bg-ink-faint" style={{ animationDelay: `${d * 0.15}s` }} />)}
                </li>
              ) : null}
            </ol>
            <div className="flex items-center gap-2 bg-[#f0f2f5] px-3 py-2.5" aria-hidden>
              <span className="flex-1 truncate rounded-full bg-white px-3 py-2 text-xs text-ink-faint">{c.inputHint}</span>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0f7a55] text-white">
                <svg viewBox="0 0 20 20" className="h-4 w-4"><path d="M3 10l14-6-6 14-2-6z" fill="currentColor" /></svg>
              </span>
            </div>
          </div>
        </Phone>
      </div>

      <div className="flex flex-col gap-4">
        <section className="glass glass-rim rounded-[1.6rem] p-4 sm:p-5" aria-labelledby="wa-replies">
          <div className="flex items-center justify-between gap-3">
            <h2 id="wa-replies" className="text-lg font-semibold tracking-tight text-ink">{c.replies}</h2>
            <FakeTag>{c.fake}</FakeTag>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {options.map((o) => (
              <button
                key={o.label}
                type="button"
                disabled={typing}
                onClick={() => choose(o.label, o.run)}
                className="flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-white/85 px-4 text-left text-[0.95rem] font-medium text-ink shadow-[inset_0_0_0_1px_rgb(10_26_58/0.08)] transition-[background-color,transform] hover:-translate-y-px hover:bg-white disabled:opacity-50"
              >
                {o.label}
                <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-electric-ink" aria-hidden><path d="M3 10l14-6-6 14-2-6z" fill="currentColor" /></svg>
              </button>
            ))}
          </div>
        </section>
        <section className="glass glass-rim rounded-[1.6rem] p-4 sm:p-5" aria-labelledby="wa-side">
          <h2 id="wa-side" className="text-sm font-semibold text-ink">{c.side}</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div>
              <dt className="text-xs text-ink-faint">{c.status}</dt>
              <dd className={cx('mt-1 inline-flex rounded-full px-2.5 py-1 font-medium', status === 'human' ? 'bg-navy text-white' : status === 'done' ? 'bg-[#0f7a55] text-white' : 'bg-sky-100 text-electric-ink')}>{c.statuses[status]}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-faint">{c.tags}</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {tags.length ? tags.map((t) => <span key={t} className="aero-pop rounded-full bg-white px-2.5 py-1 text-xs font-medium text-ink shadow-sm">{t}</span>) : <span className="text-ink-soft">{c.noTags}</span>}
              </dd>
            </div>
            {b ? (
              <div>
                <dt className="text-xs text-ink-faint">{c.total}</dt>
                <dd className="tabular text-2xl font-semibold tracking-tight text-ink">{money(locale, total)}</dd>
              </div>
            ) : null}
          </dl>
          <p className="mt-4 text-xs text-ink-faint">{c.note}</p>
        </section>
      </div>
    </div>
  );
}
