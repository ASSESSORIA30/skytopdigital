import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { absoluteUrl } from '@/i18n/urls';
import { services, serviceBySlug } from '@/content/services';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { pageMetadata, JsonLd, breadcrumbJsonLd } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';
import { PlanSpec } from '@/components/plans/plan-card';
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

  return (
    <>
      <SetAlternates alternates={{ [other]: getPathname({ href: { pathname: '/serveis/[slug]', params: { slug: s.slug[other] } }, locale: other }) }} />
      <PageIntro
        eyebrow={<Link href="/serveis" className="hover:text-ice">{t('allServices')}</Link>}
        title={s.headline[locale]}
        lead={s.intro[locale]}
      />

      <section aria-labelledby="builds" className="container-site grid gap-10 py-20 md:grid-cols-[1fr_2fr] md:py-28">
        <h2 id="builds" className="wdth-semi text-3xl font-semibold">{t('builds')}</h2>
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {s.builds[locale].map((b) => (
            <div key={b.title} className="border-t border-line pt-5">
              <dt className="text-xl font-semibold">{b.title}</dt>
              <dd className="mt-2 text-mist">{b.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="process" className="blueprint border-y border-line bg-night-950/60 py-20 md:py-28">
        <div className="container-site">
          <h2 id="process" className="wdth-semi text-3xl font-semibold">{t('process')}</h2>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
            {s.process[locale].map((step, i) => (
              <li key={step.title} className="bg-night-900 p-7">
                <span className="tabular text-sm text-cyan">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-4 text-xl font-semibold">{step.title}</h3>
                <p className="mt-2 text-mist">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {products.length ? (
        <section aria-labelledby="plans" className="container-site py-20 md:py-28">
          <h2 id="plans" className="wdth-semi text-3xl font-semibold">{t('plans')}</h2>
          <div className={`mt-14 grid gap-x-8 gap-y-14 ${products.length > 2 ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-2'}`}>
            {products.map((p) => <PlanSpec key={p.id} product={p} locale={locale} featured={p.highlight} />)}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="faq" className="border-t border-line py-20 md:py-28">
        <div className="container-site grid gap-10 md:grid-cols-[1fr_2fr]">
          <h2 id="faq" className="wdth-semi text-3xl font-semibold">{t('faq')}</h2>
          <div className="divide-y divide-line border-y border-line">
            {s.faqs[locale].map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium">
                  {f.q}
                  <span aria-hidden className="text-2xl text-cyan transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-[65ch] text-mist">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line py-16">
        <div className="container-site flex flex-wrap items-center justify-between gap-6">
          <Link href="/configurador" className="rounded-full bg-electric px-7 py-4 font-medium text-white hover:bg-electric-400">{tc('cta.configure')}</Link>
          <Link href={{ pathname: '/serveis/[slug]', params: { slug: next.slug[locale] } }} className="group text-right">
            <span className="block text-sm text-mist">{t('nextService')}</span>
            <span className="wdth-expanded text-3xl font-bold group-hover:text-cyan-200">{next.short[locale]}</span>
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
