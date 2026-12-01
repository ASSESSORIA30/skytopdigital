import type { Metadata } from 'next';
import { Badge, EmptyState, PageHeader, Table } from '@/components/admin/ui';
import { FilterBar, FilterSelect, Money, TextLink, VatNote } from '@/components/admin/crm/bits';
import { requireStaff } from '@/lib/admin-guard';
import { formatDate } from '@/lib/crm/format';
import { proposalStatusLabel, proposalStatusTone } from '@/lib/crm/labels';
import { listProposals, resolveNames } from '@/lib/crm/queries';
import { PROPOSAL_STATUSES, type ProposalStatus } from '@/lib/crm/types';
import { formatEuros } from '@/lib/pricing/engine';

export const metadata: Metadata = { title: 'Propostes' };

export default async function ProposalsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff();
  const sp = await searchParams;
  const raw = typeof sp.estat === 'string' ? sp.estat : undefined;
  const status = PROPOSAL_STATUSES.includes(raw as ProposalStatus) ? (raw as ProposalStatus) : undefined;
  const proposals = await listProposals({ status });
  const names = await resolveNames({ leads: proposals.map((p) => p.lead_id), clients: proposals.map((p) => p.client_id) });
  const open = proposals.filter((p) => p.status === 'sent' || p.status === 'viewed');

  return (
    <>
      <PageHeader
        title="Propostes"
        description="Propostes generades des de la fitxa de cada client potencial. Els imports provenen del pressupost desat a cada proposta."
      />
      <FilterBar resetHref="/admin/propostes">
        <FilterSelect label="Estat" name="estat" value={status} options={PROPOSAL_STATUSES.map((s) => ({ value: s, label: proposalStatusLabel[s] }))} />
      </FilterBar>

      {proposals.length === 0 ? (
        <EmptyState title="No hi ha propostes">
          {status ? 'Cap proposta en aquest estat.' : 'Genera’n una des de la fitxa d’un client potencial amb «Genera proposta».'}
        </EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-mist">
            {open.length} obertes per valor de {formatEuros(open.reduce((s, p) => s + p.monthly_net_cents, 0))}/mes sense IVA.
          </p>
          <Table head={['Número', 'Títol', 'Contacte o client', 'Estat', 'Mensual', 'Permanència', 'Enviada', 'Vàlida fins']}>
            {proposals.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <TextLink href={`/admin/propostes/${p.id}`}>{p.number}</TextLink>
                </td>
                <td className="px-4 py-3">{p.title}</td>
                <td className="px-4 py-3">
                  {p.client_id ? (
                    <TextLink href={`/admin/clients/${p.client_id}`}>{names.clients.get(p.client_id) ?? 'Client'}</TextLink>
                  ) : p.lead_id ? (
                    <TextLink href={`/admin/leads/${p.lead_id}`}>{names.leads.get(p.lead_id) ?? 'Contacte'}</TextLink>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={proposalStatusTone[p.status]}>{proposalStatusLabel[p.status]}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Money cents={p.monthly_net_cents} />
                </td>
                <td className="tabular px-4 py-3">{p.min_term_months ? `${p.min_term_months} mesos` : 'Sense permanència'}</td>
                <td className="px-4 py-3">{formatDate(p.sent_at)}</td>
                <td className="px-4 py-3">{formatDate(p.valid_until)}</td>
              </tr>
            ))}
          </Table>
          <VatNote />
        </>
      )}
    </>
  );
}
