import { getPathname } from './navigation';
import { routing, type Locale } from './routing';

/** Canonical origin. The apex 308-redirects to www, so www is the default. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.skytopdigital.com').replace(/\/$/, '');

type Href = Parameters<typeof getPathname>[0]['href'];

/** Absolute URL for a localized route. */
export function absoluteUrl(href: Href, locale: Locale) {
  return SITE_URL + getPathname({ href, locale });
}

/** Canonical + hreflang alternates for Next metadata. */
export function alternatesFor(href: Href, locale: Locale) {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) languages[l] = absoluteUrl(href, l);
  languages['x-default'] = absoluteUrl(href, routing.defaultLocale);
  return { canonical: absoluteUrl(href, locale), languages };
}
