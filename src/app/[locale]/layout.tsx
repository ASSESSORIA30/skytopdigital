import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ViewTransition } from 'react';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { isLiveSite } from '@/lib/site';
import { SITE_URL } from '@/i18n/urls';
import { Header } from '@/components/site/header';
import { Footer } from '@/components/site/footer';
import { HideOnProto } from '@/components/site/hide-on-proto';
import { AlternatesProvider } from '@/components/site/alternates';
import { organizationJsonLd, JsonLd } from '@/lib/seo';
import { archivo } from '@/fonts';
import { INTRO_FIRST_PAINT, INTRO_FIRST_PAINT_CSS } from '@/components/immersive/logo-entrance-bootstrap';
import '@/styles/globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: '#f5f9fd',
  colorScheme: 'light',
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

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations('common');
  // Only the namespaces used by client components on public pages are sent to the browser.
  const all = await getMessages();
  const clientMessages = { common: all.common, configurator: all.configurator };
  return (
    <html lang={locale} id="top" className={archivo.variable} suppressHydrationWarning>
      <head>
        {/* Synchronous first-paint guard. Next's deferred scripts would arrive too late. */}
        <style dangerouslySetInnerHTML={{ __html: INTRO_FIRST_PAINT_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: INTRO_FIRST_PAINT }} />
        {/* The daylight sky behind every page header: discovered early so it never delays LCP. */}
        <link rel="preload" as="image" href="/aero/sky-1280.webp" type="image/webp" fetchPriority="high" />
      </head>
      <body>
        <NextIntlClientProvider messages={clientMessages}>
          <AlternatesProvider>
            <a href="#main" className="sr-only-focusable fixed left-3 top-3 z-[70] rounded-md bg-action px-4 py-2 text-white">
              {t('skip')}
            </a>
            <Header />
            <ViewTransition>
              <main id="main">{children}</main>
            </ViewTransition>
            <HideOnProto><Footer /></HideOnProto>
          </AlternatesProvider>
        </NextIntlClientProvider>
        <JsonLd data={organizationJsonLd(locale as 'ca' | 'es')} />
      </body>
    </html>
  );
}
