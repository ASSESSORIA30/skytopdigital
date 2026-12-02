import type { Metadata } from 'next';
import Link from 'next/link';
import { requireStaff } from '@/lib/admin-guard';
import { formatEuros } from '@/lib/pricing/engine';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { demoExpenses, demoInvoices, type AdminExpense } from '@/lib/demo/finance';
import { Badge, Button, EmptyState, PageHeader, Panel, Stat, Table } from '@/components/admin/ui';
import { fetchInvoices, fmtDate, lastMonths, monthKey, monthLabel } from '../facturacio/_lib/shared';
import { deleteExpense } from './actions';
import { ExpenseForm } from './expense-form';

export const metadata: Metadata = { title: 'Ingressos i despeses' };

export default async function FinancesPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string }> }) {
  const ctx = await requireStaff({ adminOnly: true });
  const db = ctx.demo ? null : await createSupabaseServerClient();
  const months = lastMonths(12);
  const since = `${months[months.length - 1]}-01`;
  const [invoices, expenses] = db
    ? await Promise.all([
        fetchInvoices(db),
        db.from('expenses').select('id, date, category, vendor, description, net_cents, vat_cents, recurring').gte('date', since).order('date', { ascending: false }).limit(2000).then((r) => (r.data ?? []) as AdminExpense[]),
      ])
    : [demoInvoices, demoExpenses];
  const { edit, saved } = await searchParams;
  const editing = edit ? expenses.find((e) => e.id === edit) : undefined;

  // Income = net amount of invoices actually paid, by payment month.
  const paid = invoices.filter((i) => i.status === 'paid' && i.paid_at);
  const rows = months.map((m) => {
    const income = paid.filter((i) => monthKey(i.paid_at!) === m).reduce((s, i) => s + i.net_cents, 0);
    const spent = expenses.filter((e) => monthKey(e.date) === m).reduce((s, e) => s + e.net_cents, 0);
    return { month: m, income, spent, result: income - spent };
  });
  const totals = rows.reduce((a, r) => ({ income: a.income + r.income, spent: a.spent + r.spent }), { income: 0, spent: 0 });
  const categories = [...new Set(expenses.map((e) => e.category))].sort();
  const recurring = expenses.filter((e) => e.recurring && monthKey(e.date) === months[0]).reduce((s, e) => s + e.net_cents, 0);

  return (
    <>
      <PageHeader title="Ingressos i despeses" description="Ingressos de factures cobrades i despeses registrades. Tots els imports sense IVA." />
      {saved ? <p role="status" className="mb-6 rounded-md border border-success/50 px-4 py-2 text-sm text-success">Despesa actualitzada.</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Ingressos (12 mesos)" value={formatEuros(totals.income)} hint="Factures cobrades, sense IVA" />
        <Stat label="Despeses (12 mesos)" value={formatEuros(totals.spent)} hint="Sense IVA" />
        <Stat label="Resultat (12 mesos)" value={formatEuros(totals.income - totals.spent)} />
        <Stat label="Despeses recurrents aquest mes" value={formatEuros(recurring)} hint="Sense IVA" />
      </div>

      <h2 className="mt-10 mb-3 text-lg font-semibold">Resum mensual</h2>
      <Table head={['Mes', 'Ingressos', 'Despeses', 'Resultat']}>
        {rows.map((r) => (
          <tr key={r.month}>
            <td className="px-4 py-3 capitalize">{monthLabel(r.month)}</td>
            <td className="tabular px-4 py-3">{formatEuros(r.income)}</td>
            <td className="tabular px-4 py-3">{formatEuros(r.spent)}</td>
            <td className={`tabular px-4 py-3 ${r.result < 0 ? 'text-danger' : ''}`}>{formatEuros(r.result)}</td>
          </tr>
        ))}
      </Table>

      <div className="mt-10 grid gap-6 xl:grid-cols-[24rem_1fr]">
        <Panel title={editing ? 'Editar despesa' : 'Nova despesa'}>
          <ExpenseForm expense={editing} categories={categories} disabled={ctx.demo} />
        </Panel>
        <div>
          <h2 className="mb-3 text-lg font-semibold">Despeses (12 mesos)</h2>
          {!expenses.length ? (
            <EmptyState title="Encara no hi ha despeses registrades" />
          ) : (
            <Table head={['Data', 'Categoria', 'Proveïdor', 'Descripció', 'Import', 'IVA', 'Accions']}>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3">{fmtDate(e.date)}</td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap gap-1">{e.category}{e.recurring ? <Badge tone="info">Recurrent</Badge> : null}</span>
                  </td>
                  <td className="px-4 py-3">{e.vendor ?? '—'}</td>
                  <td className="px-4 py-3 text-mist">{e.description ?? '—'}</td>
                  <td className="tabular px-4 py-3">{formatEuros(e.net_cents)}</td>
                  <td className="tabular px-4 py-3">{formatEuros(e.vat_cents)}</td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/finances?edit=${e.id}`} className="inline-flex min-h-6 items-center text-electric-ink underline underline-offset-4">
                        Editar<span className="sr-only"> la despesa del {fmtDate(e.date)}</span>
                      </Link>
                      {!ctx.demo ? (
                        <form action={deleteExpense}>
                          <input type="hidden" name="id" value={e.id} />
                          <Button type="submit" variant="ghost" className="min-h-6 px-1 text-danger">
                            Eliminar<span className="sr-only"> la despesa del {fmtDate(e.date)}</span>
                          </Button>
                        </form>
                      ) : null}
                    </span>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </div>
      </div>
    </>
  );
}
