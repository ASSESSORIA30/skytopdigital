'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { FakeTag, Segmented, cx, money, num, seeded, useCopy, useCountUp, useLabLocale, useReduced } from '../ui';

type Period = '7d' | '30d' | '12m';
type Channel = 'all' | 'web' | 'social' | 'search';
const CHANNELS: Exclude<Channel, 'all'>[] = ['web', 'social', 'search'];
const N = 30;

const ca = {
  title: 'Rendiment del negoci',
  company: 'Botiga Exemple',
  fake: 'Dades fictícies',
  period: 'Període',
  periods: { '7d': '7 dies', '30d': '30 dies', '12m': '12 mesos' } as Record<Period, string>,
  channel: 'Canal',
  channels: { all: 'Tots', web: 'Web', social: 'Xarxes', search: 'Cercadors' } as Record<Channel, string>,
  visits: 'Visites',
  leads: 'Contactes',
  conv: 'Conversió',
  revenue: 'Ingressos',
  trend: 'Contactes per dia',
  trendMonth: 'Contactes per mes',
  byChannel: 'Contactes per canal',
  funnel: 'Embut',
  funnelSteps: ['Visites', 'Interessats', 'Contactes', 'Clients'],
  chartHelp: 'Fes servir les fletxes esquerra i dreta per recórrer el gràfic.',
  point: (label: string, v: number) => `${label}: ${v} contactes`,
  vsPrev: 'vs. període anterior',
  dayLabel: (i: number) => `Dia ${i + 1}`,
  months: ['gen', 'feb', 'març', 'abr', 'maig', 'juny', 'jul', 'ag', 'set', 'oct', 'nov', 'des'],
  days: ['dl', 'dt', 'dc', 'dj', 'dv', 'ds', 'dg'],
};
const es: typeof ca = {
  title: 'Rendimiento del negocio',
  company: 'Tienda Ejemplo',
  fake: 'Datos ficticios',
  period: 'Período',
  periods: { '7d': '7 días', '30d': '30 días', '12m': '12 meses' },
  channel: 'Canal',
  channels: { all: 'Todos', web: 'Web', social: 'Redes', search: 'Buscadores' },
  visits: 'Visitas',
  leads: 'Contactos',
  conv: 'Conversión',
  revenue: 'Ingresos',
  trend: 'Contactos por día',
  trendMonth: 'Contactos por mes',
  byChannel: 'Contactos por canal',
  funnel: 'Embudo',
  funnelSteps: ['Visitas', 'Interesados', 'Contactos', 'Clientes'],
  chartHelp: 'Usa las flechas izquierda y derecha para recorrer el gráfico.',
  point: (label, v) => `${label}: ${v} contactos`,
  vsPrev: 'vs. período anterior',
  dayLabel: (i) => `Día ${i + 1}`,
  months: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  days: ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'],
};

const LEN: Record<Period, number> = { '7d': 7, '30d': 30, '12m': 12 };
const SCALE: Record<Period, number> = { '7d': 1, '30d': 1, '12m': 26 };
const SHARE: Record<Exclude<Channel, 'all'>, number> = { web: 0.46, social: 0.31, search: 0.23 };

function series(period: Period, channel: Exclude<Channel, 'all'>) {
  const r = seeded(period.length * 97 + channel.charCodeAt(0) * 13 + LEN[period]);
  return Array.from({ length: LEN[period] }, (_, i) => {
    const base = 9 + i * (period === '7d' ? 0.6 : 0.25) + Math.sin(i / 2.2) * 2.5;
    return Math.max(1, Math.round((base + r() * 5) * SHARE[channel] * 3 * SCALE[period]));
  });
}

function resample(arr: number[], n: number) {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / (n - 1)) * (arr.length - 1);
    const a = Math.floor(t);
    const b = Math.min(arr.length - 1, a + 1);
    return arr[a]! + (arr[b]! - arr[a]!) * (t - a);
  });
}

