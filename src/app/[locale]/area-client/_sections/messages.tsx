import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { PageHeader, Panel } from '@/components/admin/ui';
import { TicketForm } from '../_components/portal-forms';
import { TicketList, TicketThread } from '../_components/ticket-thread';
import { loadTickets } from '../_lib/data';
import { param, type SectionProps } from './types';

/** Conversations with the team: tickets of type "question", one thread each. */
export async function MessagesSection({ ctx, locale, searchParams }: SectionProps) {
  const t = await getTranslations('portal');
  const threads = (await loadTickets(ctx)).filter((tk) => tk.type === 'question');
  const selected = param(searchParams, 't');
  if (selected) {
    const ticket = threads.find((tk) => tk.id === selected);
    if (!ticket) notFound();
    return <TicketThread ticket={ticket} section="missatges" locale={locale} readOnly={ctx.mode === 'demo'} />;
  }
  return (
    <>
      <PageHeader title={t('messages.title')} description={t('messages.description')} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title={t('messages.threads')}>
          <TicketList tickets={threads} section="missatges" locale={locale} empty={t('messages.empty')} />
        </Panel>
        <Panel title={t('messages.new')}>
          <TicketForm mode="question" projects={[]} disabled={ctx.mode === 'demo'} />
        </Panel>
      </div>
    </>
  );
}
