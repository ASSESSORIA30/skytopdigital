import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { absoluteUrl } from '@/i18n/urls';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { pageMetadata, JsonLd } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';
import { PlanSheet } from '@/components/pricing/plan-sheet';

const PUBLIC = ['web-essential', 'web-premium', 'web-signature'];

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'plans.meta' });
  return pageMetadata({ href: '/plans', locale, title: t('title'), description: t('description') });
}

export default async function PricingPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('plans');
  const catalog = await loadPublicCatalog();
  const items = t.raw('customItems') as string[];
  return (
    <>
      <PageIntro eyebrow={t('eyebrow')} title={t('title')} lead={<><span className="text-ink">{t('claim')}</span> {t('lead')}</>} />
      <section aria-labelledby="compare-title" className="container-site -mt-4 pb-20">
        <h2 id="compare-title" className="sr-only">{t('compareTitle')}</h2>
        <PlanSheet products={catalog.products} locale={locale} variant="full" />
      </section>

      <section aria-labelledby="custom-title" className="container-site pb-24">
        <div className="grid gap-10 rounded-[2.5rem] bg-white p-8 shadow-[0_0_0_1px_rgb(10_26_58/0.06),0_40px_80px_-50px_rgb(0_60_140/0.4)] md:p-14 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h2 id="custom-title" className="text-4xl font-light tracking-[-0.03em] text-ink md:text-5xl">{t('customTitle')}</h2>
            <p className="mt-5 max-w-[52ch] text-lg text-ink-soft">{t('customText')}</p>
            <Link href="/configurador" className="mt-8 inline-flex rounded-full bg-action px-7 py-4 font-medium text-white hover:bg-action-hover">{t('customCta')}</Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.map((i) => (
              <li key={i} className="rounded-2xl bg-sky-50 px-5 py-4 font-medium text-ink">{i}</li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="terms-title" className="container-site grid gap-10 pb-28 md:grid-cols-[1fr_2fr]">
        <h2 id="terms-title" className="text-3xl font-light tracking-tight text-ink">{t('termsTitle')}</h2>
        <div>
          <ul className="space-y-3 text-lg text-ink-soft">
            {catalog.terms.notes[locale].map((n) => <li key={n} className="border-l-2 border-action pl-4">{n}</li>)}
            <li className="border-l-2 border-action pl-4">{t('extraHour', { price: formatEuros(catalog.terms.extraHourCents, locale) })}</li>
          </ul>
          <Link href="/condicions" className="mt-8 inline-block font-medium text-action underline underline-offset-4">{t('fullTerms')}</Link>
        </div>
      </section>

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'OfferCatalog',
          name: t('meta.title'),
          url: absoluteUrl('/plans', locale),
          itemListElement: catalog.products.filter((p) => PUBLIC.includes(p.id)).map((p) => ({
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
