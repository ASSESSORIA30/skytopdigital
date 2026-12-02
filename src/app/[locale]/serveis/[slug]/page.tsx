import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { absoluteUrl } from '@/i18n/urls';
import { services, serviceBySlug } from '@/content/services';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { pageMetadata, JsonLd, breadcrumbJsonLd } from '@/lib/seo';
import { PlanSpec } from '@/components/plans/plan-spec';
import { solutions } from '@/content/solutions';
import { ArrowIcon, Eyebrow, SkyStage } from '@/components/commerce/sky-stage';
import { ServiceVisual } from '@/components/solutions/service-visual';
import { SolutionRows } from '@/components/solutions/solution-rows';
import { SetAlternates } from '@/components/site/alternates';
import { getPathname } from '@/i18n/navigation';

type Params = Promise<{ locale: Locale; slug: string }>;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => services.map((s) => ({ locale, slug: s.slug[locale] })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const s = serviceBySlug(slug, locale);
  if (!s) return {};
  const meta = pageMetadata({ href: { pathname: '/serveis/[slug]', params: { slug } }, locale, title: s.seoTitle[locale], description: s.seoDescription[locale] });
  // Alternates must point to each language's own slug.
  meta.alternates = {
    canonical: absoluteUrl({ pathname: '/serveis/[slug]', params: { slug: s.slug[locale] } }, locale),
    languages: {
      ca: absoluteUrl({ pathname: '/serveis/[slug]', params: { slug: s.slug.ca } }, 'ca'),
      es: absoluteUrl({ pathname: '/serveis/[slug]', params: { slug: s.slug.es } }, 'es'),
      'x-default': absoluteUrl({ pathname: '/serveis/[slug]', params: { slug: s.slug.ca } }, 'ca'),
    },
  };
  return meta;
}

