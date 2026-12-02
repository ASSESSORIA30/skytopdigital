import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { absoluteUrl } from '@/i18n/urls';
import { services } from '@/content/services';
import { solutionGroups, solutions, type SolutionGroup } from '@/content/solutions';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { pageMetadata, JsonLd } from '@/lib/seo';
import { ArrowIcon, DisplayTitle, Eyebrow, SkyStage } from '@/components/commerce/sky-stage';
import { ServiceVisual } from '@/components/solutions/service-visual';
import { SolutionRows, solutionFromCents } from '@/components/solutions/solution-rows';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'services.meta' });
  return pageMetadata({ href: '/serveis', locale, title: t('title'), description: t('description') });
}

const GROUPS = Object.keys(solutionGroups) as SolutionGroup[];

export default async function ServicesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('services');
  const tc = await getTranslations('common');
  const catalog = await loadPublicCatalog();
  const web = services.find((s) => s.key === 'web')!;
  const lead = solutions.find((s) => s.id === 'premium-web');
  const webFrom = catalog.products.find((p) => p.id === web.productIds[0]);

  return (
    <>
      <SkyStage as="header" className="pb-16 pt-[calc(var(--header-h)+3.5rem)] md:pb-24 md:pt-[calc(var(--header-h)+5.5rem)]">
        <div className="container-site">
          <Eyebrow>{t('eyebrow')}</Eyebrow>
          <div className="mt-6 max-w-5xl">
            <DisplayTitle line1={t('title1')} line2={t('title2')} />
          </div>
          <p className="mt-7 max-w-[60ch] text-lg leading-relaxed text-ink-soft md:text-xl">{t('lead')}</p>
          <nav aria-label={t('eyebrow')} className="mt-10">
            <ul className="flex flex-wrap gap-2">
              {GROUPS.map((g, i) => (
                <li key={g}>
                  <a href={`#grup-${g}`} className="glass-soft inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-ink hover:bg-white">
                    <span aria-hidden className="tabular text-xs text-electric-ink">{String(i + 1).padStart(2, '0')}</span>
                    {solutionGroups[g][locale]}
                    <span className="text-ink-faint">· {solutions.filter((s) => s.group === g).length}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Web premium leads: it is the main service. */}
          <section aria-labelledby="main-service" className="relative mt-14 md:mt-20">
            <div aria-hidden className="absolute -inset-6 -z-10 rounded-[3rem] bg-[radial-gradient(55%_60%_at_75%_40%,rgb(49_200_255/0.3),transparent_70%)] blur-2xl" />
            <div className="glass glass-rim grid gap-6 overflow-hidden rounded-[2rem] p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-10">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full bg-action px-3 py-1 text-xs font-medium text-white">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />
                  {t('main.tag')}
                </p>
                <h2 id="main-service" className="mt-5 text-[clamp(2rem,1.3rem+2.4vw,3.4rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-ink">{web.name[locale]}</h2>
                <p className="mt-4 max-w-[52ch] text-lg text-ink-soft">{web.headline[locale]}</p>
                {webFrom ? (
                  <p className="tabular mt-6 text-ink">
                    <span className="mr-1 text-ink-soft">{tc('price.from')}</span>
                    <span className="text-5xl font-semibold tracking-[-0.04em]">{formatEuros(webFrom.monthlyPriceCents, locale)}</span>
                    <span className="text-ink-soft">{tc('price.perMonth')}</span>
                    <span className="ml-2 text-sm text-ink-faint">{tc('price.noVat')} · {tc('price.noSetup')}</span>
                  </p>
                ) : null}
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href={{ pathname: '/serveis/[slug]', params: { slug: web.slug[locale] } }} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-action px-6 font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] hover:bg-action-hover">
                    {t('main.discover')}
                    <ArrowIcon />
                  </Link>
                  {lead ? (
                    <Link href={{ pathname: '/configurador', query: { s: lead.id } }} className="inline-flex min-h-12 items-center rounded-full bg-white/75 px-5 font-medium text-ink ring-1 ring-ink/10 hover:bg-white">
                      {t('main.configure')}
                    </Link>
                  ) : null}
                  {lead?.demo ? (
                    <Link href={{ pathname: '/lab/[demo]', params: { demo: lead.demo } }} className="inline-flex min-h-12 items-center gap-2 rounded-full px-4 font-medium text-electric-ink hover:bg-white/60">
                      <span aria-hidden className="h-2 w-2 rounded-full bg-electric shadow-[0_0_0_4px_rgb(0_133_244/0.15)]" />
                      {t('main.demo')}
                    </Link>
                  ) : null}
                </div>
              </div>
              <ServiceVisual kind="web" />
            </div>
          </section>
        </div>
      </SkyStage>

      {/* The 14 solutions in their 4 groups. */}
      <div className="container-site space-y-20 py-16 md:space-y-28 md:py-24">
        {GROUPS.map((g, i) => {
          const list = solutions.filter((s) => s.group === g);
          return (
            <section key={g} id={`grup-${g}`} aria-labelledby={`grup-${g}-title`} className="grid scroll-mt-28 gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,2fr)] lg:gap-14">
              <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
                <p aria-hidden className="tabular text-sm font-medium text-electric-ink">{String(i + 1).padStart(2, '0')} / {String(GROUPS.length).padStart(2, '0')}</p>
                <h2 id={`grup-${g}-title`} className="mt-2 text-[clamp(2rem,1.4rem+2vw,3.2rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-navy">{solutionGroups[g][locale]}</h2>
                <p className="mt-3 text-ink-soft">{t('solution.count', { count: list.length })}</p>
              </div>
              <SolutionRows items={list} catalog={catalog} locale={locale} />
            </section>
          );
        })}
      </div>

      {/* The four services that deliver them. */}
      <SkyStage as="section" fadeTop aria-labelledby="four-services" className="py-24 md:py-32">
        <div className="container-site">
          <div className="max-w-3xl">
            <h2 id="four-services" className="text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('servicesTitle')}</h2>
            <p className="mt-4 text-lg text-ink-soft">{t('servicesLead')}</p>
          </div>
          <ol className="mt-10 grid gap-4 md:grid-cols-2">
            {services.map((s, i) => {
              const p = catalog.products.find((x) => x.id === s.productIds[0]);
              return (
                <li key={s.key}>
                  <Link href={{ pathname: '/serveis/[slug]', params: { slug: s.slug[locale] } }} className="glass glass-rim group flex h-full flex-col rounded-[1.6rem] p-6 transition-transform duration-500 ease-[var(--ease-altitude)] hover:-translate-y-1 md:p-7">
                    <span aria-hidden className="tabular text-sm text-electric-ink">{String(i + 1).padStart(2, '0')}</span>
                    <span className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-ink">{s.name[locale]}</span>
                    <span className="mt-2 text-ink-soft">{s.headline[locale]}</span>
                    <span className="mt-auto flex items-center justify-between gap-4 pt-6">
                      {p ? (
                        <span className="tabular text-sm text-ink-soft">
                          {tc('price.from')} <span className="text-lg font-semibold text-ink">{formatEuros(p.monthlyPriceCents, locale)}</span>
                          {tc('price.perMonth')}
                        </span>
                      ) : <span />}
                      <span aria-hidden className="grid h-10 w-10 place-items-center rounded-full bg-white/80 text-ink transition-colors group-hover:bg-action group-hover:text-white"><ArrowIcon /></span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </SkyStage>

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: t('meta.title'),
          url: absoluteUrl('/serveis', locale),
          itemListElement: solutions.map((s, i) => {
            const from = solutionFromCents(s, catalog);
            return {
              '@type': 'ListItem',
              position: i + 1,
              item: {
                '@type': 'Service',
                name: s.name[locale],
                description: s.pitch[locale],
                ...(from !== null ? { offers: { '@type': 'Offer', priceCurrency: 'EUR', priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: (from / 100).toFixed(2), priceCurrency: 'EUR', unitCode: 'MON', valueAddedTaxIncluded: false } } } : {}),
              },
            };
          }),
        }}
      />
    </>
  );
}
