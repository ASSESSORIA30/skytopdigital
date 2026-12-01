import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Badge, Field, inputClass, PageHeader, Panel } from '@/components/admin/ui';
import { ActionForm } from '@/components/admin/crm/action-form';
import { DescriptionList, Progress, TextLink } from '@/components/admin/crm/bits';
import { TaskCreateForm, TaskList } from '@/components/admin/crm/shared';
import { requireStaff } from '@/lib/admin-guard';
import { addMilestone, addProjectNote, toggleMilestone, updateProject } from '@/lib/crm/actions/projects';
import { formatDate, formatDateTime, isoDay } from '@/lib/crm/format';
import { projectStatusLabel, projectStatusTone } from '@/lib/crm/labels';
import { getProjectDetail, listStaff, resolveNames } from '@/lib/crm/queries';
import { PROJECT_STATUSES } from '@/lib/crm/types';

export const metadata: Metadata = { title: 'Projecte' };

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireStaff();
  const { id } = await params;
  const [detail, staff] = await Promise.all([getProjectDetail(id), listStaff()]);
  if (!detail) notFound();
  const { project: p, milestones, notes, tasks } = detail;
  const names = await resolveNames({ clients: [p.client_id], projects: [p.id] });
  const done = milestones.filter((m) => m.done_at).length;
  const today = isoDay();

  return (
    <>
      <p className="mb-2 text-sm">
        <TextLink href="/admin/projectes">Projectes</TextLink>
      </p>
      <PageHeader title={p.name} description={`${p.service} · ${names.clients.get(p.client_id) ?? 'Client'}`} />
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Badge tone={projectStatusTone[p.status]}>Estat: {projectStatusLabel[p.status]}</Badge>
        <Progress value={p.progress} label="Progrés del projecte" />
        <TextLink href={`/admin/clients/${p.client_id}`} className="text-sm">
          Fitxa del client
        </TextLink>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title={`Fites (${done} de ${milestones.length} completades)`}>
            {milestones.length === 0 ? (
              <p className="text-sm text-mist">Encara no hi ha fites.</p>
            ) : (
              <ol className="divide-y divide-line">
                {milestones.map((m) => {
                  const late = !m.done_at && m.due_date && m.due_date < today;
                  return (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className={m.done_at ? 'text-mist line-through' : 'font-medium'}>{m.title}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-mist">
                          {m.done_at ? <Badge tone="success">Completada el {formatDate(m.done_at)}</Badge> : <Badge>Pendent</Badge>}
                          <span>Data prevista: {formatDate(m.due_date)}</span>
                          {late ? <Badge tone="danger">Endarrerida</Badge> : null}
                        </p>
                      </div>
                      <ActionForm
                        action={toggleMilestone}
                        submitLabel={m.done_at ? 'Reobre' : 'Marca com a feta'}
                        variant={m.done_at ? 'ghost' : 'secondary'}
                        disabled={ctx.demo}
                        demoNote={false}
                      >
                        <input type="hidden" name="projectId" value={p.id} />
                        <input type="hidden" name="milestoneId" value={m.id} />
                        <input type="hidden" name="done" value={m.done_at ? '0' : '1'} />
                      </ActionForm>
                    </li>
                  );
                })}
              </ol>
            )}
            <div className="mt-6 border-t border-line pt-4">
              <ActionForm action={addMilestone} submitLabel="Afegeix la fita" variant="secondary" disabled={ctx.demo} resetOnSuccess>
                <input type="hidden" name="projectId" value={p.id} />
                <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
                  <Field label="Nova fita">
                    <input name="title" required minLength={2} maxLength={200} className={inputClass} />
                  </Field>
                  <Field label="Data prevista">
                    <input type="date" name="dueDate" className={inputClass} />
                  </Field>
                  <Field label="Ordre">
                    <input type="number" name="sort" min={0} max={1000} defaultValue={milestones.length + 1} className={`${inputClass} w-24`} />
                  </Field>
                </div>
              </ActionForm>
            </div>
          </Panel>

          <Panel title="Notes internes">
            <p className="mb-4 text-sm text-mist">Només les veu l’equip. El client no hi té accés.</p>
            <ActionForm action={addProjectNote} submitLabel="Desa la nota interna" variant="secondary" disabled={ctx.demo} resetOnSuccess>
              <input type="hidden" name="projectId" value={p.id} />
              <Field label="Nota interna">
                <textarea name="body" required maxLength={5000} rows={3} className={inputClass} />
              </Field>
            </ActionForm>
            {notes.length ? (
              <ol className="mt-6 space-y-3">
                {notes.map((n) => (
                  <li key={n.id} className="border-l-2 border-warning/50 pl-4 text-sm">
                    <p className="text-xs text-mist">
                      <time dateTime={n.created_at}>{formatDateTime(n.created_at)}</time>
                      {n.author_id ? ` · ${names.staff.get(n.author_id) ?? 'Equip'}` : ''}
                    </p>
                    <p className="whitespace-pre-line">{n.body}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 text-sm text-mist">Sense notes internes.</p>
            )}
          </Panel>

          <Panel title="Tasques del projecte">
            <TaskList tasks={tasks} demo={ctx.demo} names={names} showLinks={false} />
            <div className="mt-6 border-t border-line pt-4">
              <TaskCreateForm staff={staff} demo={ctx.demo} projectId={p.id} clientId={p.client_id} />
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Estat i notes per al client">
            <ActionForm action={updateProject} submitLabel="Desa el projecte" disabled={ctx.demo}>
              <input type="hidden" name="projectId" value={p.id} />
              <Field label="Estat">
                <select name="status" defaultValue={p.status} className={inputClass}>
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {projectStatusLabel[s]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Progrés (%)">
                <input type="number" name="progress" min={0} max={100} step={1} required defaultValue={p.progress} className={inputClass} />
              </Field>
              <Field label="Entrega prevista">
                <input type="date" name="dueDate" defaultValue={p.due_date ?? ''} className={inputClass} />
              </Field>
              <Field label="Notes visibles pel client" hint="Atenció: el client les llegeix al seu portal.">
                <textarea name="clientVisibleNotes" rows={5} maxLength={5000} defaultValue={p.client_visible_notes ?? ''} className={inputClass} />
              </Field>
            </ActionForm>
          </Panel>

          <Panel title="Dades">
            <DescriptionList
              items={[
                { label: 'Servei', value: p.service },
                { label: 'Inici', value: formatDate(p.start_date) },
                { label: 'Entrega prevista', value: formatDate(p.due_date) },
                { label: 'Actualitzat', value: formatDateTime(p.updated_at) },
              ]}
            />
          </Panel>
        </div>
      </div>
    </>
  );
}