export default async function ServicePage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const s = serviceBySlug(slug, locale);
  if (!s) notFound();
  const t = await getTranslations('services');
  const tc = await getTranslations('common');
  const catalog = await loadPublicCatalog();
  const products = s.productIds.map((id) => catalog.products.find((p) => p.id === id)).filter((p) => p !== undefined);
  const idx = services.indexOf(s);
  const next = services[(idx + 1) % services.length]!;
  const other: Locale = locale === 'ca' ? 'es' : 'ca';
  const url = absoluteUrl({ pathname: '/serveis/[slug]', params: { slug } }, locale);
  const own = solutions.filter((x) => x.service === s.key);

  return (
    <>
      <SetAlternates alternates={{ [other]: getPathname({ href: { pathname: '/serveis/[slug]', params: { slug: s.slug[other] } }, locale: other }) }} />
      <SkyStage as="header" className="pb-16 pt-[calc(var(--header-h)+3rem)] md:pb-24 md:pt-[calc(var(--header-h)+4.5rem)]">
        <div className="container-site grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <Link href="/serveis" className="inline-block rounded-full">
              <Eyebrow>{t('allServices')}</Eyebrow>
            </Link>
            <p className="mt-6 text-sm font-semibold uppercase tracking-[0.14em] text-electric-ink">{s.name[locale]}</p>
            <h1 className="mt-3 text-[clamp(2.4rem,1.2rem+4vw,5.2rem)] font-semibold leading-[1] tracking-[-0.04em] text-ink">{s.headline[locale]}</h1>
            <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-ink-soft">{s.intro[locale]}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={own[0] ? { pathname: '/configurador', query: { s: own[0].id } } : '/configurador'} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-action px-6 font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] hover:bg-action-hover">
                {tc('cta.configure')}
                <ArrowIcon />
              </Link>
              {products.length ? (
                <a href="#plans" className="inline-flex min-h-12 items-center rounded-full bg-white/75 px-5 font-medium text-ink ring-1 ring-ink/10 hover:bg-white">{t('plans')}</a>
              ) : null}
            </div>
          </div>
          <ServiceVisual kind={s.key} />
        </div>
      </SkyStage>

      <section aria-labelledby="builds" className="container-site grid gap-10 py-20 md:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] md:py-28 lg:gap-14">
        <h2 id="builds" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('builds')}</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          {s.builds[locale].map((b) => (
            <div key={b.title} className="glass glass-rim rounded-[1.4rem] p-6">
              <dt className="text-xl font-semibold text-ink">{b.title}</dt>
              <dd className="mt-2 text-ink-soft">{b.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {own.length ? (
        <section aria-labelledby="solutions" className="container-site grid gap-10 pb-20 md:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] md:pb-28 lg:gap-14">
          <div>
            <h2 id="solutions" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('solutionsTitle')}</h2>
            <p className="mt-4 max-w-[38ch] text-ink-soft">{t('solutionsLead')}</p>
          </div>
          <SolutionRows items={own} catalog={catalog} locale={locale} showService={false} />
        </section>
      ) : null}

      <SkyStage as="section" fadeTop aria-labelledby="process" className="py-24 md:py-32">
        <div className="container-site">
          <h2 id="process" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('process')}</h2>
          <ol className="relative mt-12 grid gap-4 md:grid-cols-4">
            <span aria-hidden className="absolute left-8 right-8 top-[2.1rem] hidden h-[2px] rounded-full bg-linear-to-r from-electric via-sky-300 to-sky-100 md:block" />
            {s.process[locale].map((step, i) => (
              <li key={step.title} className="glass glass-rim relative rounded-[1.4rem] p-6">
                <span className="tabular relative grid h-9 w-9 place-items-center rounded-full bg-action text-sm font-semibold text-white shadow-[0_0_0_6px_rgb(255_255_255/0.7)]">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-5 text-xl font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </SkyStage>

      {products.length ? (
        <section id="plans" aria-labelledby="plans-title" className="container-site scroll-mt-24 py-20 md:py-28">
          <h2 id="plans-title" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('plans')}</h2>
          <div className={`mt-12 grid items-stretch gap-6 ${products.length > 2 ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-2'}`}>
            {products.map((p) => <PlanSpec key={p.id} product={p} locale={locale} featured={p.highlight} />)}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="faq" className="container-site pb-20 md:pb-28">
        <div className="grid gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] lg:gap-14">
          <h2 id="faq" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('faq')}</h2>
          <div className="glass glass-rim divide-y divide-line rounded-[1.75rem] px-6 md:px-8">
            {s.faqs[locale].map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium text-ink">
                  {f.q}
                  <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sky-100 text-xl text-electric-ink transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-[65ch] text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="container-site pb-20">
        <div className="glass-tint glass-rim flex flex-wrap items-center justify-between gap-6 rounded-[2rem] p-6 md:p-10">
          <Link href="/configurador" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-action px-7 font-medium text-white hover:bg-action-hover">
            {tc('cta.configure')}
            <ArrowIcon />
          </Link>
          <Link href={{ pathname: '/serveis/[slug]', params: { slug: next.slug[locale] } }} className="group text-right">
            <span className="block text-sm text-ink-soft">{t('nextService')}</span>
            <span className="text-3xl font-semibold tracking-[-0.03em] text-ink group-hover:text-electric-ink">{next.name[locale]}</span>
          </Link>
        </div>
      </section>

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: s.name[locale],
          description: s.seoDescription[locale],
          url,
          provider: { '@id': `${absoluteUrl('/', 'ca').replace(/\/$/, '')}/#organization` },
          areaServed: 'ES',
          offers: products.map((p) => ({
            '@type': 'Offer',
            name: p.name[locale],
            priceCurrency: 'EUR',
            priceSpecification: { '@type': 'UnitPriceSpecification', price: (p.monthlyPriceCents / 100).toFixed(2), priceCurrency: 'EUR', unitCode: 'MON', valueAddedTaxIncluded: false, ...(p.priceIsFrom ? { minPrice: (p.monthlyPriceCents / 100).toFixed(2) } : {}) },
          })),
        }}
      />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: s.faqs[locale].map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
      <JsonLd data={breadcrumbJsonLd([{ name: 'SkyTopDigital', url: absoluteUrl('/', locale) }, { name: t('meta.title'), url: absoluteUrl('/serveis', locale) }, { name: s.name[locale], url }])} />
    </>
  );
}