function Kpi({ label, value, format, delta, accent }: { label: string; value: number; format: (v: number) => string; delta: number; accent?: boolean }) {
  const locale = useLabLocale();
  const v = useCountUp(value, 900);
  const up = delta >= 0;
  return (
    <div className={cx('rounded-[1.2rem] p-3.5 sm:p-4', accent ? 'bg-navy text-white' : 'glass-soft')}>
      <p className={cx('text-xs', accent ? 'text-sky-200' : 'text-ink-faint')}>{label}</p>
      <p className="tabular mt-1 text-2xl font-semibold tracking-tight md:text-[1.7rem]">{format(v)}</p>
      <p className={cx('tabular mt-0.5 text-xs font-medium', accent ? 'text-sky-200' : up ? 'text-success' : 'text-danger')}>{up ? '▲' : '▼'} {num(locale, Math.abs(delta), 1)} %</p>
    </div>
  );
}

export default function DashboardDemo() {
  const c = useCopy({ ca, es });
  const locale = useLabLocale();
  const reduced = useReduced();
  const [period, setPeriod] = useState<Period>('30d');
  const [channel, setChannel] = useState<Channel>('all');
  const [hover, setHover] = useState<number | null>(null);

  const data = useMemo(() => {
    const per = Object.fromEntries(CHANNELS.map((ch) => [ch, series(period, ch)])) as Record<Exclude<Channel, 'all'>, number[]>;
    const pts = channel === 'all' ? per.web.map((_, i) => CHANNELS.reduce((a, ch) => a + per[ch][i]!, 0)) : per[channel];
    const leads = pts.reduce((a, b) => a + b, 0);
    const byChannel = CHANNELS.map((ch) => ({ ch, v: per[ch].reduce((a, b) => a + b, 0) }));
    const conv = channel === 'search' ? 5.4 : channel === 'social' ? 3.1 : channel === 'web' ? 4.6 : 4.2;
    const visits = Math.round((leads / conv) * 100);
    return { pts, leads, byChannel, conv, visits, revenue: Math.round(leads * 0.22) * 180 };
  }, [period, channel]);

  // Tween the drawn line between filters (resampled to a fixed resolution).
  const target = useMemo(() => resample(data.pts, N), [data.pts]);
  const [drawn, setDrawn] = useState(target);
  const fromRef = useRef(target);
  useEffect(() => {
    const from = fromRef.current;
    if (reduced) {
      fromRef.current = target;
      const id = requestAnimationFrame(() => setDrawn(target));
      return () => cancelAnimationFrame(id);
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 750);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = target.map((v, i) => from[i]! + (v - from[i]!) * e);
      fromRef.current = cur;
      setDrawn(cur);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced]);

  const W = 600;
  const H = 220;
  const max = Math.max(...drawn, ...target) * 1.15;
  const x = (i: number, n: number) => (i / (n - 1)) * W;
  const y = (v: number) => H - (v / max) * H;
  const line = drawn.map((v, i) => `${i ? 'L' : 'M'}${x(i, N).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');

  const labelFor = (i: number) => (period === '12m' ? c.months[i]! : period === '7d' ? c.days[i]! : c.dayLabel(i));
  const total = data.byChannel.reduce((a, b) => a + b.v, 0);
  const funnel = [data.visits, Math.round(data.visits * 0.18), data.leads, Math.round(data.leads * 0.22)];
  const hv = hover !== null ? (data.pts[hover] ?? null) : null;

  return (
    <div className="flex min-h-full flex-col gap-4 bg-[radial-gradient(80%_60%_at_10%_0%,#ffffff_0%,transparent_60%),radial-gradient(70%_70%_at_100%_100%,#bfe3ff_0%,transparent_70%)] p-3 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm text-ink-soft">{c.company}<FakeTag>{c.fake}</FakeTag></p>
          <h2 className="mt-1 text-2xl font-light tracking-[-0.02em] text-ink md:text-3xl">{c.title}</h2>
        </div>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <Segmented legend={c.period} name="dash-period" value={period} onChange={(v) => { setPeriod(v); setHover(null); }} options={(['7d', '30d', '12m'] as Period[]).map((p) => ({ value: p, label: c.periods[p] }))} size="sm" className="w-full sm:w-auto" />
          <Segmented legend={c.channel} name="dash-channel" value={channel} onChange={setChannel} options={(['all', 'web', 'social', 'search'] as Channel[]).map((p) => ({ value: p, label: c.channels[p] }))} size="sm" className="w-full sm:w-auto" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Kpi label={c.visits} value={data.visits} format={(v) => num(locale, Math.round(v))} delta={8.2 + data.conv} />
        <Kpi label={c.leads} value={data.leads} format={(v) => num(locale, Math.round(v))} delta={period === '7d' ? -2.4 : 12.6} accent />
        <Kpi label={c.conv} value={data.conv} format={(v) => `${num(locale, v, 1)} %`} delta={0.6} />
        <Kpi label={c.revenue} value={data.revenue} format={(v) => money(locale, Math.round(v))} delta={9.8} />
      </div>

      <div className="grid flex-1 gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="glass glass-rim flex min-h-[18rem] flex-col rounded-[1.4rem] p-4" aria-labelledby="dash-trend">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id="dash-trend" className="text-sm font-semibold text-ink">{period === '12m' ? c.trendMonth : c.trend}</h3>
            <p className="tabular text-sm text-ink-soft" aria-live="polite">{hover !== null && hv !== null ? c.point(labelFor(hover), hv) : ''}</p>
          </div>
          <div
            className="relative mt-3 flex-1 rounded-xl"
            tabIndex={0}
            role="group"
            aria-label={`${period === '12m' ? c.trendMonth : c.trend}. ${c.chartHelp}`}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
              e.preventDefault();
              const n = data.pts.length;
              setHover((h) => (h === null ? (e.key === 'ArrowRight' ? 0 : n - 1) : Math.max(0, Math.min(n - 1, h + (e.key === 'ArrowRight' ? 1 : -1)))));
            }}
            onBlur={() => setHover(null)}
            onPointerLeave={() => setHover(null)}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const n = data.pts.length;
              setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))));
            }}
          >
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
              <defs>
                <linearGradient id="dash-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#31c8ff" stopOpacity=".38" /><stop offset="1" stopColor="#31c8ff" stopOpacity="0" /></linearGradient>
              </defs>
              {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} stroke="rgb(10 26 58 / 0.07)" vectorEffect="non-scaling-stroke" />)}
              <path d={`${line} L${W} ${H} L0 ${H}Z`} fill="url(#dash-area)" />
              <path d={line} fill="none" stroke="#0085f4" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              {hover !== null && hv !== null ? (
                <line x1={x(hover, data.pts.length)} x2={x(hover, data.pts.length)} y1="0" y2={H} stroke="#0070e0" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
              ) : null}
            </svg>
            {hover !== null && hv !== null ? (
              <span
                className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-action shadow"
                style={{ left: `${(hover / (data.pts.length - 1)) * 100}%`, top: `${(y(hv) / H) * 100}%` }}
                aria-hidden
              />
            ) : null}
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-ink-faint" aria-hidden>
            <span>{labelFor(0)}</span>
            <span>{labelFor(Math.floor((data.pts.length - 1) / 2))}</span>
            <span>{labelFor(data.pts.length - 1)}</span>
          </div>
        </section>

        <div className="grid gap-3">
          <section className="glass glass-rim rounded-[1.4rem] p-4" aria-labelledby="dash-ch">
            <h3 id="dash-ch" className="text-sm font-semibold text-ink">{c.byChannel}</h3>
            <ul className="mt-3 space-y-3">
              {data.byChannel.map(({ ch, v }) => (
                <li key={ch}>
                  <div className="flex justify-between text-sm">
                    <span className={cx(channel === ch || channel === 'all' ? 'text-ink' : 'text-ink-faint')}>{c.channels[ch]}</span>
                    <span className="tabular font-medium text-ink">{num(locale, v)}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sky-100">
                    <div
                      className={cx('h-full rounded-full transition-[width,background-color] duration-700 ease-[var(--ease-altitude)]', channel === 'all' || channel === ch ? 'bg-linear-to-r from-electric to-brand-cyan' : 'bg-sky-300')}
                      style={{ width: `${(v / total) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section className="glass glass-rim rounded-[1.4rem] p-4" aria-labelledby="dash-funnel">
            <h3 id="dash-funnel" className="text-sm font-semibold text-ink">{c.funnel}</h3>
            <ol className="mt-3 space-y-1.5">
              {funnel.map((v, i) => (
                <li key={i} className="relative flex h-8 items-center justify-between overflow-hidden rounded-lg px-3 text-sm">
                  <span className="absolute inset-y-0 left-0 rounded-lg bg-sky-100 transition-[width] duration-700 ease-[var(--ease-altitude)]" style={{ width: `${Math.max(14, (v / funnel[0]!) * 100)}%` }} aria-hidden />
                  <span className="relative text-ink">{c.funnelSteps[i]}</span>
                  <span className="tabular relative font-medium text-ink">{num(locale, v)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
