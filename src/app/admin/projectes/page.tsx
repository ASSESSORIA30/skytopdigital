import type { Metadata } from 'next';
import { Badge, EmptyState, PageHeader, Table } from '@/components/admin/ui';
import { FilterBar, FilterSelect, Progress, TextLink } from '@/components/admin/crm/bits';
import { requireStaff } from '@/lib/admin-guard';
import { formatDate, isoDay } from '@/lib/crm/format';
import { projectStatusLabel, projectStatusTone } from '@/lib/crm/labels';
import { listProjects, resolveNames } from '@/lib/crm/queries';
import { PROJECT_STATUSES, type ProjectStatus } from '@/lib/crm/types';

export const metadata: Metadata = { title: 'Projectes' };

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff();
  const sp = await searchParams;
  const raw = typeof sp.estat === 'string' ? sp.estat : undefined;
  const status = PROJECT_STATUSES.includes(raw as ProjectStatus) ? (raw as ProjectStatus) : undefined;
  const projects = await listProjects({ status });
  const names = await resolveNames({ clients: projects.map((p) => p.client_id) });
  const today = isoDay();

  return (
    <>
      <PageHeader title="Projectes" description="Projectes en curs i publicats, amb el progrés que veu el client al seu portal." />
      <FilterBar resetHref="/admin/projectes">
        <FilterSelect label="Estat" name="estat" value={status} options={PROJECT_STATUSES.map((s) => ({ value: s, label: projectStatusLabel[s] }))} />
      </FilterBar>
      {projects.length === 0 ? (
        <EmptyState title="No hi ha projectes">{status ? 'Cap projecte en aquest estat.' : 'Els projectes es creen en contractar un servei.'}</EmptyState>
      ) : (
        <Table head={['Projecte', 'Client', 'Servei', 'Estat', 'Progrés', 'Entrega prevista']}>
          {projects.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-3">
                <TextLink href={`/admin/projectes/${p.id}`}>{p.name}</TextLink>
              </td>
              <td className="px-4 py-3">
                <TextLink href={`/admin/clients/${p.client_id}`}>{names.clients.get(p.client_id) ?? 'Client'}</TextLink>
              </td>
              <td className="px-4 py-3">{p.service}</td>
              <td className="px-4 py-3">
                <Badge tone={projectStatusTone[p.status]}>{projectStatusLabel[p.status]}</Badge>
              </td>
              <td className="px-4 py-3">
                <Progress value={p.progress} label={`Progrés de ${p.name}`} />
              </td>
              <td className="px-4 py-3">
                {formatDate(p.due_date)}
                {p.due_date && p.due_date < today && p.status !== 'live' ? <span className="mt-1 block"><Badge tone="danger">Endarrerit</Badge></span> : null}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
