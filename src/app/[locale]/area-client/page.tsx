import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { buttonClass, EmptyState, PageHeader, Panel, Stat } from '@/components/admin/ui';
import { ProgressBar, StatusBadge } from './_components/status';
import { getPortalContext, loadInvoices, loadProjects, loadSubscriptions, loadTickets } from './_lib/data';
import { formatDate, formatEuros } from './_lib/format';
import { portalHref } from './_lib/sections';

const BILLABLE = new Set(['active', 'trialing', 'past_due']);
const OPEN_TICKETS = new Set(['open', 'in_progress', 'waiting_client']);

export default async function PortalOverview({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations('portal');
  const ctx = await getPortalContext(locale);
  if (ctx.mode !== 'demo' && ctx.mode !== 'live') return null;

  const [subs, invoices, projects, tickets] = await Promise.all([loadSubscriptions(ctx), loadInvoices(ctx), loadProjects(ctx), loadTickets(ctx)]);
  const billable = subs.filter((s) => BILLABLE.has(s.status));
  const items = billable.flatMap((s) => s.items);
  const monthly = billable.reduce((sum, s) => sum + s.monthly_net_cents, 0);
  const nextRenewal = billable
    .map((s) => s.current_period_end)
    .filter((d): d is string => Boolean(d))
    .sort()[0];
  const pending = invoices.filter((i) => i.status === 'open' || i.status === 'uncollectible');
  const pastDue = subs.some((s) => s.status === 'past_due' || s.status === 'unpaid');
  const openTickets = tickets.filter((tk) => OPEN_TICKETS.has(tk.status));

  return (
    <>
      <PageHeader title={t('overview.title')} description={t('overview.description')} />
      {pastDue || pending.length ? (
        <p role="alert" className="mb-6 rounded-xl border border-danger/25 bg-[#fde8e8] px-4 py-3 text-sm text-danger">
          {t('overview.pendingPayment', { count: pending.length })}{' '}
          <Link href={portalHref('factures', locale)} className="underline underline-offset-4">{t('overview.goToInvoices')}</Link>
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={t('overview.services')} value={items.length} />
        <Stat label={t('overview.monthlyFee')} value={formatEuros(monthly, locale)} hint={t('common.exclVatPerMonth')} />
        <Stat
          label={t('overview.nextInvoice')}
          value={nextRenewal ? formatDate(nextRenewal, locale) : '—'}
          hint={nextRenewal ? t('overview.nextInvoiceHint', { amount: formatEuros(monthly, locale) }) : t('overview.nextInvoiceNone')}
        />
        <Stat label={t('overview.openRequests')} value={openTickets.length} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title={t('overview.servicesTitle')} actions={<Link href={portalHref('serveis', locale)} className="text-sm text-electric-ink">{t('common.viewAll')}</Link>}>
          {items.length ? (
            <ul className="divide-y divide-line">
              {items.map((item, i) => (
                <li key={`${item.productId}-${i}`} className="flex items-center justify-between gap-4 py-2 text-sm">
                  <span>{item.name}{item.quantity > 1 ? ` × ${item.quantity}` : ''}</span>
                  <span className="tabular text-mist">{formatEuros(item.unitAmountCents * item.quantity, locale)} {t('common.exclVatPerMonth')}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t('services.empty')}>
              <Link href={portalHref('ampliar', locale)} className={buttonClass('secondary')}>{t('nav.ampliar')}</Link>
            </EmptyState>
          )}
        </Panel>

        <Panel title={t('overview.projectTitle')} actions={<Link href={portalHref('projecte', locale)} className="text-sm text-electric-ink">{t('common.viewAll')}</Link>}>
          {projects.length ? (
            <ul className="space-y-5">
              {projects.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{p.name}</p>
                    <StatusBadge status={p.status} label={t(`status.project.${p.status}`)} />
                  </div>
                  <ProgressBar value={p.progress} label={t('project.progress')} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-mist">{t('project.empty')}</p>
          )}
        </Panel>
      </div>
    </>
  );
}
