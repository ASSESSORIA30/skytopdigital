import type { CSSProperties, ReactNode } from 'react';
import type { Locale } from '@/i18n/routing';
import { SkySymbol } from '@/components/brand/symbol';
import { cx } from './ui-static';
import s from './lab.module.css';

/**
 * Living miniatures for the Lab catalog. Pure markup + CSS loops (lab.module.css): no JS per tile,
 * paused offscreen by <PreviewStage> and static with reduced motion. Decorative (aria-hidden by the
 * tile); every name shown is fictitious.
 */
export type PreviewProps = { l: Locale };

const d = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

function Glass({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={cx('glass ring-1 ring-white/80', !/\b(absolute|fixed)\b/.test(className ?? '') && 'relative', className)} style={style}>
      {children}
    </div>
  );
}

export function WebStudioPreview({ l }: PreviewProps) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(120%_90%_at_80%_10%,#ffffff_0%,#bfe3ff_45%,#7fc6ff_100%)] p-6">
      <div className={cx(s.floatSlow, 'relative w-[min(88%,34rem)]')}>
        <Glass className="overflow-hidden rounded-[1.2rem]">
          <div className="flex items-center gap-1.5 px-3 py-2">
            {['#ff6159', '#ffbd2e', '#28c840'].map((c) => <span key={c} className="h-2 w-2 rounded-full" style={{ background: c, opacity: 0.8 }} />)}
            <span className="ml-2 flex-1 truncate rounded-full bg-white/70 px-2 py-0.5 text-center text-[9px] text-ink-faint">estudi-demo.test</span>
          </div>
          <div className={cx(s.palette, 'relative aspect-[16/9] overflow-hidden')}>
            <div className="absolute inset-x-[6%] top-[9%] flex items-center justify-between text-[9px] font-semibold">
              <span className="flex items-center gap-1"><SkySymbol className="h-3.5 w-3.5" />{l === 'ca' ? 'Estudi Demo' : 'Estudio Demo'}</span>
              <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="h-1 w-5 rounded-full bg-current opacity-30" />)}</span>
            </div>
            <p className="absolute left-[6%] top-[32%] max-w-[52%] text-[clamp(0.8rem,3.4cqw,1.6rem)] font-light leading-[1.02] tracking-tight">
              {l === 'ca' ? 'Espais que respiren llum' : 'Espacios que respiran luz'}
            </p>
            <span className="absolute bottom-[14%] left-[6%] rounded-full bg-action px-2.5 py-1 text-[8px] font-medium text-white">{l === 'ca' ? 'Veure projectes' : 'Ver proyectos'}</span>
            <div className={cx(s.orb, 'absolute -right-[6%] bottom-[-22%] h-[92%] w-[50%] bg-linear-to-br from-white via-sky-200 to-electric/70')} />
          </div>
        </Glass>
        {/* Floating control pill: palette swatches with a moving cursor. */}
        <Glass className="absolute -bottom-5 left-[8%] flex items-center gap-2 rounded-full px-3 py-2">
          <span className="relative flex gap-3">
            {['#dcefff', '#001852', '#e6f4fb'].map((c) => <span key={c} className="h-3.5 w-3.5 rounded-full ring-1 ring-ink/15" style={{ background: c }} />)}
            <span className={cx(s.cursor, 'absolute -left-1 -top-1 h-5.5 w-5.5 rounded-full ring-2 ring-action')} />
          </span>
          <span className="text-[10px] font-medium text-ink-soft">Aa</span>
        </Glass>
      </div>
    </div>
  );
}

