import type { Metadata } from 'next';
import { EmptyState, PageHeader, Panel } from '@/components/admin/ui';
import { FilterBar, FilterSelect } from '@/components/admin/crm/bits';
import { TaskCreateForm, TaskList } from '@/components/admin/crm/shared';
import { requireStaff } from '@/lib/admin-guard';
import { endOfTodayUtc, requestTime } from '@/lib/crm/format';
import { taskStatusLabel } from '@/lib/crm/labels';
import { listStaff, listTasks, resolveNames, type TaskFilters } from '@/lib/crm/queries';
import { TASK_STATUSES, type Task, type TaskStatus } from '@/lib/crm/types';

export const metadata: Metadata = { title: 'Tasques' };

export default async function TasksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireStaff();
  const sp = await searchParams;
  const rawStatus = typeof sp.estat === 'string' ? sp.estat : undefined;
  const status: TaskFilters['status'] =
    rawStatus === 'totes' ? undefined : TASK_STATUSES.includes(rawStatus as TaskStatus) ? (rawStatus as TaskStatus) : 'open';
  const assigned = typeof sp.responsable === 'string' && sp.responsable ? sp.responsable.slice(0, 64) : undefined;
  const [tasks, staff] = await Promise.all([listTasks({ status, assigned }), listStaff()]);
  const names = await resolveNames({ leads: tasks.map((t) => t.lead_id), clients: tasks.map((t) => t.client_id), projects: tasks.map((t) => t.project_id) });

  const now = requestTime();
  const endToday = endOfTodayUtc().getTime();
  const isOpen = (t: Task) => t.status === 'todo' || t.status === 'in_progress';
  const groups: { title: string; items: Task[] }[] = [
    { title: 'Endarrerides', items: tasks.filter((t) => isOpen(t) && t.due_at && new Date(t.due_at).getTime() < now) },
    { title: 'Per avui', items: tasks.filter((t) => isOpen(t) && t.due_at && new Date(t.due_at).getTime() >= now && new Date(t.due_at).getTime() <= endToday) },
    { title: 'Properes', items: tasks.filter((t) => isOpen(t) && t.due_at && new Date(t.due_at).getTime() > endToday) },
    { title: 'Sense data', items: tasks.filter((t) => isOpen(t) && !t.due_at) },
    { title: 'Tancades', items: tasks.filter((t) => !isOpen(t)) },
  ].filter((g) => g.items.length);

  return (
    <>
      <PageHeader title="Tasques" description="Seguiments comercials i feina pendent de clients i projectes." />
      <FilterBar resetHref="/admin/tasques">
        <FilterSelect
          label="Estat"
          name="estat"
          value={rawStatus === 'totes' || TASK_STATUSES.includes(rawStatus as TaskStatus) ? rawStatus : undefined}
          allLabel="Obertes"
          options={[...TASK_STATUSES.map((s) => ({ value: s, label: taskStatusLabel[s] })), { value: 'totes', label: 'Totes' }]}
        />
        <FilterSelect
          label="Responsable"
          name="responsable"
          value={assigned}
          options={[{ value: 'none', label: 'Sense assignar' }, ...staff.map((s) => ({ value: s.id, label: s.full_name ?? 'Sense nom' }))]}
        />
      </FilterBar>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {groups.length === 0 ? (
            <EmptyState title="No hi ha tasques">Cap tasca coincideix amb els filtres.</EmptyState>
          ) : (
            groups.map((g) => (
              <Panel key={g.title} title={`${g.title} (${g.items.length})`}>
                <TaskList tasks={g.items} demo={ctx.demo} names={names} />
              </Panel>
            ))
          )}
        </div>
        <Panel title="Nova tasca">
          <TaskCreateForm staff={staff} demo={ctx.demo} defaultAssignee={ctx.demo ? undefined : ctx.user.id} />
        </Panel>
      </div>
    </>
  );
}
