import type { Metadata } from 'next';
import { EmptyState, PageHeader, Panel } from '@/components/admin/ui';
import { FilterBar, FilterSelect } from '@/components/admin/crm/bits';
import { CommTimeline } from '@/components/admin/crm/shared';
import { requireStaff } from '@/lib/admin-guard';
import { channelLabel, commStatusLabel, directionLabel } from '@/lib/crm/labels';
import { listCommunications, resolveNames } from '@/lib/crm/queries';
import { CHANNELS, COMM_STATUSES, DIRECTIONS, type Channel, type CommStatus, type Direction } from '@/lib/crm/types';

export const metadata: Metadata = { title: 'Comunicacions' };

const pick = <T extends string>(list: readonly T[], v: unknown) => (typeof v === 'string' && list.includes(v as T) ? (v as T) : undefined);

export default async function CommunicationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff();
  const sp = await searchParams;
  const filters = {
    channel: pick<Channel>(CHANNELS, sp.canal),
    direction: pick<Direction>(DIRECTIONS, sp.direccio),
    status: pick<CommStatus>(COMM_STATUSES, sp.estat),
  };
  const items = await listCommunications(filters);
  const names = await resolveNames({ leads: items.map((c) => c.lead_id), clients: items.map((c) => c.client_id) });
  const blocked = items.filter((c) => c.status === 'blocked' || c.status === 'failed').length;

  return (
    <>
      <PageHeader
        title="Comunicacions"
        description="Correus, WhatsApp, trucades, reunions i notes internes de tots els contactes i clients. Es mostren les 200 més recents."
      />
      <FilterBar resetHref="/admin/comunicacions">
        <FilterSelect label="Canal" name="canal" value={filters.channel} options={CHANNELS.map((c) => ({ value: c, label: channelLabel[c] }))} />
        <FilterSelect label="Direcció" name="direccio" value={filters.direction} allLabel="Totes" options={DIRECTIONS.map((d) => ({ value: d, label: directionLabel[d] }))} />
        <FilterSelect label="Estat" name="estat" value={filters.status} options={COMM_STATUSES.map((s) => ({ value: s, label: commStatusLabel[s] }))} />
      </FilterBar>
      {items.length === 0 ? (
        <EmptyState title="No hi ha comunicacions">{Object.values(filters).some(Boolean) ? 'Cap comunicació coincideix amb els filtres.' : 'Encara no s’ha registrat cap comunicació.'}</EmptyState>
      ) : (
        <Panel title={`${items.length} comunicacions`}>
          {blocked ? (
            <p className="mb-4 text-sm text-warning">
              {blocked} {blocked === 1 ? 'missatge bloquejat o amb error' : 'missatges bloquejats o amb error'}: revisa els interruptors d’automatització o els consentiments.
            </p>
          ) : null}
          <CommTimeline items={items} names={names} showLinks />
        </Panel>
      )}
    </>
  );
}
