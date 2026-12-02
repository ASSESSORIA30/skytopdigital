import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonClass, cx, inputClass } from '@/components/admin/ui';
import { formatEuros } from '@/lib/pricing/engine';
import type { QuoteSnapshot } from '@/lib/crm/quote';

/** Presentational helpers shared by the CRM pages (server-safe, no hooks). */

export function Money({ cents, suffix = '/mes' }: { cents: number | null | undefined; suffix?: string }) {
  if (cents === null || cents === undefined) return <span className="text-mist-600">—</span>;
  return (
    <span className="tabular">
      {formatEuros(cents)}
      {suffix ? <span className="text-mist">{suffix}</span> : null}
    </span>
  );
}

export function VatNote({ children }: { children?: ReactNode }) {
  return <p className="mt-2 text-xs text-mist-600">{children ?? 'Imports mensuals sense IVA.'}</p>;
}

export function DemoNote() {
  return <p className="text-xs text-warning">Mode demostració: les accions estan desactivades.</p>;
}

export function DescriptionList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[minmax(8rem,auto)_1fr]">
      {items.map((i) => (
        <div key={i.label} className="contents">
          <dt className="text-ink-faint">{i.label}</dt>
          <dd className="min-w-0 break-words text-ice">{i.value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

const humanKey = (k: string) => {
  const t = k.replace(/[_-]+/g, ' ').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

function renderValue(v: unknown): ReactNode {
  if (v === null || v === undefined || v === '') return <span className="text-mist-600">—</span>;
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v) && v.every((x) => typeof x !== 'object' || x === null)) return v.map(String).join(', ');
  return <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-canvas p-2 text-xs text-ink-soft ring-1 ring-line ring-inset">{JSON.stringify(v, null, 2)}</pre>;
}

/** Renders a free-form JSON object (needs, configurator answers, AI qualification) as a readable list. */
export function JsonDetails({ value, empty = 'Sense dades.' }: { value: unknown; empty?: string }) {
  if (value === null || value === undefined) return <p className="text-sm text-mist">{empty}</p>;
  if (typeof value !== 'object' || Array.isArray(value)) return <div className="text-sm">{renderValue(value)}</div>;
  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length) return <p className="text-sm text-mist">{empty}</p>;
  return <DescriptionList items={entries.map(([k, v]) => ({ label: humanKey(k), value: renderValue(v) }))} />;
}

/** Quote table. Lines and totals come from a computed quote (fresh `computeQuote` or a stored snapshot). */
export function QuoteTable({ quote, caption }: { quote: QuoteSnapshot; caption: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="text-[0.72rem] tracking-[0.04em] text-ink-soft uppercase">
          <tr>
            <th scope="col" className="py-2 pr-4 font-semibold">Concepte</th>
            <th scope="col" className="py-2 pr-4 text-right font-semibold">Base</th>
            <th scope="col" className="py-2 text-right font-semibold">Mensual</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {quote.lines.map((l) => (
            <tr key={l.productId}>
              <td className="py-2 pr-4 align-top">
                <span className="font-medium">{l.name?.ca ?? l.productId}</span>
                {l.priceIsFrom ? <span className="ml-2 text-xs text-mist">(preu des de)</span> : null}
                {l.requiresCustomQuote ? <span className="ml-2 text-xs text-warning">(pressupost a mida)</span> : null}
                {l.extras.length ? (
                  <ul className="mt-1 text-xs text-mist">
                    {l.extras.map((e) => (
                      <li key={e.key}>
                        + {e.quantity} × {e.label?.ca ?? e.key}
                        {e.unitPriceCents !== undefined ? ` a ${formatEuros(e.unitPriceCents)}` : ''}
                        {e.totalCents !== undefined ? ` = ${formatEuros(e.totalCents)}` : ''}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </td>
              <td className="tabular py-2 pr-4 text-right align-top">{l.baseCents !== undefined ? formatEuros(l.baseCents) : '—'}</td>
              <td className="tabular py-2 text-right align-top">{l.monthlyCents !== undefined ? formatEuros(l.monthlyCents) : '—'}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-line-strong text-sm">
          {quote.discount ? (
            <tr>
              <th scope="row" colSpan={2} className="py-1 pr-4 text-right font-normal text-mist">Descompte ({quote.discount.percent} %)</th>
              <td className="tabular py-1 text-right">−{formatEuros(quote.discount.cents)}</td>
            </tr>
          ) : null}
          {quote.netCents !== undefined ? (
            <tr>
              <th scope="row" colSpan={2} className="py-1 pr-4 text-right font-semibold">Total mensual sense IVA</th>
              <td className="tabular py-1 text-right font-semibold">{formatEuros(quote.netCents)}</td>
            </tr>
          ) : null}
          {quote.vatCents !== undefined ? (
            <tr>
              <th scope="row" colSpan={2} className="py-1 pr-4 text-right font-normal text-mist">
                IVA{quote.vatRate !== undefined ? ` (${Math.round(quote.vatRate * 1000) / 10} %)` : ''}
              </th>
              <td className="tabular py-1 text-right text-mist">{formatEuros(quote.vatCents)}</td>
            </tr>
          ) : null}
          {quote.totalCents !== undefined ? (
            <tr>
              <th scope="row" colSpan={2} className="py-1 pr-4 text-right font-normal text-mist">Total amb IVA</th>
              <td className="tabular py-1 text-right text-mist">{formatEuros(quote.totalCents)}</td>
            </tr>
          ) : null}
        </tfoot>
      </table>
      {quote.indicative ? <p className="mt-2 text-xs text-warning">Import orientatiu: inclou preus «des de» o serveis amb pressupost a mida.</p> : null}
      {quote.minTermMonths ? <p className="mt-1 text-xs text-mist-600">Permanència mínima: {quote.minTermMonths} mesos.</p> : null}
    </div>
  );
}

/** GET filter bar. Pure HTML form: works without JavaScript and keeps filters in the URL. */
export function FilterBar({ children, resetHref }: { children: ReactNode; resetHref: string }) {
  return (
    <form method="get" className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-[rgb(10_26_58/0.08)] bg-white/80 p-4 shadow-[0_1px_2px_rgb(0_40_100/0.05)] backdrop-blur-sm" aria-label="Filtres">
      {children}
      <button type="submit" className={buttonClass('primary')}>
        Filtra
      </button>
      <Link href={resetHref} className="inline-flex min-h-10 items-center rounded-full px-3 text-sm text-ink-soft hover:bg-sky-50 hover:text-ink">
        Treu els filtres
      </Link>
    </form>
  );
}

export function FilterSelect({
  label,
  name,
  value,
  options,
  allLabel = 'Tots',
}: {
  label: string;
  name: string;
  value: string | undefined;
  options: { value: string; label: string }[];
  allLabel?: string;
}) {
  return (
    <label className="block min-w-40">
      <span className="mb-1.5 block text-xs font-medium text-ink-soft">{label}</span>
      <select name={name} defaultValue={value ?? ''} className={inputClass}>
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="flex items-center gap-2">
      <div role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} className="h-2 w-24 overflow-hidden rounded-full bg-sky-100 ring-1 ring-[rgb(10_26_58/0.06)] ring-inset">
        <div className="h-full rounded-full bg-[linear-gradient(90deg,#31c8ff,#0070e0)]" style={{ width: `${v}%` }} />
      </div>
      <span className="tabular text-xs text-mist">{v} %</span>
    </div>
  );
}

export function TextLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cx('font-medium text-ink underline decoration-sky-300 decoration-2 underline-offset-[3px] transition-colors hover:text-electric-ink hover:decoration-electric', className)}>
      {children}
    </Link>
  );
}

