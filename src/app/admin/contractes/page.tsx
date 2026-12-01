import type { Metadata } from 'next';
import { Badge, EmptyState, PageHeader, Table } from '@/components/admin/ui';
import { FilterBar, FilterSelect, Money, TextLink, VatNote } from '@/components/admin/crm/bits';
import { requireStaff } from '@/lib/admin-guard';
import { addMonths, formatDate, isoDay } from '@/lib/crm/format';
import { contractStatusLabel, contractStatusTone } from '@/lib/crm/labels';
import { listContracts, resolveNames } from '@/lib/crm/queries';
import { CONTRACT_STATUSES, type ContractStatus } from '@/lib/crm/types';
import { formatEuros } from '@/lib/pricing/engine';

export const metadata: Metadata = { title: 'Contractes' };

export default async function ContractsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff();
  const sp = await searchParams;
  const raw = typeof sp.estat === 'string' ? sp.estat : undefined;
  const status = CONTRACT_STATUSES.includes(raw as ContractStatus) ? (raw as ContractStatus) : undefined;
  const contracts = await listContracts({ status });
  const names = await resolveNames({ clients: contracts.map((c) => c.client_id) });
  const today = isoDay();
  const live = contracts.filter((c) => c.status === 'active' || c.status === 'signed');

  return (
    <>
      <PageHeader title="Contractes" description="Contractes de tots els clients, amb la data en què acaba la permanència mínima." />
      <FilterBar resetHref="/admin/contractes">
        <FilterSelect label="Estat" name="estat" value={status} options={CONTRACT_STATUSES.map((s) => ({ value: s, label: contractStatusLabel[s] }))} />
      </FilterBar>
      {contracts.length === 0 ? (
        <EmptyState title="No hi ha contractes">{status ? 'Cap contracte en aquest estat.' : 'Els contractes es creen quan una proposta s’accepta.'}</EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-mist">
            {live.length} vigents · {formatEuros(live.reduce((s, c) => s + c.monthly_net_cents, 0))}/mes sense IVA.
          </p>
          <Table head={['Contracte', 'Client', 'Estat', 'Signat', 'Inici', 'Permanència', 'Fi de permanència', 'Mensual']}>
            {contracts.map((c) => {
              const end = addMonths(c.start_date, c.min_term_months);
              return (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    {c.title}
                    {c.proposal_id ? (
                      <p className="text-xs">
                        <TextLink href={`/admin/propostes/${c.proposal_id}`}>Proposta d’origen</TextLink>
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <TextLink href={`/admin/clients/${c.client_id}`}>{names.clients.get(c.client_id) ?? 'Client'}</TextLink>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={contractStatusTone[c.status]}>{contractStatusLabel[c.status]}</Badge>
                  </td>
                  <td className="px-4 py-3">{formatDate(c.signed_at)}</td>
                  <td className="px-4 py-3">{formatDate(c.start_date)}</td>
                  <td className="tabular px-4 py-3">{c.min_term_months ? `${c.min_term_months} mesos` : 'Cap'}</td>
                  <td className="px-4 py-3">
                    {end ? (
                      <>
                        {formatDate(end)}
                        {end < today ? <span className="block text-xs text-mist">Complerta</span> : null}
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Money cents={c.monthly_net_cents} />
                  </td>
                </tr>
              );
            })}
          </Table>
          <VatNote />
        </>
      )}
    </>
  );
}
