import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { absoluteUrl } from '@/i18n/urls';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { pageMetadata, JsonLd } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';
import { PlanSpec } from '@/components/plans/plan-card';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'plans.meta' });
  return pageMetadata({ href: '/plans', locale, title: t('title'), description: t('description') });
}

export default async function PlansPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('plans');
  const tc = await getTranslations('common');
  const catalog = await loadPublicCatalog();
  const web = catalog.products.filter((p) => p.category === 'web' || p.category === 'bundle');
  const svc = catalog.products.filter((p) => ['crm', 'software', 'automation', 'ai'].includes(p.category));
  const addons = catalog.products.filter((p) => p.category === 'addon');

  return (
    <>
      <PageIntro title={t('title')} lead={t('lead')} />

      <section aria-labelledby="web-plans" className="container-site py-20 md:py-28">
        <h2 id="web-plans" className="wdth-semi text-3xl font-semibold">{t('webTitle')}</h2>
        <div className="mt-14 grid gap-x-8 gap-y-14 md:grid-cols-2 xl:grid-cols-4">
          {web.map((p) => <PlanSpec key={p.id} product={p} locale={locale} featured={p.highlight} />)}
        </div>
      </section>

      <section aria-labelledby="svc-plans" className="border-t border-line py-20 md:py-28">
        <div className="container-site">
          <h2 id="svc-plans" className="wdth-semi text-3xl font-semibold">{t('servicesTitle')}</h2>
          <div className="mt-14 grid gap-x-8 gap-y-14 md:grid-cols-2 xl:grid-cols-3">
            {svc.map((p) => <PlanSpec key={p.id} product={p} locale={locale} />)}
          </div>
        </div>
      </section>

      <section aria-labelledby="addons" className="blueprint border-y border-line bg-night-950/60 py-20">
        <div className="container-site grid gap-10 md:grid-cols-[1fr_2fr]">
          <h2 id="addons" className="wdth-semi text-3xl font-semibold">{t('addonsTitle')}</h2>
          <ul className="divide-y divide-line border-y border-line">
            {addons.map((a) => (
              <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-4 py-5">
                <div>
                  <p className="text-lg font-semibold">{a.name[locale]}</p>
                  <p className="text-mist">{a.summary[locale]}</p>
                </div>
                <p className="tabular whitespace-nowrap">
                  <span className="text-xl font-semibold">{formatEuros(a.monthlyPriceCents, locale)}</span>
                  <span className="text-mist">{tc('price.perMonth')}</span>
                </p>
              </li>
            ))}
            <li className="flex flex-wrap items-baseline justify-between gap-4 py-5">
              <p className="text-lg font-semibold">{locale === 'ca' ? 'Hora puntual de desenvolupament' : 'Hora puntual de desarrollo'}</p>
              <p className="tabular text-xl font-semibold">{formatEuros(catalog.terms.extraHourCents, locale)}<span className="text-base font-normal text-mist">/h</span></p>
            </li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="terms" className="container-site grid gap-10 py-20 md:grid-cols-[1fr_2fr] md:py-28">
        <h2 id="terms" className="wdth-semi text-3xl font-semibold">{t('termsTitle')}</h2>
        <div>
          <ul className="space-y-3 text-lg text-mist">
            {catalog.terms.notes[locale].map((n) => (
              <li key={n} className="border-l-2 border-cyan pl-4">{n}</li>
            ))}
          </ul>
          <Link href="/condicions" className="mt-8 inline-block text-cyan underline underline-offset-4">{t('fullTerms')}</Link>
          <div className="mt-14 rounded-xl border border-line p-7">
            <h3 className="text-xl font-semibold">{t('customTitle')}</h3>
            <p className="mt-2 text-mist">{t('customText')}</p>
            <Link href="/configurador" className="mt-5 inline-flex rounded-full bg-electric px-6 py-3 font-medium text-white hover:bg-electric-400">{tc('cta.configure')}</Link>
          </div>
        </div>
      </section>

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'OfferCatalog',
          name: t('meta.title'),
          url: absoluteUrl('/plans', locale),
          itemListElement: catalog.products.map((p) => ({
            '@type': 'Offer',
            name: p.name[locale],
            description: p.summary[locale],
            priceCurrency: 'EUR',
            priceSpecification: { '@type': 'UnitPriceSpecification', price: (p.monthlyPriceCents / 100).toFixed(2), priceCurrency: 'EUR', unitCode: 'MON', valueAddedTaxIncluded: false },
          })),
        }}
      />
    </>
  );
}
