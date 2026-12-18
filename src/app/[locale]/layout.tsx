import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ViewTransition } from 'react';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { isLiveSite } from '@/lib/site';
import { SITE_URL } from '@/i18n/urls';
import { Header, type SlugMap } from '@/components/site/header';
import { Footer } from '@/components/site/footer';
import { AlternatesProvider } from '@/components/site/alternates';
import { SmoothScroll } from '@/components/motion/smooth-scroll';
import { organizationJsonLd, JsonLd } from '@/lib/seo';
import { services } from '@/content/services';
import { listPosts } from '@/lib/insights';
import { archivo } from '@/fonts';
import '@/styles/globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: '#040b24',
  colorScheme: 'dark',
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'home.meta' });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t('title'), template: '%s · SkyTopDigital' },
    description: t('description'),
    applicationName: 'SkyTopDigital',
    openGraph: { siteName: 'SkyTopDigital', locale: locale === 'ca' ? 'ca_ES' : 'es_ES', type: 'website' },
    twitter: { card: 'summary_large_image' },
    icons: { icon: '/brand/symbol.svg' },
    // Preview builds must never be indexed; only the production domain is.
    robots: isLiveSite ? undefined : { index: false, follow: false },
  };
}

/** Slug of each service and article in the other locale, so the language switcher is correct in the initial HTML. */
async function buildSlugMap(): Promise<SlugMap> {
  const svc: SlugMap[string] = { ca: {}, es: {} };
  for (const s of services) {
    svc.ca[s.slug.ca] = s.slug.es;
    svc.es[s.slug.es] = s.slug.ca;
  }
  const ins: SlugMap[string] = { ca: {}, es: {} };
  const [ca, es] = await Promise.all([listPosts('ca'), listPosts('es')]);
  for (const a of ca) {
    const b = es.find((x) => x.translationGroup === a.translationGroup);
    if (b) {
      ins.ca[a.slug] = b.slug;
      ins.es[b.slug] = a.slug;
    }
  }
  return { '/serveis/[slug]': svc, '/insights/[slug]': ins };
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations('common');
  const slugMap = await buildSlugMap();
  return (
    <html lang={locale} id="top" className={archivo.variable}>
      <body className="grain">
        <NextIntlClientProvider>
          <AlternatesProvider>
            <a href="#main" className="sr-only-focusable fixed left-3 top-3 z-[70] rounded-md bg-action px-4 py-2 text-white">
              {t('skip')}
            </a>
            <Header slugMap={slugMap} />
            <SmoothScroll />
            <ViewTransition>
              <main id="main">{children}</main>
            </ViewTransition>
            <Footer />
          </AlternatesProvider>
        </NextIntlClientProvider>
        <JsonLd data={organizationJsonLd(locale as 'ca' | 'es')} />
      </body>
    </html>
  );
}
