import type { Metadata } from 'next';
import { Badge, EmptyState, PageHeader, Table } from '@/components/admin/ui';
import { FilterBar, FilterSelect, Money, TextLink, VatNote } from '@/components/admin/crm/bits';
import { requireStaff } from '@/lib/admin-guard';
import { formatDate } from '@/lib/crm/format';
import { listClients } from '@/lib/crm/queries';
import { formatEuros } from '@/lib/pricing/engine';

export const metadata: Metadata = { title: 'Clients actius' };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff();
  const sp = await searchParams;
  const show = sp.mostra === 'tots' ? 'tots' : 'actius';
  const all = await listClients();
  const clients = show === 'tots' ? all : all.filter((c) => c.isActive);
  const mrr = clients.reduce((s, c) => s + c.mrrCents, 0);

  return (
    <>
      <PageHeader title="Clients actius" description="Clients amb un contracte signat o una subscripció activa." />
      <FilterBar resetHref="/admin/clients">
        <FilterSelect
          label="Mostra"
          name="mostra"
          value={show === 'tots' ? 'tots' : undefined}
          allLabel="Només clients actius"
          options={[{ value: 'tots', label: 'Tots els clients' }]}
        />
      </FilterBar>

      {clients.length === 0 ? (
        <EmptyState title={show === 'tots' ? 'Encara no hi ha clients' : 'Encara no hi ha clients actius'}>
          Els clients es creen quan una proposta s’accepta i es contracta.
        </EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-mist">
            {clients.length} clients · {formatEuros(mrr)}/mes en subscripcions actives (sense IVA).
          </p>
          <Table head={['Client', 'Estat', 'Quota mensual', 'Contractes vigents', 'Projectes oberts', 'Sol·licituds obertes', 'Alta']}>
            {clients.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <TextLink href={`/admin/clients/${c.id}`}>{c.name}</TextLink>
                  {c.email ? <p className="text-xs text-mist">{c.email}</p> : null}
                </td>
                <td className="px-4 py-3">{c.isActive ? <Badge tone="success">Actiu</Badge> : <Badge>Sense servei actiu</Badge>}</td>
                <td className="px-4 py-3">
                  <Money cents={c.mrrCents} />
                </td>
                <td className="tabular px-4 py-3">{c.activeContracts}</td>
                <td className="tabular px-4 py-3">{c.openProjects}</td>
                <td className="tabular px-4 py-3">{c.openTickets}</td>
                <td className="px-4 py-3">{formatDate(c.created_at)}</td>
              </tr>
            ))}
          </Table>
          <VatNote>Quota mensual de les subscripcions actives, sense IVA.</VatNote>
        </>
      )}
    </>
  );
}
