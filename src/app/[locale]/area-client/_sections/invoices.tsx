import { getTranslations } from 'next-intl/server';
import { EmptyState, PageHeader, Table } from '@/components/admin/ui';
import { features } from '@/lib/env';
import { BillingPortalButton } from '../_components/billing-portal-button';
import { FormMessage } from '../_components/form';
import { StatusBadge } from '../_components/status';
import { loadInvoices } from '../_lib/data';
import { formatDate, formatEuros } from '../_lib/format';
import { param, type SectionProps } from './types';

const ROUTE_ERRORS = new Set(['billing_unavailable', 'no_client', 'stripe_error']);

export async function InvoicesSection({ ctx, locale, searchParams }: SectionProps) {
  const t = await getTranslations('portal');
  const invoices = await loadInvoices(ctx);
  const error = param(searchParams, 'error');
  const pending = invoices.filter((i) => i.status === 'open' || i.status === 'uncollectible');
  const linkClass = 'inline-flex min-h-6 items-center text-electric-ink underline underline-offset-4';
  return (
    <>
      <PageHeader
        title={t('invoices.title')}
        description={t('invoices.description')}
        actions={ctx.mode === 'live' && features.stripe ? <BillingPortalButton locale={locale} label={t('invoices.portalButton')} /> : null}
      />
      {error && ROUTE_ERRORS.has(error) ? <div className="mb-6"><FormMessage tone="error">{t(`errors.${error}`)}</FormMessage></div> : null}
      {pending.length ? (
        <p role="status" className="mb-6 rounded-md border border-warning/25 bg-[#fff6e6] px-4 py-3 text-sm text-warning">
          {t('invoices.pendingNotice', { count: pending.length, amount: formatEuros(pending.reduce((s, i) => s + i.total_cents, 0), locale) })}
        </p>
      ) : null}
      {!invoices.length ? (
        <EmptyState title={t('invoices.empty')} />
      ) : (
        <Table head={[t('invoices.number'), t('invoices.issued'), t('invoices.net'), t('invoices.vat'), t('invoices.total'), t('invoices.status'), t('invoices.actions')]}>
          {invoices.map((i) => (
            <tr key={i.id}>
              <td className="px-4 py-3">{i.number ?? '—'}</td>
              <td className="px-4 py-3">{formatDate(i.issued_at, locale)}</td>
              <td className="tabular px-4 py-3">{formatEuros(i.net_cents, locale)}</td>
              <td className="tabular px-4 py-3">{formatEuros(i.vat_cents, locale)}</td>
              <td className="tabular px-4 py-3">{formatEuros(i.total_cents, locale)}</td>
              <td className="px-4 py-3"><StatusBadge status={i.status} label={t(`status.invoice.${i.status}`)} /></td>
              <td className="px-4 py-3">
                <span className="flex flex-wrap gap-3">
                  {i.hosted_url ? (
                    <a href={i.hosted_url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                      {i.status === 'open' ? t('invoices.pay') : t('invoices.viewOnline')}<span className="sr-only"> ({i.number}, {t('common.newTab')})</span>
                    </a>
                  ) : null}
                  {i.pdf_url ? (
                    <a href={i.pdf_url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                      PDF<span className="sr-only"> ({i.number}, {t('common.newTab')})</span>
                    </a>
                  ) : null}
                  {!i.hosted_url && !i.pdf_url ? <span className="text-mist">—</span> : null}
                </span>
              </td>
            </tr>
          ))}
        </Table>
      )}
      <p className="mt-4 text-xs text-mist">{t('invoices.netNote')}</p>
    </>
  );
}
