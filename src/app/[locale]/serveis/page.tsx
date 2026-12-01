import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { services } from '@/content/services';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { pageMetadata } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'services.meta' });
  return pageMetadata({ href: '/serveis', locale, title: t('title'), description: t('description') });
}

export default async function ServicesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('services');
  const tc = await getTranslations('common');
  const catalog = await loadPublicCatalog();
  return (
    <>
      <PageIntro title={t('title')} lead={t('lead')} />
      <div className="container-site py-20">
        <ol className="border-t border-line">
          {services.map((s) => {
            const p = catalog.products.find((x) => x.id === s.productIds[0]);
            return (
              <li key={s.key} className="border-b border-line">
                <Link href={{ pathname: '/serveis/[slug]', params: { slug: s.slug[locale] } }} className="group grid gap-4 py-10 md:grid-cols-[1fr_1.1fr_auto] md:items-center md:gap-10">
                  <h2 className="font-extrabold tracking-[-0.03em] transition-[font-variation-settings] duration-700 [font-size:clamp(2.5rem,1.5rem+4vw,5.5rem)] [font-variation-settings:'wdth'_90] group-hover:[font-variation-settings:'wdth'_125] group-focus-visible:[font-variation-settings:'wdth'_125]">
                    {s.short[locale]}
                  </h2>
                  <p className="text-mist">{s.headline[locale]}</p>
                  {p ? (
                    <p className="tabular whitespace-nowrap text-sm text-mist">
                      {tc('price.from')} <span className="text-lg font-semibold text-ice">{formatEuros(p.monthlyPriceCents, locale)}</span>
                      {tc('price.perMonth')}
                    </p>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
