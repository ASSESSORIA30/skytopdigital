import { getRequestConfig } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { routing, type Locale } from './routing';

// Messages are split by namespace (one JSON file per area). Static imports: a missing file or a
// namespace without its translation fails the build instead of silently rendering keys.
const loaders = {
  ca: () => Promise.all([
    import('../../messages/ca/common.json'), import('../../messages/ca/home.json'), import('../../messages/ca/services.json'),
    import('../../messages/ca/plans.json'), import('../../messages/ca/configurator.json'), import('../../messages/ca/work.json'),
    import('../../messages/ca/insights.json'), import('../../messages/ca/about.json'), import('../../messages/ca/contact.json'),
    import('../../messages/ca/legal.json'), import('../../messages/ca/portal.json'), import('../../messages/ca/advisor.json'), import('../../messages/ca/lab.json'),
  ]),
  es: () => Promise.all([
    import('../../messages/es/common.json'), import('../../messages/es/home.json'), import('../../messages/es/services.json'),
    import('../../messages/es/plans.json'), import('../../messages/es/configurator.json'), import('../../messages/es/work.json'),
    import('../../messages/es/insights.json'), import('../../messages/es/about.json'), import('../../messages/es/contact.json'),
    import('../../messages/es/legal.json'), import('../../messages/es/portal.json'), import('../../messages/es/advisor.json'), import('../../messages/es/lab.json'),
  ]),
} satisfies Record<Locale, () => Promise<{ default: unknown }[]>>;

const NAMESPACES = ['common', 'home', 'services', 'plans', 'configurator', 'work', 'insights', 'about', 'contact', 'legal', 'portal', 'advisor', 'lab'] as const;

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const modules = await loaders[locale]();
  const messages = Object.fromEntries(NAMESPACES.map((ns, i) => [ns, modules[i]!.default]));
  return { locale, messages };
});
