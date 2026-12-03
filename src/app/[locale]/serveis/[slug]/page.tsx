import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link, getPathname } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { absoluteUrl } from '@/i18n/urls';
import { services, serviceBySlug } from '@/content/services';
import { mediaFor, projectBySlug } from '@/content/portfolio';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { pageMetadata, JsonLd, breadcrumbJsonLd } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';
import { PlanSheet } from '@/components/pricing/plan-sheet';
import { ProjectStage } from '@/components/showcase/project-stage';
import { SetAlternates } from '@/components/site/alternates';

type Params = Promise<{ locale: Locale; slug: string }>;
/** Real project that best illustrates each service (shown only when its real media exists). */
const RELATED: Record<string, string> = { web: 'modulardom', software: 'crm-assessoria', ai: 'whatsapp-ia' };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => services.map((s) => ({ locale, slug: s.slug[locale] })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const s = serviceBySlug(slug, locale);
  if (!s) return {};
  const meta = pageMetadata({ href: { pathname: '/serveis/[slug]', params: { slug } }, locale, title: s.seoTitle[locale], description: s.seoDescription[locale] });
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
  const catalog = await loadPublicCatalog();
  const other: Locale = locale === 'ca' ? 'es' : 'ca';
  const url = absoluteUrl({ pathname: '/serveis/[slug]', params: { slug } }, locale);
  const related = projectBySlug(RELATED[s.key] ?? '');
  const showRelated = related && mediaFor(related.slug).cover;
  const next = services[(services.indexOf(s) + 1) % services.length]!;

  return (
    <>
      <SetAlternates alternates={{ [other]: getPathname({ href: { pathname: '/serveis/[slug]', params: { slug: s.slug[other] } }, locale: other }) }} />
      <PageIntro eyebrow={<Link href="/serveis" className="hover:underline">{t('allServices')}</Link>} title={s.headline[locale]} lead={s.intro[locale]}>
        <Link href="/configurador" className="mt-9 inline-flex rounded-full bg-action px-7 py-4 font-medium text-white hover:bg-action-hover">{t('cta')}</Link>
      </PageIntro>

      {showRelated ? (
        <section aria-label={t('related')} className="container-site pb-20">
          <p className="mb-6 text-sm font-medium text-electric-ink">{t('related')}: {related.name}</p>
          <ProjectStage project={related} locale={locale} />
        </section>
      ) : null}

      <section aria-labelledby="builds" className="container-site grid gap-10 py-16 md:grid-cols-[1fr_2fr]">
        <h2 id="builds" className="text-3xl font-light tracking-tight text-ink">{t('builds')}</h2>
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {s.builds[locale].map((b) => (
            <div key={b.title} className="border-t border-line pt-5">
              <dt className="text-xl font-semibold text-ink">{b.title}</dt>
              <dd className="mt-2 text-ink-soft">{b.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="process" className="container-site py-16">
        <h2 id="process" className="text-3xl font-light tracking-tight text-ink">{t('process')}</h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-4">
          {s.process[locale].map((step, i) => (
            <li key={step.title} className="rounded-[1.8rem] bg-white p-7 shadow-[0_0_0_1px_rgb(10_26_58/0.06)]">
              <span className="tabular text-sm font-semibold text-action">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-4 text-xl font-semibold text-ink">{step.title}</h3>
              <p className="mt-2 text-ink-soft">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {s.customQuote ? (
        <section className="container-site py-16">
          <div className="rounded-[2.5rem] bg-navy p-10 text-white md:p-14">
            <p className="text-2xl font-light md:text-3xl">{t('customLead')}</p>
            <Link href="/configurador" className="mt-8 inline-flex rounded-full bg-white px-7 py-4 font-medium text-navy hover:bg-sky-50">{t('cta')}</Link>
          </div>
        </section>
      ) : (
        <section aria-labelledby="plans" className="container-site py-16">
          <h2 id="plans" className="mb-12 text-3xl font-light tracking-tight text-ink">{t('plans')}</h2>
          <PlanSheet products={catalog.products} locale={locale} variant="full" />
        </section>
      )}

      <section aria-labelledby="faq" className="container-site grid gap-10 py-16 md:grid-cols-[1fr_2fr]">
        <h2 id="faq" className="text-3xl font-light tracking-tight text-ink">{t('faq')}</h2>
        <div className="divide-y divide-line border-y border-line">
          {s.faqs[locale].map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium text-ink">
                {f.q}
                <span aria-hidden className="text-2xl text-action transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-[65ch] text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="container-site flex flex-wrap items-center justify-between gap-6 py-16">
        <Link href="/configurador" className="rounded-full bg-action px-7 py-4 font-medium text-white hover:bg-action-hover">{t('cta')}</Link>
        <Link href={{ pathname: '/serveis/[slug]', params: { slug: next.slug[locale] } }} className="group text-right">
          <span className="block text-sm text-ink-soft">{t('nextService')}</span>
          <span className="text-2xl font-light tracking-tight text-ink group-hover:text-electric-ink">{next.name[locale]}</span>
        </Link>
      </section>

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: s.name[locale],
          description: s.seoDescription[locale],
          url,
          areaServed: 'ES',
          ...(s.customQuote
            ? {}
            : {
                offers: s.productIds.map((id) => catalog.products.find((p) => p.id === id)).filter((p) => p !== undefined).map((p) => ({
                  '@type': 'Offer',
                  name: p.name[locale],
                  priceCurrency: 'EUR',
                  priceSpecification: { '@type': 'UnitPriceSpecification', price: (p.monthlyPriceCents / 100).toFixed(2), priceCurrency: 'EUR', unitCode: 'MON', valueAddedTaxIncluded: false },
                })),
              }),
        }}
      />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: s.faqs[locale].map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
      <JsonLd data={breadcrumbJsonLd([{ name: 'SkyTopDigital', url: absoluteUrl('/', locale) }, { name: t('meta.title'), url: absoluteUrl('/serveis', locale) }, { name: s.name[locale], url }])} />
    </>
  );
}
