import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, EmptyState, PageHeader, Panel, Stat } from '@/components/admin/ui';
import { TextLink } from '@/components/admin/crm/bits';
import { TaskList } from '@/components/admin/crm/shared';
import { requireStaff } from '@/lib/admin-guard';
import { formatDateTime } from '@/lib/crm/format';
import { channelLabel, commStatusLabel, directionLabel, interestLabel, proposalEventLabel, stageLabel } from '@/lib/crm/labels';
import { getDashboard, leadDisplayName, resolveNames } from '@/lib/crm/queries';
import { LEAD_STAGES } from '@/lib/crm/types';
import { formatEuros } from '@/lib/pricing/engine';

export const metadata: Metadata = { title: 'Dashboard comercial' };

export default async function AdminDashboardPage() {
  const ctx = await requireStaff();
  const d = await getDashboard();
  const names = await resolveNames({
    leads: [...d.todayTasks.map((t) => t.lead_id), ...d.activity.flatMap((a) => (a.kind === 'communication' ? [a.item.lead_id] : []))],
    clients: [...d.todayTasks.map((t) => t.client_id), ...d.activity.flatMap((a) => (a.kind === 'communication' ? [a.item.client_id] : []))],
    projects: d.todayTasks.map((t) => t.project_id),
  });
  const maxStage = Math.max(1, ...LEAD_STAGES.map((s) => d.stageCounts[s]));

  return (
    <>
      <PageHeader title="Dashboard comercial" description="Estat del pipeline, ingressos recurrents i el que cal atendre avui." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Ingrés recurrent mensual"
          value={formatEuros(d.mrrCents)}
          hint={`Subscripcions actives: ${d.activeSubscriptions} · sense IVA${d.testModeSubscriptions ? ` · en mode de proves: ${d.testModeSubscriptions}` : ''}`}
        />
        <Stat label="Propostes obertes" value={formatEuros(d.openProposals.monthlyCents)} hint={`Enviades o vistes: ${d.openProposals.count} · mensual sense IVA`} />
        <Stat label="Clients potencials" value={d.totalLeads} hint={`Perduts: ${d.stageCounts.lost} · propostes en esborrany: ${d.draftProposals}`} />
        <Stat label="Pendents d’atenció humana" value={d.needsHuman.length} hint="Contactes que han demanat una persona" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Pipeline per etapa" actions={<TextLink href="/admin/leads">Obre el pipeline</TextLink>}>
          {d.totalLeads === 0 ? (
            <p className="text-sm text-ink-soft">Encara no hi ha cap client potencial.</p>
          ) : (
            <table className="w-full text-sm">
              <caption className="sr-only">Nombre de clients potencials per etapa</caption>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Etapa</th>
                  <th scope="col">Nombre</th>
                </tr>
              </thead>
              <tbody>
                {LEAD_STAGES.map((s) => (
                  <tr key={s}>
                    <th scope="row" className="w-44 py-1.5 pr-3 text-left font-normal text-ink-soft">
                      <Link href={`/admin/leads?vista=taula&etapa=${s}`} className="rounded-sm hover:text-electric-ink hover:underline hover:underline-offset-2">
                        {stageLabel[s]}
                      </Link>
                    </th>
                    <td className="py-1.5">
                      <div className="flex items-center gap-3">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-sky-50 ring-1 ring-[rgb(10_26_58/0.06)] ring-inset" aria-hidden="true">
                          <div
                            className={s === 'lost' ? 'h-full rounded-full bg-[linear-gradient(90deg,#f3a3a6,#c0262d)]' : 'h-full rounded-full bg-[linear-gradient(90deg,#31c8ff,#0070e0)]'}
                            style={{ width: `${(d.stageCounts[s] / maxStage) * 100}%` }}
                          />
                        </div>
                        <span className="tabular w-8 text-right font-semibold text-ink">{d.stageCounts[s]}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel title="Necessiten atenció humana">
          {d.needsHuman.length === 0 ? (
            <p className="text-sm text-ink-soft">Cap contacte espera una resposta personal.</p>
          ) : (
            <ul className="divide-y divide-line">
              {d.needsHuman.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <TextLink href={`/admin/leads/${l.id}`}>{leadDisplayName(l)}</TextLink>
                    <p className="mt-0.5 text-xs text-ink-faint">
                      {stageLabel[l.stage]} · interès {interestLabel[l.interest ?? 'unknown'].toLowerCase()} · actualitzat {formatDateTime(l.updated_at)}
                    </p>
                  </div>
                  <Badge tone="warning">Demana una persona</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Tasques d’avui i endarrerides" actions={<TextLink href="/admin/tasques">Totes les tasques</TextLink>}>
          <TaskList tasks={d.todayTasks} demo={ctx.demo} names={names} />
        </Panel>

        <Panel title="Activitat recent" actions={<TextLink href="/admin/comunicacions">Comunicacions</TextLink>}>
          {d.activity.length === 0 ? (
            <EmptyState title="Sense activitat">Quan entrin contactes o s’enviïn propostes, apareixeran aquí.</EmptyState>
          ) : (
            <ol className="relative space-y-4 text-sm before:absolute before:top-1 before:bottom-1 before:left-[5px] before:w-px before:bg-sky-200">
              {d.activity.map((a) => (
                <li key={`${a.kind}-${a.item.id}`} className="relative pl-6 text-ink">
                  <span aria-hidden className={`absolute top-1 left-0 h-[11px] w-[11px] rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_112_224/0.35)] ${a.kind === 'communication' ? 'bg-brand-cyan' : 'bg-action'}`} />
                  <p className="text-xs text-ink-faint">
                    <time dateTime={a.at}>{formatDateTime(a.at)}</time>
                  </p>
                  {a.kind === 'communication' ? (
                    <p>
                      {channelLabel[a.item.channel]} · {directionLabel[a.item.direction].toLowerCase()} · {commStatusLabel[a.item.status].toLowerCase()}
                      {a.item.lead_id ? (
                        <>
                          {' · '}
                          <TextLink href={`/admin/leads/${a.item.lead_id}`}>{names.leads.get(a.item.lead_id) ?? 'Contacte'}</TextLink>
                        </>
                      ) : null}
                      {a.item.client_id ? (
                        <>
                          {' · '}
                          <TextLink href={`/admin/clients/${a.item.client_id}`}>{names.clients.get(a.item.client_id) ?? 'Client'}</TextLink>
                        </>
                      ) : null}
                      {a.item.subject ? <span className="block text-ink-soft">{a.item.subject}</span> : null}
                    </p>
                  ) : (
                    <p>
                      Proposta {proposalEventLabel[a.item.type]?.toLowerCase() ?? a.item.type}
                      {a.proposal ? (
                        <>
                          {' · '}
                          <TextLink href={`/admin/propostes/${a.proposal.id}`}>
                            {a.proposal.number} · {a.proposal.title}
                          </TextLink>
                        </>
                      ) : null}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </>
  );
}
