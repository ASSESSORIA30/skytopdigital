import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { absoluteUrl } from '@/i18n/urls';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { pageMetadata, JsonLd } from '@/lib/seo';
import { DisplayTitle, Eyebrow, SkyStage, ArrowIcon } from '@/components/commerce/sky-stage';
import { PlanRail, PlanShowcase } from '@/components/plans/plan-showcase';
import { CompareTable } from '@/components/plans/compare-table';
import { ServiceRows } from '@/components/plans/service-rows';
import { AddonTray } from '@/components/plans/addon-tray';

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
  const termMonths = catalog.terms.standardWebMinTermMonths;
  const facts = [t('facts.setup'), t('facts.term', { months: termMonths }), t('facts.hours'), t('facts.vat')];

  return (
    <>
      <SkyStage as="header" className="pb-20 pt-[calc(var(--header-h)+3.5rem)] md:pb-28 md:pt-[calc(var(--header-h)+5.5rem)]">
        <div className="container-site">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-end">
            <div>
              <Eyebrow>{t('eyebrow')}</Eyebrow>
              <div className="mt-6">
                <DisplayTitle line1={t('title1')} line2={t('title2')} />
              </div>
              <p className="mt-7 max-w-[56ch] text-lg leading-relaxed text-ink-soft md:text-xl">{t('lead')}</p>
            </div>
            <ul className="grid grid-cols-2 gap-3">
              {facts.map((f, i) => (
                <li key={f} className="glass-soft flex items-start gap-3 rounded-2xl p-3.5 text-sm sm:p-4 sm:text-[0.95rem] font-medium text-ink">
                  <span aria-hidden className="tabular hidden h-7 w-7 shrink-0 sm:grid place-items-center rounded-full bg-white text-xs text-electric-ink shadow-sm">{String(i + 1).padStart(2, '0')}</span>
                  {f}
                </li>
              ))}
            </ul>
          </div>

          <section aria-labelledby="web-plans" className="mt-16 md:mt-24">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="web-plans" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('webTitle')}</h2>
              <p className="max-w-[48ch] text-ink-soft">{t('webLead')}</p>
            </div>
            <div className="mt-8">
              <PlanRail plans={web} locale={locale} />
            </div>
            <div className="mt-10">
              <PlanShowcase plans={web} locale={locale} termMonths={termMonths} />
            </div>
          </section>
        </div>
      </SkyStage>

      <section id="compare" aria-labelledby="compare-title" className="container-site scroll-mt-24 py-20 md:py-28">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 id="compare-title" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('compare')}</h2>
          <p className="text-ink-soft">{t('compareLead')}</p>
        </div>
        <div className="relative">
          <div aria-hidden className="absolute inset-x-10 -inset-y-6 -z-10 rounded-[3rem] bg-[radial-gradient(50%_60%_at_50%_50%,rgb(191_227_255/0.7),transparent_75%)]" />
          <CompareTable plans={web} locale={locale} />
        </div>
      </section>

      <section aria-labelledby="svc-plans" className="container-site pb-20 md:pb-28">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] lg:gap-14">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
            <h2 id="svc-plans" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('servicesTitle')}</h2>
            <p className="mt-4 max-w-[40ch] text-ink-soft">{t('servicesLead')}</p>
          </div>
          <ServiceRows products={svc} locale={locale} />
        </div>
      </section>

      <SkyStage as="section" fadeTop aria-labelledby="addons" className="py-24 md:py-32">
        <div className="container-site">
          <div className="mb-10 max-w-3xl">
            <h2 id="addons" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('tray.title')}</h2>
            <p className="mt-4 text-lg text-ink-soft">{t('tray.lead')}</p>
          </div>
          <AddonTray catalog={catalog} />
          <p className="glass-soft mt-8 inline-flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-full px-5 py-2.5 text-ink">
            <span className="font-medium">{t('extraHour')}</span>
            <span className="tabular font-semibold">{formatEuros(catalog.terms.extraHourCents, locale)}<span className="font-normal text-ink-soft">/h · {tc('price.noVat')}</span></span>
          </p>
        </div>
      </SkyStage>

      <section aria-labelledby="terms" className="container-site grid gap-10 py-20 md:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] md:py-28 lg:gap-14">
        <h2 id="terms" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('termsTitle')}</h2>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div>
            <ul className="space-y-3 text-lg text-ink-soft">
              {catalog.terms.notes[locale].map((n) => (
                <li key={n} className="flex gap-3">
                  <span aria-hidden className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-electric" />
                  {n}
                </li>
              ))}
            </ul>
            <Link href="/condicions" className="mt-8 inline-block font-medium text-electric-ink underline underline-offset-4 hover:text-navy">{t('fullTerms')}</Link>
          </div>
          <div className="glass-tint glass-rim rounded-[1.75rem] p-7">
            <h3 className="text-xl font-semibold text-ink">{t('customTitle')}</h3>
            <p className="mt-2 text-ink-soft">{t('customText')}</p>
            <Link href="/configurador" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-action px-6 font-medium text-white hover:bg-action-hover">
              {tc('cta.configure')}
              <ArrowIcon />
            </Link>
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
