'use client';

import { useId, useState } from 'react';
import { FakeTag, Segmented, btn, cx, money, useCopy, useCountUp, useLabLocale } from '../ui';

type Kind = 'bath' | 'kitchen' | 'flat';
type Tier = 'basic' | 'mid' | 'premium';
type Extra = 'floor' | 'furniture' | 'permits' | 'cleaning';

const RANGE: Record<Kind, [number, number, number]> = { bath: [3, 15, 6], kitchen: [6, 25, 12], flat: [40, 140, 75] };
const BASE: Record<Kind, number> = { bath: 820, kitchen: 690, flat: 410 };
const TIER: Record<Tier, number> = { basic: 0.85, mid: 1, premium: 1.38 };
const EXTRA: Record<Extra, (m2: number) => number> = { floor: (m) => m * 65, furniture: () => 2400, permits: () => 380, cleaning: (m) => 90 + m * 4 };

const ca = {
  business: 'Reformes Exemple',
  title: 'Calcula la teva reforma',
  fake: 'Preus fictícis',
  disclaimer: 'Empresa i preus inventats per a la demo: no són tarifes de SkyTopDigital.',
  kind: 'Què vols reformar?',
  kinds: { bath: 'Bany', kitchen: 'Cuina', flat: 'Pis sencer' } as Record<Kind, string>,
  size: 'Superfície',
  tier: 'Acabats',
  tiers: { basic: 'Bàsic', mid: 'Mitjà', premium: 'Premium' } as Record<Tier, string>,
  extras: 'Extres',
  extraNames: { floor: 'Terra radiant', furniture: 'Mobles a mida', permits: 'Gestió de llicències', cleaning: 'Neteja final' } as Record<Extra, string>,
  urgency: 'Termini',
  urgencies: { normal: 'Estàndard', urgent: 'Urgent (+12 %)' },
  breakdown: 'Desglossament',
  base: (k: string, m: number) => `${k} · ${m} m²`,
  tierLine: (t: string) => `Acabats ${t.toLowerCase()}`,
  urgentLine: 'Recàrrec per urgència',
  vat: 'IVA (10 %)',
  total: 'Total orientatiu',
  weeks: (n: number) => `Durada estimada: ${n} setmanes`,
  request: 'Rep el pressupost',
  sent: 'Pressupost orientatiu generat',
  sentText: 'En una solució real, el client el rebria en PDF i a tu t’arribaria aquest contacte qualificat al CRM. Aquí no s’envia res.',
  lead: 'Contacte qualificat',
  score: 'Puntuació',
  edit: 'Modifica les opcions',
};
const es: typeof ca = {
  business: 'Reformas Ejemplo',
  title: 'Calcula tu reforma',
  fake: 'Precios ficticios',
  disclaimer: 'Empresa y precios inventados para la demo: no son tarifas de SkyTopDigital.',
  kind: '¿Qué quieres reformar?',
  kinds: { bath: 'Baño', kitchen: 'Cocina', flat: 'Piso entero' },
  size: 'Superficie',
  tier: 'Acabados',
  tiers: { basic: 'Básico', mid: 'Medio', premium: 'Premium' },
  extras: 'Extras',
  extraNames: { floor: 'Suelo radiante', furniture: 'Muebles a medida', permits: 'Gestión de licencias', cleaning: 'Limpieza final' },
  urgency: 'Plazo',
  urgencies: { normal: 'Estándar', urgent: 'Urgente (+12 %)' },
  breakdown: 'Desglose',
  base: (k, m) => `${k} · ${m} m²`,
  tierLine: (t) => `Acabados ${t.toLowerCase()}`,
  urgentLine: 'Recargo por urgencia',
  vat: 'IVA (10 %)',
  total: 'Total orientativo',
  weeks: (n) => `Duración estimada: ${n} semanas`,
  request: 'Recibe el presupuesto',
  sent: 'Presupuesto orientativo generado',
  sentText: 'En una solución real, el cliente lo recibiría en PDF y a ti te llegaría este contacto cualificado al CRM. Aquí no se envía nada.',
  lead: 'Contacto cualificado',
  score: 'Puntuación',
  edit: 'Modifica las opciones',
};

