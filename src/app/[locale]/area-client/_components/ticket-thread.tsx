import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Badge, cx, Panel } from '@/components/admin/ui';
import type { PortalTicket } from '@/lib/demo/portal';
import { formatDate, statusMarker } from '../_lib/format';
import { portalHref, type Section } from '../_lib/sections';
import { ReplyForm } from './portal-forms';
import { StatusBadge } from './status';

const CLOSED = new Set(['resolved', 'closed']);

export async function TicketList({ tickets, section, locale, empty }: { tickets: PortalTicket[]; section: Section; locale: 'ca' | 'es'; empty: string }) {
  const t = await getTranslations('portal');
  if (!tickets.length) return <p className="text-sm text-mist">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {tickets.map((tk) => (
        <li key={tk.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <Link href={portalHref(section, locale, { t: tk.id })} className="font-medium text-ice underline-offset-4 hover:underline">
              {tk.title}
            </Link>
            <p className="text-xs text-mist">
              {t(`status.ticketType.${tk.type}`)} · {formatDate(tk.created_at, locale)}
            </p>
          </div>
          <StatusBadge status={tk.status} label={t(`status.ticket.${tk.status}`)} />
        </li>
      ))}
    </ul>
  );
}

export async function TicketThread({ ticket, section, locale, readOnly }: { ticket: PortalTicket; section: Section; locale: 'ca' | 'es'; readOnly: boolean }) {
  const t = await getTranslations('portal');
  return (
    <div className="space-y-6">
      <Link href={portalHref(section, locale)} className="inline-flex min-h-6 items-center text-sm text-cyan">← {t('common.back')}</Link>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <h1 className="wdth-semi text-2xl font-semibold tracking-tight">{ticket.title}</h1>
        <StatusBadge status={ticket.status} label={t(`status.ticket.${ticket.status}`)} />
      </div>
      <Panel>
        <dl className="mb-4 grid gap-2 text-sm sm:grid-cols-3">
          <div><dt className="text-mist">{t('requests.type')}</dt><dd>{t(`status.ticketType.${ticket.type}`)}</dd></div>
          <div><dt className="text-mist">{t('requests.priority')}</dt><dd>{t(`status.priority.${ticket.priority}`)}</dd></div>
          <div><dt className="text-mist">{t('requests.createdAt')}</dt><dd>{formatDate(ticket.created_at, locale, true)}</dd></div>
        </dl>
        <p className="whitespace-pre-wrap text-sm">{ticket.body}</p>
      </Panel>

      <section aria-labelledby="thread-title">
        <h2 id="thread-title" className="mb-3 text-sm font-semibold">{t('requests.history')}</h2>
        <ol className="space-y-3">
          <li className="text-xs text-mist">{formatDate(ticket.created_at, locale, true)} · {t('requests.historyCreated')}</li>
          {ticket.messages.map((m) => {
            const marker = statusMarker(m.body);
            if (marker) {
              return (
                <li key={m.id} className="flex flex-wrap items-center gap-2 text-xs text-mist">
                  <span>{formatDate(m.created_at, locale, true)} · {t('requests.historyStatus')}</span>
                  <Badge>{t.has(`status.ticket.${marker}`) ? t(`status.ticket.${marker}`) : marker}</Badge>
                </li>
              );
            }
            return (
              <li key={m.id} className={cx('max-w-2xl rounded-lg border p-3 text-sm', m.mine ? 'ml-auto border-electric/40 bg-electric/5' : 'border-line bg-night-800/60')}>
                <p className="mb-1 text-xs text-mist">{m.mine ? t('common.you') : t('common.team')} · {formatDate(m.created_at, locale, true)}</p>
                <p className="whitespace-pre-wrap">{m.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {CLOSED.has(ticket.status) ? (
        <p className="text-sm text-mist">{t('requests.closedHint')}</p>
      ) : (
        <Panel title={t('requests.reply')}>
          <ReplyForm ticketId={ticket.id} disabled={readOnly} />
        </Panel>
      )}
    </div>
  );
}
