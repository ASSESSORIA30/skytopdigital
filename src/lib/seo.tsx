import type { Metadata } from 'next';
import { alternatesFor, absoluteUrl, SITE_URL } from '@/i18n/urls';
import type { Locale } from '@/i18n/routing';

/** Renders JSON-LD safely (escapes `<` to prevent script injection). */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

type Href = Parameters<typeof alternatesFor>[0];

export function pageMetadata({ href, locale, title, description, noindex }: { href: Href; locale: Locale; title: string; description: string; noindex?: boolean }): Metadata {
  const alternates = alternatesFor(href, locale);
  return {
    title,
    description,
    alternates,
    openGraph: { title, description, url: alternates.canonical, images: [{ url: `${SITE_URL}/og?title=${encodeURIComponent(title)}`, width: 1200, height: 630 }] },
    robots: noindex ? { index: false, follow: false } : undefined,
  };
}

export function organizationJsonLd(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${SITE_URL}/#organization`,
    name: 'SkyTopDigital',
    url: absoluteUrl('/', locale),
    logo: `${SITE_URL}/brand/logo.svg`,
    image: `${SITE_URL}/brand/logo.svg`,
    description:
      locale === 'ca'
        ? 'Agència digital: webs premium, CRM i software a mida, automatitzacions i agents d’intel·ligència artificial per quota mensual.'
        : 'Agencia digital: webs premium, CRM y software a medida, automatizaciones y agentes de inteligencia artificial por cuota mensual.',
    areaServed: ['ES'],
    knowsLanguage: ['ca', 'es'],
  };
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
  };
}
