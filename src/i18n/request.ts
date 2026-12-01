import { getRequestConfig } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { routing } from './routing';

// Messages are split by namespace (one JSON file per area) so features can evolve independently.
const NAMESPACES = ['common', 'home', 'services', 'plans', 'configurator', 'work', 'insights', 'about', 'contact', 'legal', 'portal'] as const;

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const entries = await Promise.all(
    NAMESPACES.map(async (ns) => {
      try {
        return [ns, (await import(`../../messages/${locale}/${ns}.json`)).default] as const;
      } catch {
        return [ns, {}] as const;
      }
    }),
  );
  return { locale, messages: Object.fromEntries(entries) };
});
