import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Badge, buttonClass, PageHeader, Panel } from '@/components/admin/ui';
import { ActionForm } from '@/components/admin/crm/action-form';
import { DescriptionList, QuoteTable, TextLink } from '@/components/admin/crm/bits';
import { requireStaff } from '@/lib/admin-guard';
import { sendProposalAction } from '@/lib/crm/actions/proposals';
import { formatDate, formatDateTime } from '@/lib/crm/format';
import { channelLabel, proposalEventLabel, proposalStatusLabel, proposalStatusTone } from '@/lib/crm/labels';
import { getProposalDetail, leadDisplayName, resolveNames } from '@/lib/crm/queries';
import { parseQuoteSnapshot } from '@/lib/crm/quote';
import type { Channel } from '@/lib/crm/types';
import { formatEuros } from '@/lib/pricing/engine';

export const metadata: Metadata = { title: 'Proposta' };

function eventDetail(meta: unknown) {
  if (!meta || typeof meta !== 'object') return null;
  const m = meta as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof m.channel === 'string') parts.push(`per ${channelLabel[m.channel as Channel] ?? m.channel}`);
  if (typeof m.text === 'string') parts.push(`«${m.text}»`);
  if (typeof m.reason === 'string') parts.push(m.reason);
  return parts.length ? parts.join(' · ') : null;
}

export default async function ProposalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireStaff();
  const { id } = await params;
  const detail = await getProposalDetail(id);
  if (!detail) notFound();
  const { proposal: p, events, lead } = detail;
  const names = await resolveNames({ clients: [p.client_id] });
  const snapshot = parseQuoteSnapshot(p.quote);
  // Public page follows the proposal's language (next-intl: Catalan without prefix, Spanish under /es).
  const publicPath = p.locale === 'es' ? `/es/propuesta/${p.public_token}` : `/proposta/${p.public_token}`;
  const pdfPath = `/api/proposals/${p.public_token}/pdf`;
  const closed = p.status === 'accepted' || p.status === 'rejected' || p.status === 'expired';

  return (
    <>
      <p className="mb-2 text-sm">
        <TextLink href="/admin/propostes">Propostes</TextLink>
      </p>
      <PageHeader
        title={`${p.number} · ${p.title}`}
        description={p.summary ?? undefined}
        actions={
          <>
            <a href={publicPath} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}>
              Obre l’enllaç públic<span className="sr-only"> (s’obre en una pestanya nova)</span>
            </a>
            <a href={pdfPath} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}>
              Descarrega el PDF<span className="sr-only"> (s’obre en una pestanya nova)</span>
            </a>
          </>
        }
      />
      <p className="mb-6">
        <Badge tone={proposalStatusTone[p.status]}>Estat: {proposalStatusLabel[p.status]}</Badge>
      </p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Línies de la proposta">
            {snapshot ? (
              <QuoteTable quote={snapshot} caption="Línies de la proposta" />
            ) : (
              <p className="text-sm text-mist">El pressupost desat no té un format reconegut.</p>
            )}
            <p className="mt-3 text-xs text-mist-600">
              Pressupost desat en crear la proposta (catàleg {p.catalog_version}). Total mensual registrat: {formatEuros(p.monthly_net_cents)} sense IVA.
            </p>
          </Panel>

          <Panel title="Historial">
            {events.length === 0 ? (
              <p className="text-sm text-mist">Sense esdeveniments.</p>
            ) : (
              <ol className="space-y-3">
                {events.map((e) => (
                  <li key={e.id} className="border-l-2 border-line-strong pl-4 text-sm">
                    <p className="text-xs text-mist">
                      <time dateTime={e.created_at}>{formatDateTime(e.created_at)}</time>
                    </p>
                    <p>
                      <span className="font-medium">{proposalEventLabel[e.type] ?? e.type}</span>
                      {eventDetail(e.meta) ? <span className="text-mist"> · {eventDetail(e.meta)}</span> : null}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Detalls">
            <DescriptionList
              items={[
                { label: 'Contacte', value: lead ? <TextLink href={`/admin/leads/${lead.id}`}>{leadDisplayName(lead)}</TextLink> : null },
                { label: 'Client', value: p.client_id ? <TextLink href={`/admin/clients/${p.client_id}`}>{names.clients.get(p.client_id) ?? 'Client'}</TextLink> : null },
                { label: 'Idioma', value: p.locale === 'es' ? 'Castellà' : 'Català' },
                { label: 'Permanència', value: p.min_term_months ? `${p.min_term_months} mesos` : 'Sense permanència' },
                { label: 'Vàlida fins', value: formatDate(p.valid_until) },
                { label: 'Creada', value: formatDateTime(p.created_at) },
                { label: 'Enviada', value: formatDateTime(p.sent_at) },
                { label: 'Primera visita', value: formatDateTime(p.first_viewed_at) },
                { label: 'Acceptada', value: p.accepted_at ? `${formatDateTime(p.accepted_at)} per ${p.accepted_name ?? '—'} (${p.accepted_tax_id ?? 'sense NIF'})` : null },
                { label: 'Rebutjada', value: p.rejected_at ? formatDateTime(p.rejected_at) : null },
                { label: 'Enllaç públic', value: <code className="break-all text-xs">{publicPath}</code> },
              ]}
            />
          </Panel>

          <Panel title="Enviar">
            {closed ? (
              <p className="text-sm text-mist">Aquesta proposta està tancada ({proposalStatusLabel[p.status].toLowerCase()}): no es pot tornar a enviar.</p>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-mist">
                  L’enviament respecta els interruptors d’automatització i els consentiments del contacte. El resultat pot ser «enviada», «bloquejada» o «simulació».
                </p>
                <ActionForm action={sendProposalAction} submitLabel="Envia per correu" pendingLabel="Enviant…" disabled={ctx.demo}>
                  <input type="hidden" name="proposalId" value={p.id} />
                  <input type="hidden" name="channel" value="email" />
                </ActionForm>
                <ActionForm action={sendProposalAction} submitLabel="Envia per WhatsApp" pendingLabel="Enviant…" variant="secondary" disabled={ctx.demo}>
                  <input type="hidden" name="proposalId" value={p.id} />
                  <input type="hidden" name="channel" value="whatsapp" />
                </ActionForm>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
