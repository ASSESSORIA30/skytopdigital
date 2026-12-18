import type { Metadata } from 'next';
import { alternatesFor, absoluteUrl, SITE_URL } from '@/i18n/urls';
import type { Locale } from '@/i18n/routing';
import { company } from '@/content/legal';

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
    // Only set robots when forcing noindex: an explicit `undefined` would override the layout's preview noindex.
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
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
        ? 'Agència digital i d’IA a Lleida: webs premium, CRM i software a mida, automatitzacions amb IA i agents d’intel·ligència artificial per a web i WhatsApp.'
        : 'Agencia digital y de IA en Lleida: webs premium, CRM y software a medida, automatizaciones con IA y agentes de inteligencia artificial para web y WhatsApp.',
    email: company.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: company.street,
      postalCode: company.postalCode,
      addressLocality: company.city,
      addressRegion: company.region,
      addressCountry: 'ES',
    },
    areaServed: [
      { '@type': 'City', name: 'Lleida' },
      { '@type': 'AdministrativeArea', name: 'Catalunya' },
      { '@type': 'Country', name: locale === 'ca' ? 'Espanya' : 'España' },
    ],
    knowsAbout: locale === 'ca'
      ? ['Intel·ligència artificial per a empreses', 'Automatització amb IA', 'WhatsApp IA per a empreses', 'Desenvolupament web', 'CRM a mida']
      : ['Inteligencia artificial para empresas', 'Automatización con IA', 'WhatsApp IA para empresas', 'Desarrollo web', 'CRM a medida'],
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
