import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { buttonClass, EmptyState, PageHeader, Panel, Table } from '@/components/admin/ui';
import { features } from '@/lib/env';
import { StatusBadge } from '../_components/status';
import { BillingPortalButton } from '../_components/billing-portal-button';
import { loadSubscriptions } from '../_lib/data';
import { formatDate, formatEuros } from '../_lib/format';
import { portalHref } from '../_lib/sections';
import type { SectionProps } from './types';

export async function ServicesSection({ ctx, locale }: SectionProps) {
  const t = await getTranslations('portal');
  const subs = await loadSubscriptions(ctx);
  const canManage = ctx.mode === 'live' && features.stripe;
  return (
    <>
      <PageHeader
        title={t('services.title')}
        description={t('services.description')}
        actions={
          <>
            {canManage ? <BillingPortalButton locale={locale} label={t('invoices.portalButton')} /> : null}
            <Link href={portalHref('ampliar', locale)} className={buttonClass('secondary')}>{t('nav.ampliar')}</Link>
          </>
        }
      />
      {!subs.length ? (
        <EmptyState title={t('services.empty')} />
      ) : (
        <div className="space-y-6">
          {subs.map((s) => (
            <Panel key={s.id} title={t('services.subscription', { date: formatDate(s.created_at, locale) })} actions={<StatusBadge status={s.status} label={t(`status.subscription.${s.status}`)} />}>
              <Table head={[t('services.item'), t('services.quantity'), t('services.monthly')]}>
                {s.items.map((item, i) => (
                  <tr key={`${item.productId}-${i}`}>
                    <td className="px-4 py-3">{item.name}</td>
                    <td className="tabular px-4 py-3">{item.quantity}</td>
                    <td className="tabular px-4 py-3">{formatEuros(item.unitAmountCents * item.quantity, locale)}</td>
                  </tr>
                ))}
              </Table>
              <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
                <p>
                  <span className="text-mist">{t('services.total')}: </span>
                  <strong className="tabular">{formatEuros(s.monthly_net_cents, locale)}</strong> <span className="text-mist">{t('common.exclVatPerMonth')}</span>
                </p>
                <p className="text-mist">
                  {s.cancel_at
                    ? t('services.cancelsOn', { date: formatDate(s.cancel_at, locale) })
                    : s.current_period_end && s.status !== 'canceled'
                      ? t('services.renews', { date: formatDate(s.current_period_end, locale) })
                      : null}
                </p>
              </div>
            </Panel>
          ))}
        </div>
      )}
      {canManage ? <p className="mt-6 text-sm text-mist">{t('services.manageHint')}</p> : null}
    </>
  );
}
