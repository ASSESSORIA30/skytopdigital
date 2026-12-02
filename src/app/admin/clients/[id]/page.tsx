import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Badge, PageHeader, Panel, Table } from '@/components/admin/ui';
import { DescriptionList, Money, Progress, TextLink, VatNote } from '@/components/admin/crm/bits';
import { CommTimeline, TaskCreateForm } from '@/components/admin/crm/shared';
import { requireStaff } from '@/lib/admin-guard';
import { addMonths, formatBytes, formatDate } from '@/lib/crm/format';
import {
  contractStatusLabel,
  contractStatusTone,
  documentKindLabel,
  projectStatusLabel,
  projectStatusTone,
  stageLabel,
  subscriptionStatusLabel,
  subscriptionStatusTone,
  ticketStatusLabel,
  ticketTypeLabel,
} from '@/lib/crm/labels';
import { getClientDetail, leadDisplayName, listStaff, resolveNames } from '@/lib/crm/queries';

export const metadata: Metadata = { title: 'Fitxa de client' };

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireStaff();
  const { id } = await params;
  const [detail, staff] = await Promise.all([getClientDetail(id), listStaff()]);
  if (!detail) notFound();
  const { client, contracts, subscriptions, projects, tickets, documents, communications, leads } = detail;
  const names = await resolveNames({ clients: [client.id] });
  const mrr = subscriptions.filter((s) => s.status === 'active').reduce((sum, s) => sum + s.monthly_net_cents, 0);

  return (
    <>
      <p className="mb-2 text-sm">
        <TextLink href="/admin/clients">Clients</TextLink>
      </p>
      <PageHeader title={client.name} description={client.legal_name && client.legal_name !== client.name ? client.legal_name : undefined} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Contractes">
            {contracts.length === 0 ? (
              <p className="text-sm text-mist">Sense contractes.</p>
            ) : (
              <Table head={['Contracte', 'Estat', 'Inici', 'Permanència fins', 'Mensual']}>
                {contracts.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3">{c.title}</td>
                    <td className="px-4 py-3">
                      <Badge tone={contractStatusTone[c.status]}>{contractStatusLabel[c.status]}</Badge>
                    </td>
                    <td className="px-4 py-3">{formatDate(c.start_date)}</td>
                    <td className="px-4 py-3">{c.min_term_months ? formatDate(addMonths(c.start_date, c.min_term_months)) : 'Sense permanència'}</td>
                    <td className="px-4 py-3">
                      <Money cents={c.monthly_net_cents} />
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Panel>

          <Panel title="Subscripcions">
            {subscriptions.length === 0 ? (
              <p className="text-sm text-mist">Sense subscripcions.</p>
            ) : (
              <>
                <Table head={['Estat', 'Mensual', 'Període actual fins', 'Mode']}>
                  {subscriptions.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3">
                        <Badge tone={subscriptionStatusTone[s.status]}>{subscriptionStatusLabel[s.status]}</Badge>
                        {s.cancel_at ? <p className="mt-1 text-xs text-warning">Es cancel·la el {formatDate(s.cancel_at)}</p> : null}
                      </td>
                      <td className="px-4 py-3">
                        <Money cents={s.monthly_net_cents} />
                      </td>
                      <td className="px-4 py-3">{formatDate(s.current_period_end)}</td>
                      <td className="px-4 py-3">{s.livemode ? 'Real' : 'Proves'}</td>
                    </tr>
                  ))}
                </Table>
                <VatNote>Quota activa total: {<Money cents={mrr} />} sense IVA.</VatNote>
              </>
            )}
          </Panel>

          <Panel title="Projectes">
            {projects.length === 0 ? (
              <p className="text-sm text-mist">Sense projectes.</p>
            ) : (
              <ul className="divide-y divide-line">
                {projects.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <TextLink href={`/admin/projectes/${p.id}`}>{p.name}</TextLink>
                      <p className="text-xs text-mist">
                        {p.service} · entrega {formatDate(p.due_date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={projectStatusTone[p.status]}>{projectStatusLabel[p.status]}</Badge>
                      <Progress value={p.progress} label={`Progrés de ${p.name}`} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Sol·licituds i incidències" actions={<TextLink href="/admin/incidencies">Totes</TextLink>}>
            {tickets.length === 0 ? (
              <p className="text-sm text-mist">Sense sol·licituds.</p>
            ) : (
              <Table head={['Títol', 'Tipus', 'Estat', 'Data']}>
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3">{t.title}</td>
                    <td className="px-4 py-3">{ticketTypeLabel[t.type]}</td>
                    <td className="px-4 py-3">
                      <Badge tone={t.status === 'open' ? 'warning' : t.status === 'resolved' || t.status === 'closed' ? 'success' : 'info'}>{ticketStatusLabel[t.status]}</Badge>
                    </td>
                    <td className="px-4 py-3">{formatDate(t.created_at)}</td>
                  </tr>
                ))}
              </Table>
            )}
          </Panel>

          <Panel title="Comunicacions">
            <CommTimeline items={communications} names={names} />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Dades">
            <DescriptionList
              items={[
                { label: 'Raó social', value: client.legal_name },
                { label: 'NIF', value: client.tax_id },
                { label: 'Correu', value: client.email ? <a className="underline underline-offset-2 hover:text-electric-ink" href={`mailto:${client.email}`}>{client.email}</a> : null },
                { label: 'Telèfon', value: client.phone },
                { label: 'Web', value: client.website },
                { label: 'Client des de', value: formatDate(client.created_at) },
                { label: 'Notes', value: client.notes },
              ]}
            />
            {leads.length ? (
              <p className="mt-4 text-sm">
                Origen comercial:{' '}
                {leads.map((l, i) => (
                  <span key={l.id}>
                    {i ? ', ' : ''}
                    <TextLink href={`/admin/leads/${l.id}`}>{leadDisplayName(l)}</TextLink> ({stageLabel[l.stage].toLowerCase()})
                  </span>
                ))}
              </p>
            ) : null}
          </Panel>

          <Panel title="Documents">
            {documents.length === 0 ? (
              <p className="text-sm text-mist">Sense documents.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {documents.map((d) => (
                  <li key={d.id}>
                    {d.url ? (
                      <a href={d.url} className="underline underline-offset-2 hover:text-electric-ink" target="_blank" rel="noopener noreferrer">
                        {d.name}
                        <span className="sr-only"> (s’obre en una pestanya nova)</span>
                      </a>
                    ) : (
                      <span>{d.name}</span>
                    )}
                    <span className="block text-xs text-mist">
                      {documentKindLabel[d.kind] ?? d.kind} · {formatBytes(d.size_bytes)} · {formatDate(d.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {ctx.demo ? <p className="mt-3 text-xs text-mist-600">En mode demostració els documents no es poden descarregar.</p> : null}
          </Panel>

          <Panel title="Nova tasca">
            <TaskCreateForm staff={staff} demo={ctx.demo} clientId={client.id} />
          </Panel>
        </div>
      </div>
    </>
  );
}
