import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Badge, buttonClass, PageHeader, Panel, Table } from '@/components/admin/ui';
import { DescriptionList, JsonDetails, Money, QuoteTable, TextLink, VatNote } from '@/components/admin/crm/bits';
import { AssignForm, LeadAiActions, LostForm, NoteForm, StageForm } from '@/components/admin/crm/lead-forms';
import { CommTimeline, TaskCreateForm, TaskList } from '@/components/admin/crm/shared';
import { requireStaff } from '@/lib/admin-guard';
import { loadCatalog } from '@/lib/catalog/load';
import type { Catalog } from '@/lib/catalog/types';
import { formatDate, formatDateTime } from '@/lib/crm/format';
import { interestLabel, interestTone, proposalStatusLabel, proposalStatusTone, sourceLabel, stageLabel, stageTone } from '@/lib/crm/labels';
import { getLeadDetail, leadDisplayName, listStaff, resolveNames } from '@/lib/crm/queries';
import { quoteInputFromStored } from '@/lib/crm/quote';
import { computeQuote, formatEuros, type Quote, type QuoteIssue } from '@/lib/pricing/engine';

export const metadata: Metadata = { title: 'Fitxa del client potencial' };

function issueText(i: QuoteIssue, catalog: Catalog) {
  const name = (id: string) => catalog.products.find((p) => p.id === id)?.name.ca ?? id;
  switch (i.type) {
    case 'unknown_product':
      return `El producte «${i.productId}» ja no existeix al catàleg.`;
    case 'inactive_product':
      return `«${name(i.productId)}» està desactivat al catàleg.`;
    case 'duplicate':
      return `«${name(i.productId)}» apareix dues vegades.`;
    case 'conflict':
      return `«${name(i.productId)}» no es pot combinar amb «${name(i.with)}».`;
    case 'missing_requirement':
      return `«${name(i.productId)}» necessita ${i.requires.split('|').map(name).join(' o ')}.`;
    case 'above_max':
      return `«${name(i.productId)}» supera el màxim de ${i.max} (${i.unit}): cal pressupost a mida.`;
    case 'invalid_discount':
      return `El codi de descompte ${i.code} no és vàlid o ha caducat.`;
  }
}

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireStaff();
  const { id } = await params;
  const [detail, staff, catalog] = await Promise.all([getLeadDetail(id), listStaff(), loadCatalog()]);
  if (!detail) notFound();
  const { lead, sessions, communications, tasks, proposals } = detail;
  const names = await resolveNames({ leads: [lead.id] });

  // Fresh quote: recomputed with the current catalog from what the lead (or the configurator) stored.
  const storedQuote = lead.quote ?? sessions.find((s) => s.quote)?.quote ?? null;
  const input = quoteInputFromStored(storedQuote, catalog);
  let quote: Quote | null = null;
  let quoteError: string | null = null;
  if (input) {
    try {
      quote = computeQuote(input, catalog);
    } catch (e) {
      quoteError = e instanceof Error ? e.message : 'No s’ha pogut recalcular.';
    }
  }
  const assignee = lead.assigned_to ? staff.find((s) => s.id === lead.assigned_to)?.full_name ?? 'Responsable' : 'Sense assignar';

  return (
    <>
      <p className="mb-2 text-sm">
        <TextLink href="/admin/leads">Clients potencials</TextLink>
      </p>
      <PageHeader
        title={leadDisplayName(lead)}
        description={`${lead.sector ?? 'Sector no indicat'} · font: ${sourceLabel(lead.source)} · alta ${formatDateTime(lead.created_at)}`}
        actions={
          <>
            <a href={`mailto:${lead.email}`} className={buttonClass('secondary')}>
              Escriu un correu
            </a>
            {lead.phone ? (
              <a href={`tel:${lead.phone.replace(/\s/g, '')}`} className={buttonClass('secondary')}>
                Truca
              </a>
            ) : null}
          </>
        }
      />
      <div className="mb-6 flex flex-wrap gap-2">
        <Badge tone={stageTone[lead.stage]}>Etapa: {stageLabel[lead.stage]}</Badge>
        <Badge tone={interestTone[lead.interest ?? 'unknown']}>Interès: {interestLabel[lead.interest ?? 'unknown']}</Badge>
        {lead.needs_human ? <Badge tone="warning">Demana una persona</Badge> : null}
        {lead.client_id ? (
          <TextLink href={`/admin/clients/${lead.client_id}`} className="text-sm">
            Fitxa de client
          </TextLink>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Contacte">
            <DescriptionList
              items={[
                { label: 'Nom', value: lead.contact_name },
                { label: 'Empresa', value: lead.company },
                { label: 'Correu', value: <a className="underline underline-offset-2 hover:text-electric-ink" href={`mailto:${lead.email}`}>{lead.email}</a> },
                { label: 'Telèfon', value: lead.phone },
                { label: 'Web', value: lead.website },
                { label: 'Idioma', value: lead.locale === 'es' ? 'Castellà' : 'Català' },
                { label: 'Responsable', value: assignee },
                { label: 'Pròxima acció', value: lead.next_action_at ? formatDateTime(lead.next_action_at) : null },
              ]}
            />
          </Panel>

          <Panel title="Necessitats">
            <JsonDetails value={lead.needs} empty="No ha indicat necessitats." />
            {lead.budget_monthly_cents !== null ? (
              <p className="mt-3 text-sm">
                Pressupost indicat: <Money cents={lead.budget_monthly_cents} /> <span className="text-mist">(sense IVA)</span>
              </p>
            ) : null}
          </Panel>

          <Panel title="Respostes del configurador">
            {sessions.length === 0 ? (
              <p className="text-sm text-mist">No ha fet servir el configurador.</p>
            ) : (
              <div className="space-y-6">
                {sessions.map((s) => (
                  <div key={s.id}>
                    <p className="mb-2 text-xs text-mist">Sessió del {formatDateTime(s.created_at)}</p>
                    <JsonDetails value={s.answers} empty="Sense respostes." />
                    {s.website_analysis ? (
                      <details className="mt-3">
                        <summary className="cursor-pointer text-sm text-mist hover:text-ice">Anàlisi de la web actual</summary>
                        <div className="mt-2">
                          <JsonDetails value={s.website_analysis} />
                        </div>
                      </details>
                    ) : null}
                    {s.recommendation ? (
                      <details className="mt-3">
                        <summary className="cursor-pointer text-sm text-mist hover:text-ice">Recomanació mostrada</summary>
                        <div className="mt-2">
                          <JsonDetails value={s.recommendation} />
                        </div>
                      </details>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Pressupost recalculat amb les tarifes vigents">
            {quote ? (
              <>
                <QuoteTable quote={quote} caption="Pressupost recalculat" />
                {quote.issues.length ? (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-warning">
                    {quote.issues.map((i, n) => (
                      <li key={n}>{issueText(i, catalog)}</li>
                    ))}
                  </ul>
                ) : null}
                {quote.suggestions.map((s) => (
                  <p key={s.productId} className="mt-2 text-sm text-electric-ink">
                    Suggeriment: {catalog.products.find((p) => p.id === s.productId)?.name.ca ?? s.productId} estalviaria {formatEuros(s.savingCents)}/mes (sense IVA).
                  </p>
                ))}
                <p className="mt-2 text-xs text-mist-600">
                  Catàleg {quote.catalogVersion}.
                  {lead.monthly_estimate_cents !== null && lead.monthly_estimate_cents !== quote.netCents
                    ? ` L’estimació que es va mostrar era de ${formatEuros(lead.monthly_estimate_cents)}/mes; les tarifes han canviat des de llavors.`
                    : ''}
                </p>
              </>
            ) : (
              <p className="text-sm text-mist">{quoteError ?? 'No hi ha cap selecció de serveis per calcular. Genera una proposta per definir-la.'}</p>
            )}
          </Panel>

          <Panel title="Comunicacions">
            <div className="mb-6">
              <NoteForm leadId={lead.id} demo={ctx.demo} />
            </div>
            <CommTimeline items={communications} names={names} />
          </Panel>

          <Panel title="Propostes">
            {proposals.length === 0 ? (
              <p className="text-sm text-mist">Encara no té cap proposta.</p>
            ) : (
              <>
                <Table head={['Número', 'Títol', 'Estat', 'Mensual', 'Vàlida fins']}>
                  {proposals.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3">
                        <TextLink href={`/admin/propostes/${p.id}`}>{p.number}</TextLink>
                      </td>
                      <td className="px-4 py-3">{p.title}</td>
                      <td className="px-4 py-3">
                        <Badge tone={proposalStatusTone[p.status]}>{proposalStatusLabel[p.status]}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Money cents={p.monthly_net_cents} />
                      </td>
                      <td className="px-4 py-3">{formatDate(p.valid_until)}</td>
                    </tr>
                  ))}
                </Table>
                <VatNote />
              </>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Pipeline">
            <div className="space-y-6">
              <StageForm lead={lead} demo={ctx.demo} />
              <AssignForm lead={lead} staff={staff} demo={ctx.demo} />
              {lead.stage === 'lost' ? (
                <p className="text-sm text-danger">Perdut. Motiu: {lead.lost_reason ?? 'no indicat'}. Per reobrir-lo, canvia’n l’etapa.</p>
              ) : (
                <LostForm lead={lead} demo={ctx.demo} />
              )}
            </div>
          </Panel>

          <Panel title="Qualificació">
            <DescriptionList
              items={[
                { label: 'Puntuació', value: lead.score !== null ? `${lead.score}/100` : 'Sense qualificar' },
                { label: 'Interès', value: interestLabel[lead.interest ?? 'unknown'] },
                { label: 'Atenció humana', value: lead.needs_human ? 'Sí, ho ha demanat' : 'No' },
              ]}
            />
            <div className="mt-4">
              <JsonDetails value={lead.qualification} empty="La IA encara no l’ha qualificat." />
            </div>
          </Panel>

          <Panel title="Accions">
            <LeadAiActions lead={lead} demo={ctx.demo} />
          </Panel>

          <Panel title="Tasques">
            <TaskList tasks={tasks} demo={ctx.demo} names={names} showLinks={false} />
            <div className="mt-6 border-t border-line pt-4">
              <TaskCreateForm staff={staff} demo={ctx.demo} leadId={lead.id} defaultAssignee={lead.assigned_to ?? undefined} />
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
