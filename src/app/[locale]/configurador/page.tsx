import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { pageMetadata } from '@/lib/seo';
import { Configurator } from '@/components/configurator/configurator';
import { DisplayTitle } from '@/components/commerce/sky-stage';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'configurator.meta' });
  return pageMetadata({ href: '/configurador', locale, title: t('title'), description: t('description') });
}

type Search = Promise<{ p?: string | string[]; s?: string | string[] }>;

export default async function ConfiguratorPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Search }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { p, s } = await searchParams;
  const t = await getTranslations('configurator');
  const catalog = await loadPublicCatalog();
  // ?p= may repeat (plans page add-on tray). Only ids are passed on; the client ignores unknown ones.
  const preselect = (Array.isArray(p) ? p : p ? [p] : []).filter((x) => /^[a-z0-9-]{1,64}$/.test(x)).slice(0, 12);
  const solution = typeof s === 'string' && /^[a-z0-9-]{1,64}$/.test(s) ? s : undefined;
  return (
    <div className="relative isolate pb-24 pt-[calc(var(--header-h)+3.5rem)]">
      {/* The sky stays put while the form scrolls over it, so the glass always has depth behind it. */}
      <div aria-hidden className="sky-backdrop absolute inset-0 -z-20 [background-attachment:fixed]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-white/65 via-white/30 to-white/10" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-64 bg-linear-to-b from-canvas/0 to-canvas" />
      <div className="container-site">
        <header className="mb-12 max-w-4xl">
          <DisplayTitle line1={t('title1')} line2={t('title2')} />
          <p className="mt-6 max-w-[60ch] text-lg text-ink-soft md:text-xl">{t('lead')}</p>
        </header>
        <Configurator catalog={catalog} bookingUrl={process.env.NEXT_PUBLIC_BOOKING_URL || undefined} preselect={preselect} solution={solution} />
      </div>
    </div>
  );
}
