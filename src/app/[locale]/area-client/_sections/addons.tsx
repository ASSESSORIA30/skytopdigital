import { getTranslations } from 'next-intl/server';
import { Badge, Button, PageHeader, Panel } from '@/components/admin/ui';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { features } from '@/lib/env';
import { isSelfServe } from '@/lib/stripe/billing';
import { AddonRequestForm } from '../_components/portal-forms';
import { FormMessage } from '../_components/form';
import { loadSubscriptions } from '../_lib/data';
import { formatEuros } from '../_lib/format';
import { param, type SectionProps } from './types';

const ROUTE_ERRORS = new Set(['billing_unavailable', 'no_client', 'stripe_error', 'not_purchasable', 'already_contracted', 'missing_requirement', 'conflict', 'invalid']);
const ACTIVE = new Set(['active', 'trialing', 'past_due', 'incomplete']);

export async function AddonsSection({ ctx, locale, searchParams }: SectionProps) {
  const t = await getTranslations('portal');
  const [catalog, subs] = await Promise.all([loadPublicCatalog(), loadSubscriptions(ctx)]);
  const owned = new Set(subs.filter((s) => ACTIVE.has(s.status)).flatMap((s) => s.items.map((i) => i.productId)).filter(Boolean));
  const available = catalog.products.filter((p) => !owned.has(p.id) && p.billing === 'monthly');
  const addons = available.filter((p) => p.category === 'addon');
  const services = available.filter((p) => p.category !== 'addon' && p.category !== 'web' && p.category !== 'bundle');
  const checkout = param(searchParams, 'checkout');
  const error = param(searchParams, 'error');
  const canCheckout = ctx.mode === 'live' && features.stripe;

  const card = (p: (typeof available)[number]) => {
    const selfServe = canCheckout && isSelfServe(p);
    return (
      <li key={p.id}>
        <Panel title={p.name[locale]} actions={p.priceIsFrom ? <Badge tone="info">{t('addons.fromPrice')}</Badge> : null}>
          <p className="text-sm text-mist">{p.summary[locale]}</p>
          <p className="mt-3">
            <strong className="tabular text-xl">{p.priceIsFrom ? t('addons.from', { amount: formatEuros(p.monthlyPriceCents, locale) }) : formatEuros(p.monthlyPriceCents, locale)}</strong>{' '}
            <span className="text-sm text-mist">{t('common.exclVatPerMonth')}</span>
          </p>
          {p.minTermMonths ? <p className="mt-1 text-xs text-mist">{t('addons.minTerm', { count: p.minTermMonths })}</p> : null}
          {p.includes[locale].length ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-mist">
              {p.includes[locale].slice(0, 5).map((line) => <li key={line}>{line}</li>)}
            </ul>
          ) : null}
          <div className="mt-4">
            {selfServe ? (
              <form action="/api/stripe/checkout" method="post" className="space-y-3">
                <input type="hidden" name="productId" value={p.id} />
                <input type="hidden" name="locale" value={locale} />
                {p.units.map((u) => (
                  <div key={u.key}>
                    <label htmlFor={`${p.id}-${u.key}`} className="mb-1 block text-sm font-medium">{u.label[locale]}</label>
                    <input
                      id={`${p.id}-${u.key}`}
                      name={`units.${u.key}`}
                      type="number"
                      inputMode="numeric"
                      min={u.included}
                      max={u.max}
                      step={u.step}
                      defaultValue={u.included}
                      aria-describedby={`${p.id}-${u.key}-hint`}
                      className="min-h-10 w-28 rounded-md border border-line-strong bg-night-900 px-3 text-sm"
                    />
                    <p id={`${p.id}-${u.key}-hint`} className="mt-1 text-xs text-mist">
                      {t('addons.unitHint', { included: u.included, price: formatEuros(u.unitPriceCents, locale), max: u.max })}
                    </p>
                  </div>
                ))}
                <Button type="submit">{t('addons.checkout')}</Button>
                <p className="text-xs text-mist">{t('addons.checkoutHint')}</p>
              </form>
            ) : (
              <AddonRequestForm productId={p.id} productName={p.name[locale]} locale={locale} disabled={ctx.mode === 'demo'} />
            )}
          </div>
        </Panel>
      </li>
    );
  };

  return (
    <>
      <PageHeader title={t('addons.title')} description={t('addons.description')} />
      {checkout === 'success' ? <div className="mb-6"><FormMessage tone="success">{t('addons.checkoutSuccess')}</FormMessage></div> : null}
      {checkout === 'cancel' ? <div className="mb-6"><FormMessage tone="error">{t('addons.checkoutCancel')}</FormMessage></div> : null}
      {error && ROUTE_ERRORS.has(error) ? <div className="mb-6"><FormMessage tone="error">{t(`errors.${error}`)}</FormMessage></div> : null}
      {ctx.mode === 'live' && !features.stripe ? <p className="mb-6 text-sm text-mist">{t('addons.requestOnly')}</p> : null}
      <h2 className="mb-3 text-lg font-semibold">{t('addons.addonsTitle')}</h2>
      {addons.length ? <ul className="grid gap-4 md:grid-cols-2">{addons.map(card)}</ul> : <p className="text-sm text-mist">{t('addons.none')}</p>}
      <h2 className="mt-10 mb-3 text-lg font-semibold">{t('addons.servicesTitle')}</h2>
      {services.length ? <ul className="grid gap-4 md:grid-cols-2">{services.map(card)}</ul> : <p className="text-sm text-mist">{t('addons.none')}</p>}
      <p className="mt-6 text-xs text-mist">{catalog.terms.notes[locale][0]}</p>
    </>
  );
}
