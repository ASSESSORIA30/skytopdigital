import type { Metadata } from 'next';
import { requireStaff } from '@/lib/admin-guard';
import { formatEuros } from '@/lib/pricing/engine';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { demoInvoices, demoSubscriptions } from '@/lib/demo/finance';
import { Badge, EmptyState, PageHeader, Panel, Stat, Table } from '@/components/admin/ui';
import { fetchInvoices, fetchSubscriptions, fmtDate, INV_LABEL, lastMonths, monthKey, monthLabel, MRR_STATUSES } from './_lib/shared';

export const metadata: Metadata = { title: 'Facturació' };

const TONE = { paid: 'success', open: 'warning', uncollectible: 'danger', void: 'neutral', draft: 'neutral' } as const;

export default async function BillingPage() {
  const ctx = await requireStaff();
  const db = ctx.demo ? null : await createSupabaseServerClient();
  const months = lastMonths(12);
  const since = `${months[months.length - 1]}-01T00:00:00Z`;
  const [invoices, subs] = db ? await Promise.all([fetchInvoices(db, since), fetchSubscriptions(db)]) : [demoInvoices, demoSubscriptions];

  const pending = invoices.filter((i) => i.status === 'open' || i.status === 'uncollectible');
  const mrr = subs.filter((s) => MRR_STATUSES.has(s.status)).reduce((sum, s) => sum + s.monthly_net_cents, 0);
  const thisMonth = months[0]!;
  const summary = months.map((m) => {
    const rows = invoices.filter((i) => i.issued_at && monthKey(i.issued_at) === m && i.status !== 'void');
    return {
      month: m,
      count: rows.length,
      net: rows.reduce((s, i) => s + i.net_cents, 0),
      paid: rows.filter((i) => i.status === 'paid').reduce((s, i) => s + i.net_cents, 0),
      pending: rows.filter((i) => i.status === 'open' || i.status === 'uncollectible').reduce((s, i) => s + i.net_cents, 0),
    };
  });
  const current = summary[0]!;

  return (
    <>
      <PageHeader title="Facturació" description="Factures emeses (sincronitzades des de Stripe), cobraments pendents i resum mensual." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Facturació recurrent prevista" value={formatEuros(mrr)} hint="Per mes, sense IVA" />
        <Stat label={`Facturat ${monthLabel(thisMonth)}`} value={formatEuros(current.net)} hint="Sense IVA" />
        <Stat label="Cobrat aquest mes" value={formatEuros(current.paid)} hint="Sense IVA" />
        <Stat label="Pendent de cobrament" value={formatEuros(pending.reduce((s, i) => s + i.total_cents, 0))} hint={`${pending.length} factures · IVA inclòs`} />
      </div>

      <Panel title="Pagaments pendents" className="mt-6">
        {pending.length ? (
          <ul className="divide-y divide-line">
            {pending.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>{i.client_name} · {i.number ?? '—'} · emesa el {fmtDate(i.issued_at)}</span>
                <span className="flex items-center gap-2">
                  <span className="tabular">{formatEuros(i.total_cents)} (IVA inclòs)</span>
                  <Badge tone={TONE[i.status]}>{INV_LABEL[i.status]}</Badge>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-mist">No hi ha factures pendents.</p>
        )}
      </Panel>

      <h2 className="mt-10 mb-3 text-lg font-semibold">Resum mensual (12 mesos)</h2>
      <Table head={['Mes', 'Factures', 'Facturat (sense IVA)', 'Cobrat (sense IVA)', 'Pendent (sense IVA)']}>
        {summary.map((r) => (
          <tr key={r.month}>
            <td className="px-4 py-3 capitalize">{monthLabel(r.month)}</td>
            <td className="tabular px-4 py-3">{r.count}</td>
            <td className="tabular px-4 py-3">{formatEuros(r.net)}</td>
            <td className="tabular px-4 py-3">{formatEuros(r.paid)}</td>
            <td className="tabular px-4 py-3">{formatEuros(r.pending)}</td>
          </tr>
        ))}
      </Table>

      <h2 className="mt-10 mb-3 text-lg font-semibold">Factures</h2>
      {!invoices.length ? (
        <EmptyState title="Encara no hi ha factures">Es creen automàticament quan Stripe (mode de proves) emet una factura.</EmptyState>
      ) : (
        <Table head={['Número', 'Client', 'Data', 'Base', 'IVA', 'Total', 'Estat', 'Enllaç']}>
          {invoices.map((i) => (
            <tr key={i.id}>
              <td className="px-4 py-3">{i.number ?? '—'}</td>
              <td className="px-4 py-3">{i.client_name}</td>
              <td className="px-4 py-3">{fmtDate(i.issued_at)}</td>
              <td className="tabular px-4 py-3">{formatEuros(i.net_cents)}</td>
              <td className="tabular px-4 py-3">{formatEuros(i.vat_cents)}</td>
              <td className="tabular px-4 py-3">{formatEuros(i.total_cents)}</td>
              <td className="px-4 py-3">
                <span className="flex flex-wrap gap-1">
                  <Badge tone={TONE[i.status]}>{INV_LABEL[i.status]}</Badge>
                  {i.livemode ? <Badge tone="danger">Mode real</Badge> : null}
                </span>
              </td>
              <td className="px-4 py-3">
                {i.hosted_url ? (
                  <a href={i.hosted_url} target="_blank" rel="noopener noreferrer" className="text-electric-ink underline underline-offset-4">
                    Stripe<span className="sr-only"> (factura {i.number}, s’obre en una pestanya nova)</span>
                  </a>
                ) : '—'}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
