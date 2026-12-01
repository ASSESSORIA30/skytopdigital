import { getTranslations } from 'next-intl/server';
import { EmptyState, PageHeader, Panel } from '@/components/admin/ui';
import { ProgressBar, StatusBadge } from '../_components/status';
import { loadProjects } from '../_lib/data';
import { formatDate } from '../_lib/format';
import type { SectionProps } from './types';

export async function ProjectSection({ ctx, locale }: SectionProps) {
  const t = await getTranslations('portal');
  const projects = await loadProjects(ctx);
  return (
    <>
      <PageHeader title={t('project.title')} description={t('project.description')} />
      {!projects.length ? (
        <EmptyState title={t('project.empty')} />
      ) : (
        <div className="space-y-6">
          {projects.map((p) => {
            const done = p.milestones.filter((m) => m.done_at).length;
            return (
              <Panel key={p.id} title={p.name} actions={<StatusBadge status={p.status} label={t(`status.project.${p.status}`)} />}>
                <ProgressBar value={p.progress} label={t('project.progress')} />
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                  <div><dt className="text-mist">{t('project.service')}</dt><dd>{p.service}</dd></div>
                  <div><dt className="text-mist">{t('project.start')}</dt><dd>{formatDate(p.start_date, locale)}</dd></div>
                  <div><dt className="text-mist">{t('project.due')}</dt><dd>{formatDate(p.due_date, locale)}</dd></div>
                </dl>
                {p.client_visible_notes ? (
                  <div className="mt-4 rounded-md border border-line p-3 text-sm">
                    <p className="mb-1 text-xs text-mist">{t('project.notes')}</p>
                    <p className="whitespace-pre-wrap">{p.client_visible_notes}</p>
                  </div>
                ) : null}
                {p.milestones.length ? (
                  <div className="mt-5">
                    <h3 className="mb-2 text-sm font-semibold">{t('project.milestones', { done, total: p.milestones.length })}</h3>
                    <ol className="space-y-2">
                      {p.milestones.map((m) => (
                        <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2 text-sm">
                          <span className="flex items-center gap-2">
                            <span aria-hidden="true" className={m.done_at ? 'text-success' : 'text-mist-600'}>{m.done_at ? '✓' : '○'}</span>
                            <span>{m.title}</span>
                            <span className="sr-only">({m.done_at ? t('project.milestoneDone') : t('project.milestonePending')})</span>
                          </span>
                          <span className="text-xs text-mist">
                            {m.done_at ? t('project.doneOn', { date: formatDate(m.done_at, locale) }) : t('project.dueOn', { date: formatDate(m.due_date, locale) })}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}
              </Panel>
            );
          })}
        </div>
      )}
    </>
  );
}