export function CrmPreview({ l }: PreviewProps) {
  const cols = l === 'ca' ? ['Nou', 'Proposta', 'Guanyat'] : ['Nuevo', 'Propuesta', 'Ganado'];
  const deals = l === 'ca' ? ['Taller Fictici', 'Hotel Imaginari', 'Clínica Prova'] : ['Taller Ficticio', 'Hotel Imaginario', 'Clínica Prueba'];
  return (
    <div className="absolute inset-0 bg-[linear-gradient(150deg,#eef7ff_0%,#bfe3ff_55%,#93d1ff_100%)] p-5">
      <div className="mx-auto grid h-full max-w-xl grid-cols-3 gap-2 pt-12">
        {cols.map((c, i) => (
          <div key={c} className="glass-soft relative rounded-2xl p-2">
            <p className="flex items-center justify-between px-1 text-[10px] font-semibold text-ink">{c}<span className="tabular text-ink-faint">{[3, 2, 1][i]}</span></p>
            <div className="mt-2 space-y-1.5">
              {Array.from({ length: [2, 1, 1][i]! }).map((_, k) => (
                <div key={k} className="rounded-xl bg-white/80 p-2 shadow-sm">
                  <span className="block h-1.5 w-[70%] rounded-full bg-ink/20" />
                  <span className="mt-1.5 block h-1.5 w-[40%] rounded-full bg-electric/35" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {/* The travelling deal. */}
      <div className="pointer-events-none absolute inset-x-5 top-[8.35rem] mx-auto max-w-xl">
        <div className="grid grid-cols-3 gap-2 px-2">
          <div className={cx(s.hop, 'rounded-xl bg-white p-2 shadow-[0_14px_30px_-12px_rgb(0_60_140/0.5)] ring-1 ring-electric/30')}>
            <p className="truncate text-[10px] font-semibold text-ink">{deals[0]}</p>
            <p className="tabular text-[10px] text-electric-ink">4.800 €</p>
          </div>
        </div>
      </div>
      <Glass className="absolute right-5 top-4 rounded-2xl px-3 py-2">
        <p className="text-[9px] text-ink-faint">Pipeline</p>
        <p className="tabular text-base font-semibold tracking-tight text-ink">18.450 €</p>
      </Glass>
    </div>
  );
}

export function DashboardPreview() {
  const pts = [14, 22, 18, 30, 26, 38, 34, 46, 41, 55, 50, 62];
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1)) * 300} ${100 - p * 1.4}`).join(' ');
  return (
    <div className="absolute inset-0 bg-[radial-gradient(110%_80%_at_20%_0%,#ffffff_0%,#dcefff_40%,#6fb8ff_100%)] p-5">
      <Glass className="mx-auto flex h-full max-w-xl flex-col rounded-[1.4rem] p-4">
        <div className="flex gap-3">
          {[['Leads', '214'], ['Conv.', '4,8 %'], ['€', '12,4k']].map(([k, v], i) => (
            <div key={k} className={cx(s.seq, 'flex-1 rounded-xl bg-white/70 px-2.5 py-1.5')} style={d(i * 260)}>
              <p className="text-[9px] text-ink-faint">{k}</p>
              <p className="tabular text-sm font-semibold text-ink">{v}</p>
            </div>
          ))}
        </div>
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="mt-3 min-h-0 w-full flex-1">
          <defs>
            <linearGradient id="lab-dash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#31c8ff" stopOpacity=".35" /><stop offset="1" stopColor="#31c8ff" stopOpacity="0" /></linearGradient>
          </defs>
          <path d={`${path} L300 100 L0 100Z`} fill="url(#lab-dash)" />
          <path d={path} pathLength={1} fill="none" stroke="#0085f4" strokeWidth="2.5" vectorEffect="non-scaling-stroke" className={s.draw} />
        </svg>
        <div className="mt-2 flex h-10 items-end gap-1">
          {[40, 62, 48, 80, 58, 92, 70, 100, 66, 84].map((h, i) => (
            <span key={i} className={cx(s.grow, 'flex-1 rounded-t-[3px] bg-linear-to-t from-electric to-brand-cyan')} style={{ height: `${h}%`, ...d(i * 120) }} />
          ))}
        </div>
      </Glass>
    </div>
  );
}

function Bubbles({ items, mine, typing }: { items: string[]; mine: number[]; typing?: boolean }) {
  return (
    <ul className="space-y-1.5">
      {items.map((m, i) => (
        <li
          key={i}
          className={cx(s.seq, 'max-w-[85%] rounded-2xl px-2.5 py-1.5 text-[10px] leading-snug', mine.includes(i) ? 'ml-auto rounded-br-md bg-action text-white' : 'rounded-bl-md bg-white text-ink shadow-sm')}
          style={d(i * 900)}
        >
          {m}
        </li>
      ))}
      {typing ? (
        <li className={cx(s.seq, 'flex w-12 items-center gap-1 rounded-2xl rounded-bl-md bg-white px-2.5 py-2 shadow-sm')} style={d(items.length * 900)}>
          {[0, 1, 2].map((k) => <span key={k} className={cx(s.dot, 'h-1.5 w-1.5 rounded-full bg-ink-faint')} style={d(k * 150)} />)}
        </li>
      ) : null}
    </ul>
  );
}

export function AiAgentPreview({ l }: PreviewProps) {
  const msgs = l === 'ca'
    ? ['Hola! Teniu hora dijous?', 'Sí: 10:30 o 17:00. Quina et va millor?', 'Les 17:00', 'Fet. T’envio la confirmació.']
    : ['¡Hola! ¿Tenéis hora el jueves?', 'Sí: 10:30 o 17:00. ¿Cuál te va mejor?', 'Las 17:00', 'Hecho. Te envío la confirmación.'];
  return (
    <div className="absolute inset-0 bg-[linear-gradient(200deg,#ffffff_0%,#dcefff_35%,#2e9bff_100%)] p-5">
      <div className="relative mx-auto flex h-full max-w-[19rem] flex-col justify-end">
        <Glass className={cx(s.float, 'rounded-[1.4rem] p-3')}>
          <div className="mb-2 flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-sky-100"><SkySymbol className="h-4.5 w-4.5" /></span>
            <span className="text-[11px] font-semibold text-ink">{l === 'ca' ? 'Assistent · Clínica Demo' : 'Asistente · Clínica Demo'}</span>
            <span className="ml-auto h-2 w-2 rounded-full bg-[#28c840]" />
          </div>
          <Bubbles items={msgs} mine={[0, 2]} typing />
        </Glass>
        <span className={cx(s.seq, 'glass-soft absolute -left-2 top-3 rounded-full px-3 py-1 text-[10px] font-medium text-electric-ink')} style={d(3200)}>
          {l === 'ca' ? 'Intenció: reservar cita' : 'Intención: reservar cita'}
        </span>
      </div>
    </div>
  );
}

export function WhatsappPreview({ l }: PreviewProps) {
  const msgs = l === 'ca'
    ? ['Voleu un ram per divendres?', 'Sí, per a un aniversari 💐', 'Tenim 3 opcions. Te les ensenyo?', 'Perfecte!']
    : ['¿Queréis un ramo para el viernes?', 'Sí, para un aniversario 💐', 'Tenemos 3 opciones. ¿Te las enseño?', '¡Perfecto!'];
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(90%_70%_at_50%_100%,#93d1ff_0%,#dcefff_55%,#ffffff_100%)] p-4">
      <div className={cx(s.floatSlow, 'w-[11.5rem] rounded-[2rem] bg-linear-to-b from-white to-sky-100 p-[6px] shadow-[var(--shadow-float)]')}>
        <div className="relative overflow-hidden rounded-[1.6rem] bg-[#efeae2]">
          <div className="flex items-center gap-2 bg-[#f7f8fa] px-3 pb-2 pt-6">
            <span className="h-6 w-6 rounded-full bg-[#25d366]/25" />
            <span className="text-[10px] font-semibold text-ink">{l === 'ca' ? 'Floristeria Exemple' : 'Floristería Ejemplo'}</span>
          </div>
          <ul className="min-h-[13rem] space-y-1.5 p-2.5">
            {msgs.map((m, i) => (
              <li key={i} className={cx(s.seq, 'max-w-[86%] rounded-lg px-2 py-1 text-[9.5px] leading-snug text-ink shadow-sm', i % 2 ? 'ml-auto bg-[#d9fdd3]' : 'bg-white')} style={d(i * 1000)}>
                {m}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ReceptionistPreview({ l }: PreviewProps) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(120%_100%_at_70%_0%,#0a4fa3_0%,#022a6e_45%,#001852_100%)] p-5 text-white">
      <div className="mx-auto flex h-full max-w-md flex-col justify-center gap-3">
        <div className="flex items-center gap-4">
          <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/15">
            <span className={cx(s.ring, 'absolute inset-0 rounded-full border border-brand-cyan')} />
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z" /></svg>
          </span>
          <div>
            <p className="text-sm font-semibold">{l === 'ca' ? 'Trucada entrant' : 'Llamada entrante'}</p>
            <p className="tabular text-xs text-sky-200">00:42</p>
          </div>
          <div className="ml-auto flex h-10 items-center gap-[3px]">
            {Array.from({ length: 14 }).map((_, i) => (
              <span key={i} className={cx(s.wave, 'w-[3px] rounded-full bg-brand-cyan')} style={{ height: `${30 + ((i * 37) % 70)}%`, ...d((i * 97) % 600) }} />
            ))}
          </div>
        </div>
        <div className="space-y-1.5 rounded-2xl bg-white/10 p-3 text-[11px] leading-snug ring-1 ring-white/15 backdrop-blur">
          <p className={s.seq} style={d(0)}><span className="text-sky-200">{l === 'ca' ? 'Client' : 'Cliente'} · </span>{l === 'ca' ? 'Voldria canviar la cita de dimarts.' : 'Querría cambiar la cita del martes.'}</p>
          <p className={s.seq} style={d(1200)}><span className="text-brand-cyan">IA · </span>{l === 'ca' ? 'Et va bé dijous a les 12:00?' : '¿Te va bien el jueves a las 12:00?'}</p>
        </div>
        <span className={cx(s.seq, 'self-start rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-navy')} style={d(2400)}>
          {l === 'ca' ? 'Cita proposada · dj 12:00' : 'Cita propuesta · ju 12:00'}
        </span>
      </div>
    </div>
  );
}

export function AutomationPreview({ l }: PreviewProps) {
  const nodes = l === 'ca' ? ['Formulari', 'CRM', 'IA', 'WhatsApp'] : ['Formulario', 'CRM', 'IA', 'WhatsApp'];
  return (
    <div className="absolute inset-0 grid place-items-center bg-[linear-gradient(120deg,#e6f4fb_0%,#bfe3ff_50%,#93d1ff_100%)] p-6">
      <div className="relative w-full max-w-xl">
        <div className="absolute inset-x-[8%] top-1/2 h-[2px] -translate-y-1/2 rounded bg-linear-to-r from-electric/30 via-electric/60 to-electric/30">
          <span className={cx(s.travel, 'absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-electric shadow-[0_0_0_5px_rgb(0_133_244/0.2),0_0_18px_#31c8ff]')} />
        </div>
        <div className="relative flex justify-between">
          {nodes.map((n, i) => (
            <div key={n} className={cx(s.lit, 'grid min-w-[22%] place-items-center rounded-2xl px-2 py-3 text-center shadow-[var(--shadow-glass)] backdrop-blur')} style={d(300 + i * 880)}>
              <span className={cx('mb-1 grid h-7 w-7 place-items-center rounded-lg text-[11px] font-bold text-white', i === 0 ? 'bg-navy' : 'bg-action')}>{i + 1}</span>
              <span className="text-[10px] font-semibold text-ink">{n}</span>
            </div>
          ))}
        </div>
        <Glass className="absolute -bottom-16 right-0 rounded-xl px-3 py-1.5 font-mono text-[9px] text-ink-soft">
          <span className="text-[#0f7a55]">✓</span> run #24 · 1,2 s
        </Glass>
      </div>
    </div>
  );
}

export function ShopPreview({ l }: PreviewProps) {
  const items = [
    ['#93d1ff', '#0085f4'],
    ['#e6f4fb', '#93d1ff'],
    ['#dcefff', '#022a6e'],
  ];
  return (
    <div className="absolute inset-0 bg-[radial-gradient(100%_90%_at_10%_100%,#bfe3ff_0%,#eef7ff_60%,#ffffff_100%)] p-5">
      <div className="mx-auto flex h-full max-w-md flex-col">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-ink">{l === 'ca' ? 'Ceràmica Exemple' : 'Cerámica Ejemplo'}</span>
          <span className={cx(s.bump, 'relative grid h-8 w-8 place-items-center rounded-full bg-white shadow-sm')}>
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-ink" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 7h14l-1.2 11.2a2 2 0 01-2 1.8H8.2a2 2 0 01-2-1.8z" /><path d="M9 7a3 3 0 016 0" /></svg>
            <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-action text-[8px] font-bold text-white">2</span>
          </span>
        </div>
        <div className="mt-3 grid flex-1 grid-cols-3 gap-2">
          {items.map(([a, b], i) => (
            <div key={i} className="relative flex flex-col rounded-2xl bg-white/70 p-2 shadow-sm">
              <div className="relative grid flex-1 place-items-center overflow-hidden rounded-xl" style={{ background: `linear-gradient(160deg, #fff, ${a})` }}>
                <span className="h-[55%] w-[42%] rounded-t-[45%] rounded-b-[30%]" style={{ background: `linear-gradient(170deg, ${a}, ${b})` }} />
              </div>
              <span className="mt-1.5 block h-1.5 w-2/3 rounded-full bg-ink/20" />
              <span className="tabular mt-1 text-[10px] font-semibold text-ink">{[24, 32, 18][i]} €</span>
              {i === 1 ? <span className={cx(s.fly, 'absolute left-1/2 top-1/3 h-5 w-5 rounded-full bg-action')} style={{ '--fx': '5.5rem', '--fy': '-5rem' } as CSSProperties} /> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BookingsPreview({ l }: PreviewProps) {
  const days = l === 'ca' ? ['dl', 'dt', 'dc', 'dj', 'dv'] : ['lu', 'ma', 'mi', 'ju', 'vi'];
  return (
    <div className="absolute inset-0 bg-[linear-gradient(170deg,#ffffff_0%,#dcefff_55%,#bfe3ff_100%)] p-5">
      <Glass className="mx-auto h-full max-w-sm rounded-[1.4rem] p-3">
        <div className="grid grid-cols-5 gap-1 text-center text-[9px] text-ink-faint">{days.map((x) => <span key={x}>{x}</span>)}</div>
        <div className="mt-1 grid grid-cols-5 gap-1">
          {Array.from({ length: 10 }).map((_, i) => (
            <span key={i} className={cx('tabular grid h-6 place-items-center rounded-lg text-[10px]', i === 7 ? s.pick : 'bg-white/70 text-ink', i % 4 === 2 && 'opacity-40')}>{i + 8}</span>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1">
          {['10:00', '11:30', '16:00'].map((h, i) => (
            <span key={h} className={cx('tabular grid h-6 place-items-center rounded-lg text-[10px]', i === 2 ? s.pick : 'bg-white/70 text-ink')} style={i === 2 ? d(700) : undefined}>{h}</span>
          ))}
        </div>
        <div className={cx(s.appear, 'mt-2 flex items-center gap-2 rounded-xl bg-white p-2 shadow-sm')} style={d(600)}>
          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#0f7a55] text-[10px] text-white">✓</span>
          <span className="text-[10px] font-medium text-ink">{l === 'ca' ? 'Reserva confirmada · dc 15, 16:00' : 'Reserva confirmada · mi 15, 16:00'}</span>
        </div>
      </Glass>
    </div>
  );
}

export function QuotePreview({ l }: PreviewProps) {
  return (
    <div className="absolute inset-0 bg-[radial-gradient(100%_100%_at_100%_0%,#ffffff_0%,#e6f4fb_45%,#93d1ff_100%)] p-5">
      <Glass className="mx-auto flex h-full max-w-sm flex-col justify-between rounded-[1.4rem] p-4">
        <div>
          <p className="text-[10px] text-ink-faint">{l === 'ca' ? 'Reforma de bany · m²' : 'Reforma de baño · m²'}</p>
          <div className="relative mt-3 h-1.5 rounded-full bg-ink/10">
            <span className={cx(s.fill, 'absolute inset-y-0 left-0 rounded-full bg-action')} style={{ width: '62%' }} />
            <span className={cx(s.slide, 'absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow ring-2 ring-action')} style={{ left: '62%' }} />
          </div>
          <div className="mt-3 flex gap-1.5">
            {(l === 'ca' ? ['Bàsic', 'Mitjà', 'Premium'] : ['Básico', 'Medio', 'Premium']).map((x, i) => (
              <span key={x} className={cx('rounded-full px-2 py-0.5 text-[9px] font-medium', i === 1 ? 'bg-action text-white' : 'bg-white/70 text-ink-soft')}>{x}</span>
            ))}
          </div>
        </div>
        <div className="flex items-end justify-between">
          <span className="text-[10px] text-ink-faint">Total</span>
          <span className="tabular text-2xl font-semibold tracking-tight text-ink">7.940 €</span>
        </div>
      </Glass>
    </div>
  );
}

export function PortalPreview({ l }: PreviewProps) {
  return (
    <div className="absolute inset-0 bg-[linear-gradient(140deg,#dcefff_0%,#ffffff_50%,#bfe3ff_100%)] p-5">
      <div className="mx-auto flex h-full max-w-md gap-2">
        <Glass className="flex w-[42%] flex-col items-center justify-center rounded-[1.4rem] p-3">
          <svg viewBox="0 0 40 40" className="h-20 w-20 -rotate-90">
            <circle cx="20" cy="20" r="16" fill="none" stroke="#dcefff" strokeWidth="5" />
            <circle cx="20" cy="20" r="16" fill="none" stroke="#0085f4" strokeWidth="5" strokeLinecap="round" pathLength={1} className={s.progress} style={{ strokeDashoffset: 0.32 }} />
          </svg>
          <p className="mt-2 text-center text-[10px] font-semibold text-ink">{l === 'ca' ? 'Projecte web' : 'Proyecto web'}</p>
        </Glass>
        <Glass className="flex-1 space-y-1.5 rounded-[1.4rem] p-3">
          {(l === 'ca' ? ['Factura F-0007', 'Tiquet #12', 'logo-final.svg', 'Factura F-0006'] : ['Factura F-0007', 'Ticket #12', 'logo-final.svg', 'Factura F-0006']).map((x, i) => (
            <div key={x} className={cx(s.seq, 'flex items-center gap-2 rounded-xl bg-white/75 px-2 py-1.5')} style={d(i * 500)}>
              <span className={cx('h-2 w-2 rounded-full', i === 1 ? 'bg-[#9a5800]' : 'bg-[#0f7a55]')} />
              <span className="truncate text-[10px] text-ink">{x}</span>
            </div>
          ))}
        </Glass>
      </div>
    </div>
  );
}

export function DocumentAiPreview({ l }: PreviewProps) {
  const fields = l === 'ca' ? [['Proveïdor', 'Paper Fictici SL'], ['Total', '1.452,00 €'], ['Venciment', '30/01']] : [['Proveedor', 'Papel Ficticio SL'], ['Total', '1.452,00 €'], ['Vencimiento', '30/01']];
  return (
    <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_0%_0%,#ffffff_0%,#dcefff_50%,#7fc6ff_100%)] p-5">
      <div className="mx-auto flex h-full max-w-lg items-center gap-3">
        <div className="relative h-full max-h-60 w-[46%] overflow-hidden rounded-md bg-white p-3 shadow-[var(--shadow-float)]">
          <p className="text-[10px] font-bold text-ink">{l === 'ca' ? 'FACTURA' : 'FACTURA'}</p>
          <div className="mt-2 space-y-1.5">
            {[80, 55, 70, 40, 62, 50, 75].map((w, i) => (
              <span key={i} className={cx('block h-1.5 rounded-full bg-ink/12', (i === 1 || i === 5) && s.mark)} style={{ width: `${w}%`, ...(i === 5 ? d(900) : {}) }} />
            ))}
          </div>
          <span className={cx(s.mark, 'absolute bottom-3 right-3 rounded px-1 text-[10px] font-semibold text-ink')} style={d(1500)}>1.452 €</span>
          <span className={cx(s.scan, 'absolute inset-x-0 h-8 bg-linear-to-b from-transparent via-brand-cyan/30 to-transparent')} />
        </div>
        <div className="flex-1 space-y-1.5">
          {fields.map(([k, v], i) => (
            <Glass key={k} className={cx(s.seq, 'rounded-xl px-2.5 py-1.5')} style={d(600 + i * 700)}>
              <p className="text-[9px] text-ink-faint">{k}</p>
              <p className="truncate text-[11px] font-semibold text-ink">{v}</p>
            </Glass>
          ))}
        </div>
      </div>
    </div>
  );
}
