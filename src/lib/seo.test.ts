import { describe, expect, it, vi } from 'vitest';

// next-intl's navigation needs the Next runtime; a plain path builder is enough here.
vi.mock('@/i18n/navigation', () => ({
  getPathname: ({ href, locale }: { href: string; locale: string }) => (locale === 'ca' ? href : `/${locale}${href === '/' ? '' : href}`),
}));

import { organizationJsonLd } from './seo';
import { SITE_URL } from '@/i18n/urls';
import { company } from '@/content/legal';

describe('organizationJsonLd', () => {
  it.each(['ca', 'es'] as const)('declares the Lleida address and service area (%s)', (locale) => {
    const org = organizationJsonLd(locale) as Record<string, unknown>;
    expect(org.address).toMatchObject({
      '@type': 'PostalAddress',
      streetAddress: company.street,
      postalCode: '25001',
      addressLocality: 'Lleida',
      addressCountry: 'ES',
    });
    expect(org.areaServed).toEqual(expect.arrayContaining([{ '@type': 'City', name: 'Lleida' }]));
    expect(org.email).toBe(company.email);
    expect(String(org.description)).toContain('Lleida');
  });

  it('keeps the structured address consistent with the legal address', () => {
    expect(company.address).toBe(`${company.street}, ${company.postalCode} ${company.city}`);
  });
});

describe('SITE_URL', () => {
  it('defaults to the www host the apex redirects to', () => {
    if (process.env.NEXT_PUBLIC_SITE_URL) return;
    expect(SITE_URL).toBe('https://www.skytopdigital.com');
  });
});
