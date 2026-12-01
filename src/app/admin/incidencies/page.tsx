import type { Metadata } from 'next';
import Link from 'next/link';
import { requireStaff } from '@/lib/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { demoTickets } from '@/lib/demo/finance';
import { Badge, Button, EmptyState, PageHeader, Stat, Table, inputClass } from '@/components/admin/ui';
import { fmtDate, PRIORITY_LABEL, TICKET_STATUS_LABEL, TICKET_TYPE_LABEL } from '../facturacio/_lib/shared';
import { fetchTickets, PRIORITY_TONE, STATUS_TONE } from './_data';

export const metadata: Metadata = { title: 'Sol·licituds i incidències' };

export default async function TicketsInbox({ searchParams }: { searchParams: Promise<{ status?: string; type?: string }> }) {
  const ctx = await requireStaff();
  const sp = await searchParams;
  const status = sp.status && sp.status in TICKET_STATUS_LABEL ? sp.status : undefined;
  const type = sp.type && sp.type in TICKET_TYPE_LABEL ? sp.type : undefined;
  const db = ctx.demo ? null : await createSupabaseServerClient();
  const all = db ? await fetchTickets(db, { status, type }) : demoTickets.filter((t) => (!status || t.status === status) && (!type || t.type === type));
  const open = all.filter((t) => t.status === 'open' || t.status === 'in_progress');
  const urgent = all.filter((t) => (t.priority === 'urgent' || t.priority === 'high') && t.status !== 'resolved' && t.status !== 'closed');
  const pendingMinutes = open.reduce((s, t) => s + (t.estimated_minutes ?? 0), 0);

  return (
    <>
      <PageHeader title="Sol·licituds i incidències" description="Safata d’entrada de les peticions dels clients: canvis, incidències, consultes i ampliacions." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Obertes o en curs" value={open.length} />
        <Stat label="Prioritat alta o urgent" value={urgent.length} />
        <Stat label="Temps estimat pendent" value={`${Math.round(pendingMinutes / 6) / 10} h`} hint="Suma de les estimacions" />
      </div>

      <form method="get" className="mt-6 flex flex-wrap items-end gap-3" aria-label="Filtres">
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Estat</span>
          <select name="status" defaultValue={status ?? ''} className={`${inputClass} min-h-10`}>
            <option value="">Tots</option>
            {Object.entries(TICKET_STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Tipus</span>
          <select name="type" defaultValue={type ?? ''} className={`${inputClass} min-h-10`}>
            <option value="">Tots</option>
            {Object.entries(TICKET_TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <Button type="submit" variant="secondary">Filtrar</Button>
      </form>

      <div className="mt-6">
        {!all.length ? (
          <EmptyState title="No hi ha sol·licituds amb aquests filtres" />
        ) : (
          <Table head={['Sol·licitud', 'Client', 'Tipus', 'Prioritat', 'Estat', 'Estimació', 'Actualitzada']}>
            {all.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3">
                  <Link href={`/admin/incidencies/${t.id}`} className="text-ice underline-offset-4 hover:underline">{t.title}</Link>
                </td>
                <td className="px-4 py-3">{t.client_name}</td>
                <td className="px-4 py-3">{TICKET_TYPE_LABEL[t.type]}</td>
                <td className="px-4 py-3"><Badge tone={PRIORITY_TONE[t.priority]}>{PRIORITY_LABEL[t.priority]}</Badge></td>
                <td className="px-4 py-3"><Badge tone={STATUS_TONE[t.status]}>{TICKET_STATUS_LABEL[t.status]}</Badge></td>
                <td className="tabular px-4 py-3">{t.estimated_minutes != null ? `${t.estimated_minutes} min` : '—'}</td>
                <td className="px-4 py-3">{fmtDate(t.updated_at, true)}</td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </>
  );
}
