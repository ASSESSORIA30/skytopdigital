import type { Metadata } from 'next';
import { EmptyState, PageHeader, Panel, Stat, Table } from '@/components/admin/ui';
import { VatNote } from '@/components/admin/crm/bits';
import { requireStaff } from '@/lib/admin-guard';
import { percent } from '@/lib/crm/format';
import { proposalStatusLabel, sourceLabel, stageLabel } from '@/lib/crm/labels';
import { getStats } from '@/lib/crm/queries';
import { PROPOSAL_STATUSES } from '@/lib/crm/types';
import { formatEuros } from '@/lib/pricing/engine';

export const metadata: Metadata = { title: 'Estadístiques' };

export default async function StatsPage() {
  const ctx = await requireStaff();
  const s = await getStats();

  return (
    <>
      <PageHeader
        title="Estadístiques comercials"
        description={
          ctx.demo
            ? 'Calculades sobre les dades fictícies de demostració.'
            : 'Calculades només a partir dels registres reals de la base de dades. Sense estimacions ni dades inventades.'
        }
      />

      {s.totalLeads === 0 ? (
        <EmptyState title="Encara no hi ha dades">Les estadístiques apareixeran quan entrin els primers clients potencials.</EmptyState>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Clients potencials" value={s.totalLeads} />
            <Stat label="Guanyats" value={s.won} hint={`Ràtio d’èxit ${percent(s.won, s.won + s.lost)} dels tancats`} />
            <Stat label="Perduts" value={s.lost} />
            <Stat
              label="Tiquet mitjà mensual"
              value={s.avgSubscriptionCents !== null ? formatEuros(s.avgSubscriptionCents) : '—'}
              hint={s.activeSubscriptions ? `Mitjana de ${s.activeSubscriptions} subscripcions actives · sense IVA` : 'Sense subscripcions actives'}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Conversió per etapa">
              <Table head={['Etapa', 'Ara a l’etapa', 'Han arribat fins aquí', 'Des de l’etapa anterior']}>
                {s.reached.map((r, i) => {
                  const prev = i > 0 ? s.reached[i - 1]?.count ?? 0 : null;
                  return (
                    <tr key={r.stage}>
                      <th scope="row" className="px-4 py-2 text-left font-normal">
                        {stageLabel[r.stage]}
                      </th>
                      <td className="tabular px-4 py-2">{s.stageCounts[r.stage]}</td>
                      <td className="tabular px-4 py-2">{r.count}</td>
                      <td className="tabular px-4 py-2">{prev === null ? '—' : percent(r.count, prev)}</td>
                    </tr>
                  );
                })}
              </Table>
              <p className="mt-2 text-xs text-mist-600">
                «Han arribat fins aquí» compta els contactes oberts que són en aquesta etapa o en una de posterior. Els contactes perduts ({s.stageCounts.lost}) no s’inclouen
                perquè no es registra l’etapa en què es van perdre.
              </p>
            </Panel>

            <Panel title="Fonts dels contactes">
              <Table head={['Font', 'Contactes', 'Guanyats', 'Perduts', 'Conversió']}>
                {s.sources.map((r) => (
                  <tr key={r.source}>
                    <th scope="row" className="px-4 py-2 text-left font-normal">
                      {sourceLabel(r.source)}
                    </th>
                    <td className="tabular px-4 py-2">{r.total}</td>
                    <td className="tabular px-4 py-2">{r.won}</td>
                    <td className="tabular px-4 py-2">{r.lost}</td>
                    <td className="tabular px-4 py-2">{percent(r.won, r.total)}</td>
                  </tr>
                ))}
              </Table>
            </Panel>

            <Panel title="Propostes">
              <Table head={['Estat', 'Nombre']}>
                {PROPOSAL_STATUSES.map((st) => (
                  <tr key={st}>
                    <th scope="row" className="px-4 py-2 text-left font-normal">
                      {proposalStatusLabel[st]}
                    </th>
                    <td className="tabular px-4 py-2">{s.proposalsByStatus[st]}</td>
                  </tr>
                ))}
              </Table>
              <p className="mt-3 text-sm">
                Valor mitjà de les propostes acceptades:{' '}
                {s.avgAcceptedProposalCents !== null ? `${formatEuros(s.avgAcceptedProposalCents)}/mes sobre ${s.acceptedProposals} ${s.acceptedProposals === 1 ? 'proposta' : 'propostes'}` : 'encara cap proposta acceptada'}.
              </p>
              <VatNote />
            </Panel>

            <Panel title="Motius de pèrdua">
              {s.lostReasons.length === 0 ? (
                <p className="text-sm text-mist">Cap contacte perdut.</p>
              ) : (
                <Table head={['Motiu', 'Contactes']}>
                  {s.lostReasons.map((r) => (
                    <tr key={r.reason}>
                      <th scope="row" className="px-4 py-2 text-left font-normal">
                        {r.reason}
                      </th>
                      <td className="tabular px-4 py-2">{r.count}</td>
                    </tr>
                  ))}
                </Table>
              )}
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
