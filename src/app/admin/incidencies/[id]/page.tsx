import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStaff } from '@/lib/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { demoTickets } from '@/lib/demo/finance';
import { Badge, cx, PageHeader, Panel } from '@/components/admin/ui';
import { fmtDate, PRIORITY_LABEL, TICKET_STATUS_LABEL, TICKET_TYPE_LABEL } from '../../facturacio/_lib/shared';
import { fetchTicket, PRIORITY_TONE, STATUS_TONE } from '../_data';
import { StaffReplyForm, TicketUpdateForm } from '../ticket-forms';

export const metadata: Metadata = { title: 'Sol·licitud' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function TicketDetail({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireStaff();
  const { id } = await params;
  let ticket;
  if (ctx.demo) ticket = demoTickets.find((t) => t.id === id);
  else {
    if (!UUID.test(id)) notFound();
    const db = await createSupabaseServerClient();
    ticket = db ? await fetchTicket(db, id) : null;
  }
  if (!ticket) notFound();

  return (
    <>
      <Link href="/admin/incidencies" className="mb-4 inline-flex min-h-6 items-center text-sm text-cyan">← Tornar a la safata</Link>
      <PageHeader
        title={ticket.title}
        description={`${ticket.client_name} · ${TICKET_TYPE_LABEL[ticket.type]} · creada el ${fmtDate(ticket.created_at, true)}`}
        actions={
          <>
            <Badge tone={STATUS_TONE[ticket.status]}>{TICKET_STATUS_LABEL[ticket.status]}</Badge>
            <Badge tone={PRIORITY_TONE[ticket.priority]}>{PRIORITY_LABEL[ticket.priority]}</Badge>
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Panel title="Petició del client">
            <p className="whitespace-pre-wrap text-sm">{ticket.body}</p>
          </Panel>
          <section aria-labelledby="conv-title">
            <h2 id="conv-title" className="mb-3 text-sm font-semibold">Conversa i historial</h2>
            {ticket.messages.length ? (
              <ol className="space-y-3">
                {ticket.messages.map((m) => {
                  const marker = /^::status::([a-z_]+)$/.exec(m.body)?.[1];
                  if (marker) {
                    return (
                      <li key={m.id} className="text-xs text-mist">
                        {fmtDate(m.created_at, true)} · {m.author_name ?? 'Equip'} ha canviat l’estat a «{TICKET_STATUS_LABEL[marker] ?? marker}»
                      </li>
                    );
                  }
                  return (
                    <li
                      key={m.id}
                      className={cx(
                        'rounded-lg border p-3 text-sm',
                        m.internal ? 'border-warning/50 bg-warning/5' : m.author_is_staff ? 'border-electric/40 bg-electric/5' : 'border-line bg-night-800/60',
                      )}
                    >
                      <p className="mb-1 flex flex-wrap items-center gap-2 text-xs text-mist">
                        <span>{m.author_name ?? (m.author_is_staff ? 'Equip' : 'Client')}</span>
                        <span>· {fmtDate(m.created_at, true)}</span>
                        {m.internal ? <Badge tone="warning">Nota interna</Badge> : !m.author_is_staff ? <Badge tone="info">Client</Badge> : null}
                      </p>
                      <p className="whitespace-pre-wrap">{m.body}</p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-mist">Encara no hi ha missatges.</p>
            )}
          </section>
          <Panel title="Respondre">
            <StaffReplyForm ticketId={ticket.id} disabled={ctx.demo} />
          </Panel>
        </div>
        <Panel title="Gestió">
          <TicketUpdateForm
            ticketId={ticket.id}
            status={ticket.status}
            priority={ticket.priority}
            estimatedMinutes={ticket.estimated_minutes}
            statusOptions={Object.entries(TICKET_STATUS_LABEL)}
            priorityOptions={Object.entries(PRIORITY_LABEL)}
            disabled={ctx.demo}
          />
        </Panel>
      </div>
    </>
  );
}
