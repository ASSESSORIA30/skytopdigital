import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { PageHeader, Panel } from '@/components/admin/ui';
import { TicketForm } from '../_components/portal-forms';
import { TicketList, TicketThread } from '../_components/ticket-thread';
import { loadProjects, loadTickets } from '../_lib/data';
import { param, type SectionProps } from './types';

export async function RequestsSection({ ctx, locale, searchParams }: SectionProps) {
  const t = await getTranslations('portal');
  const [tickets, projects] = await Promise.all([loadTickets(ctx), loadProjects(ctx)]);
  const own = tickets.filter((tk) => tk.type !== 'question');
  const selected = param(searchParams, 't');
  if (selected) {
    const ticket = own.find((tk) => tk.id === selected);
    if (!ticket) notFound();
    return <TicketThread ticket={ticket} section="sollicituds" locale={locale} readOnly={ctx.mode === 'demo'} />;
  }
  const incidents = own.filter((tk) => tk.type === 'incident');
  const others = own.filter((tk) => tk.type !== 'incident');
  return (
    <>
      <PageHeader title={t('requests.title')} description={t('requests.description')} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Panel title={t('requests.newTitle')}>
          <TicketForm mode="request" projects={projects.map((p) => ({ id: p.id, name: p.name }))} disabled={ctx.mode === 'demo'} />
        </Panel>
        <div className="space-y-6">
          <Panel title={t('requests.incidents')}>
            <TicketList tickets={incidents} section="sollicituds" locale={locale} empty={t('requests.noIncidents')} />
          </Panel>
          <Panel title={t('requests.list')}>
            <TicketList tickets={others} section="sollicituds" locale={locale} empty={t('requests.empty')} />
          </Panel>
        </div>
      </div>
    </>
  );
}
