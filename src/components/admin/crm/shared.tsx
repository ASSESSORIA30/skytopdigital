import Link from 'next/link';
import { Badge, Field, inputClass } from '@/components/admin/ui';
import { createTask, setTaskStatus } from '@/lib/crm/actions/tasks';
import { formatDateTime, requestTime } from '@/lib/crm/format';
import {
  channelLabel,
  commStatusLabel,
  commStatusTone,
  directionLabel,
  priorityLabel,
  priorityTone,
  taskStatusLabel,
} from '@/lib/crm/labels';
import type { NameMaps } from '@/lib/crm/queries';
import { PRIORITIES, TASK_STATUSES, type Communication, type StaffMember, type Task } from '@/lib/crm/types';
import { ActionForm } from './action-form';

/** Shared CRM blocks: task creation, task list, communications timeline. */

export function TaskCreateForm({
  staff,
  demo,
  leadId,
  clientId,
  projectId,
  defaultAssignee,
}: {
  staff: StaffMember[];
  demo: boolean;
  leadId?: string;
  clientId?: string;
  projectId?: string;
  defaultAssignee?: string;
}) {
  return (
    <ActionForm action={createTask} submitLabel="Crea la tasca" pendingLabel="Creant…" disabled={demo} resetOnSuccess variant="secondary">
      {leadId ? <input type="hidden" name="leadId" value={leadId} /> : null}
      {clientId ? <input type="hidden" name="clientId" value={clientId} /> : null}
      {projectId ? <input type="hidden" name="projectId" value={projectId} /> : null}
      <Field label="Títol">
        <input name="title" required minLength={2} maxLength={200} className={inputClass} />
      </Field>
      <Field label="Descripció (opcional)">
        <textarea name="description" rows={2} maxLength={5000} className={inputClass} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Venciment" hint="Hora de Madrid">
          <input type="datetime-local" name="dueAt" className={inputClass} />
        </Field>
        <Field label="Prioritat">
          <select name="priority" defaultValue="normal" className={inputClass}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {priorityLabel[p]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Responsable">
          <select name="assignedTo" defaultValue={defaultAssignee ?? ''} className={inputClass}>
            <option value="">Sense assignar</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name ?? 'Sense nom'}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </ActionForm>
  );
}

export function TaskStatusForm({ task, demo }: { task: Task; demo: boolean }) {
  return (
    <ActionForm action={setTaskStatus} submitLabel="Canvia" variant="ghost" disabled={demo} demoNote={false} layout="inline" pendingLabel="…">
      <input type="hidden" name="taskId" value={task.id} />
      <label className="block">
        <span className="sr-only">Estat de «{task.title}»</span>
        <select name="status" defaultValue={task.status} className={`${inputClass} py-1`}>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {taskStatusLabel[s]}
            </option>
          ))}
        </select>
      </label>
    </ActionForm>
  );
}

export function isOverdue(task: Pick<Task, 'due_at' | 'status'>, now: number) {
  return Boolean(task.due_at && (task.status === 'todo' || task.status === 'in_progress') && new Date(task.due_at).getTime() < now);
}

/** Compact task list with inline status change. */
export function TaskList({ tasks, demo, names, showLinks = true }: { tasks: Task[]; demo: boolean; names?: NameMaps; showLinks?: boolean }) {
  if (!tasks.length) return <p className="text-sm text-mist">No hi ha tasques.</p>;
  const now = requestTime();
  return (
    <ul className="divide-y divide-line">
      {tasks.map((t) => (
        <li key={t.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className={t.status === 'done' || t.status === 'cancelled' ? 'text-mist line-through' : 'font-medium'}>{t.title}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-mist">
              <Badge tone={priorityTone[t.priority]}>Prioritat {priorityLabel[t.priority].toLowerCase()}</Badge>
              <span>{t.due_at ? `Venç ${formatDateTime(t.due_at)}` : 'Sense data'}</span>
              {isOverdue(t, now) ? <Badge tone="danger">Endarrerida</Badge> : null}
              {names && t.assigned_to ? <span>· {names.staff.get(t.assigned_to) ?? 'Responsable'}</span> : null}
              {showLinks && names && t.lead_id ? (
                <Link className="underline underline-offset-2 hover:text-electric-ink" href={`/admin/leads/${t.lead_id}`}>
                  {names.leads.get(t.lead_id) ?? 'Contacte'}
                </Link>
              ) : null}
              {showLinks && names && t.client_id ? (
                <Link className="underline underline-offset-2 hover:text-electric-ink" href={`/admin/clients/${t.client_id}`}>
                  {names.clients.get(t.client_id) ?? 'Client'}
                </Link>
              ) : null}
              {showLinks && names && t.project_id ? (
                <Link className="underline underline-offset-2 hover:text-electric-ink" href={`/admin/projectes/${t.project_id}`}>
                  {names.projects.get(t.project_id) ?? 'Projecte'}
                </Link>
              ) : null}
            </p>
            {t.description ? <p className="mt-1 text-sm text-mist">{t.description}</p> : null}
          </div>
          <TaskStatusForm task={t} demo={demo} />
        </li>
      ))}
    </ul>
  );
}

/** Communications timeline (newest first). Internal notes are marked as such. */
export function CommTimeline({ items, names, showLinks = false }: { items: Communication[]; names?: NameMaps; showLinks?: boolean }) {
  if (!items.length) return <p className="text-sm text-mist">Encara no hi ha comunicacions.</p>;
  return (
    <ol className="space-y-4">
      {items.map((c) => (
        <li key={c.id} className="border-l-2 border-sky-200 pl-4">
          <p className="flex flex-wrap items-center gap-2 text-xs text-mist">
            <time dateTime={c.created_at}>{formatDateTime(c.created_at)}</time>
            <Badge tone={c.channel === 'note' ? 'warning' : 'neutral'}>{channelLabel[c.channel]}</Badge>
            <span>{directionLabel[c.direction]}</span>
            {c.channel !== 'note' ? <Badge tone={commStatusTone[c.status]}>{commStatusLabel[c.status]}</Badge> : null}
            {c.automation_key ? <span>· automatització {c.automation_key}</span> : null}
            {names && c.created_by ? <span>· {names.staff.get(c.created_by) ?? 'Equip'}</span> : null}
            {showLinks && names && c.lead_id ? (
              <Link className="underline underline-offset-2 hover:text-electric-ink" href={`/admin/leads/${c.lead_id}`}>
                {names.leads.get(c.lead_id) ?? 'Contacte'}
              </Link>
            ) : null}
            {showLinks && names && c.client_id ? (
              <Link className="underline underline-offset-2 hover:text-electric-ink" href={`/admin/clients/${c.client_id}`}>
                {names.clients.get(c.client_id) ?? 'Client'}
              </Link>
            ) : null}
          </p>
          {c.subject ? <p className="mt-1 font-medium">{c.subject}</p> : null}
          {c.body ? <p className="mt-1 whitespace-pre-line text-sm text-mist">{c.body}</p> : null}
        </li>
      ))}
    </ol>
  );
}