export default function QuoteBuilderDemo() {
  const c = useCopy({ ca, es });
  const locale = useLabLocale();
  const id = useId();
  const [kind, setKind] = useState<Kind>('bath');
  const [m2, setM2] = useState(RANGE.bath[2]);
  const [tier, setTier] = useState<Tier>('mid');
  const [extras, setExtras] = useState<Extra[]>(['permits']);
  const [urgency, setUrgency] = useState<'normal' | 'urgent'>('normal');
  const [sent, setSent] = useState(false);

  const base = BASE[kind] * m2;
  const tierDelta = base * (TIER[tier] - 1);
  const extraLines = extras.map((e) => ({ e, v: Math.round(EXTRA[e](m2)) }));
  const pre = base + tierDelta + extraLines.reduce((a, x) => a + x.v, 0);
  const urgent = urgency === 'urgent' ? pre * 0.12 : 0;
  const net = Math.round(pre + urgent);
  const vat = Math.round(net * 0.1);
  const total = net + vat;
  const shown = useCountUp(total, 600);
  const weeks = Math.max(1, Math.round((kind === 'flat' ? m2 / 9 : m2 / 3) * (urgency === 'urgent' ? 0.75 : 1)));
  const [min, max] = RANGE[kind];

  const lines: [string, number][] = [
    [c.base(c.kinds[kind], m2), base],
    ...(tierDelta ? ([[c.tierLine(c.tiers[tier]), tierDelta]] as [string, number][]) : []),
    ...extraLines.map((x) => [c.extraNames[x.e], x.v] as [string, number]),
    ...(urgent ? ([[c.urgentLine, urgent]] as [string, number][]) : []),
    [c.vat, vat],
  ];

  const change = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setSent(false);
  };

  return (
    <div className="grid min-h-full grid-cols-1 gap-4 bg-[radial-gradient(80%_70%_at_100%_0%,#ffffff_0%,transparent_60%),radial-gradient(70%_70%_at_0%_100%,#bfe3ff_0%,transparent_70%)] p-3 sm:p-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-5">
        <div>
          <p className="flex items-center gap-2 text-sm text-ink-soft">{c.business}<FakeTag>{c.fake}</FakeTag></p>
          <h2 className="mt-1 text-2xl font-light tracking-[-0.02em] text-ink md:text-3xl">{c.title}</h2>
        </div>
        <Segmented legend={c.kind} name="q-kind" value={kind} onChange={change((v: Kind) => { setKind(v); setM2(RANGE[v][2]); })} options={(['bath', 'kitchen', 'flat'] as Kind[]).map((k) => ({ value: k, label: c.kinds[k] }))} />
        <div>
          <label htmlFor={`${id}-m2`} className="flex items-baseline justify-between text-sm font-medium text-ink">
            {c.size}
            <span className="tabular text-2xl font-semibold tracking-tight text-ink">{m2} m²</span>
          </label>
          <input id={`${id}-m2`} type="range" min={min} max={max} step={1} value={m2} onChange={(e) => { setM2(Number(e.target.value)); setSent(false); }} className="mt-2 h-6 w-full accent-[var(--color-action)]" />
          <div className="tabular flex justify-between text-xs text-ink-faint" aria-hidden><span>{min} m²</span><span>{max} m²</span></div>
        </div>
        <Segmented legend={c.tier} name="q-tier" value={tier} onChange={change(setTier)} options={(['basic', 'mid', 'premium'] as Tier[]).map((k) => ({ value: k, label: c.tiers[k] }))} />
        <fieldset>
          <legend className="mb-2 text-xs font-medium text-ink-soft">{c.extras}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(c.extraNames) as Extra[]).map((e) => {
              const on = extras.includes(e);
              return (
                <label key={e} className={cx('flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-3.5 transition-[background-color,box-shadow] duration-300', on ? 'bg-white shadow-[0_0_0_2px_var(--color-action)]' : 'glass-soft hover:bg-white/75')}>
                  <input type="checkbox" checked={on} onChange={() => { setExtras((x) => (on ? x.filter((y) => y !== e) : [...x, e])); setSent(false); }} className="h-5 w-5 accent-[var(--color-action)]" />
                  <span className="flex-1 text-sm font-medium text-ink">{c.extraNames[e]}</span>
                  <span className="tabular text-xs text-ink-soft">+{money(locale, Math.round(EXTRA[e](m2)))}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <Segmented legend={c.urgency} name="q-urg" value={urgency} onChange={change(setUrgency)} options={[{ value: 'normal', label: c.urgencies.normal }, { value: 'urgent', label: c.urgencies.urgent }]} />
      </div>

      <aside className="flex flex-col gap-3 self-start lg:sticky lg:top-0">
        <section className="glass glass-rim rounded-[1.6rem] p-5" aria-labelledby={`${id}-bd`}>
          <h3 id={`${id}-bd`} className="text-sm font-semibold text-ink">{c.breakdown}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {lines.map(([k, v]) => (
              <li key={k} className="flex justify-between gap-4">
                <span className="text-ink-soft">{k}</span>
                <span className="tabular font-medium text-ink">{money(locale, Math.round(v))}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-ink/10 pt-4">
            <p className="text-sm text-ink-soft">{c.total}</p>
            <p className="tabular text-4xl font-semibold tracking-[-0.03em] text-ink md:text-5xl" aria-live="polite" aria-atomic="true">
              <span aria-hidden>{money(locale, Math.round(shown))}</span>
              <span className="sr-only">{money(locale, total)}</span>
            </p>
            <p className="mt-1 text-sm text-ink-soft">{c.weeks(weeks)}</p>
          </div>
          {!sent ? (
            <button type="button" onClick={() => setSent(true)} className={cx(btn.primary, 'mt-4 min-h-12 w-full text-base')}>{c.request}</button>
          ) : null}
          <p className="mt-3 text-xs text-ink-faint">{c.disclaimer}</p>
        </section>
        {sent ? (
          <section className="aero-pop rounded-[1.6rem] bg-navy p-5 text-white shadow-[var(--shadow-float)]" role="status">
            <p className="text-lg font-semibold">{c.sent}</p>
            <p className="mt-1 text-sm text-sky-200">{c.sentText}</p>
            <div className="mt-4 rounded-2xl bg-white/10 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium">{c.lead}</span>
                <span className="tabular rounded-full bg-brand-cyan px-2 py-0.5 text-xs font-semibold text-navy">{c.score} {Math.min(98, 60 + extras.length * 7 + (urgency === 'urgent' ? 10 : 0) + (tier === 'premium' ? 8 : 0))}</span>
              </div>
              <p className="mt-1 text-sky-200">{c.kinds[kind]} · {m2} m² · {c.tiers[tier]} · {money(locale, total)}</p>
            </div>
            <button type="button" onClick={() => setSent(false)} className="mt-4 text-sm font-medium text-white underline underline-offset-4">{c.edit}</button>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
