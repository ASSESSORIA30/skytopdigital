import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { pageMetadata } from '@/lib/seo';
import { Configurator } from '@/components/configurator/configurator';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'configurator.meta' });
  return pageMetadata({ href: '/configurador', locale, title: t('title'), description: t('description') });
}

export default async function ConfiguratorPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<{ p?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { p } = await searchParams;
  const t = await getTranslations('configurator');
  const catalog = await loadPublicCatalog();
  return (
    <div className="relative pt-[calc(var(--header-h)+3.5rem)] pb-24">
      <div aria-hidden className="blueprint-fine pointer-events-none absolute inset-x-0 top-0 -z-10 h-[60vh] [mask-image:linear-gradient(black,transparent)]" />
      <div className="container-site">
        <header className="mb-14 max-w-4xl">
          <h1 className="wdth-expanded font-bold tracking-[-0.02em] [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('title')}</h1>
          <p className="mt-6 max-w-[60ch] text-lg text-mist">{t('lead')}</p>
        </header>
        <Configurator catalog={catalog} bookingUrl={process.env.NEXT_PUBLIC_BOOKING_URL || undefined} preselect={typeof p === 'string' ? p : undefined} />
      </div>
    </div>
  );
}
