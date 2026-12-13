import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { pageMetadata } from '@/lib/seo';
import { selectedStyles } from '@/components/proto/styles';
import { SimpleConfigurator } from '@/components/configurator/simple-configurator';
import { publishedProjects } from '@/content/portfolio';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'configurator.meta' });
  return pageMetadata({ href: '/configurador', locale, title: t('title'), description: t('description') });
}

/** "Parlem": the simple commercial configurator (3 steps) is the contact page. */
export default async function TalkPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<{ p?: string | string[]; estil?: string | string[]; origen?: string | string[]; efecte?: string | string[] }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { p, estil, origen, efecte } = await searchParams;
  const requestedEffect = efecte === 'cyborg-reveal' ? 'cyborg-reveal' : undefined;
  const styles = selectedStyles(estil);
  // Only known portfolio cases are accepted as a reference.
  const ref = typeof origen === 'string' ? publishedProjects().find((x) => x.slug === origen) : undefined;
  const plan = typeof p === 'string' ? p : undefined;
  const entry = requestedEffect ? 'effect:cyborg-reveal' : ref ? `case:${ref.slug}` : plan ? `plan:${plan}` : estil ? 'styles' : 'direct';
  const t = await getTranslations('configurator');
  const catalog = await loadPublicCatalog();
  return (
    <div className="relative isolate pt-[calc(var(--header-h)+3.5rem)] pb-28">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[70vh] bg-[url('/aero/sky-1280.webp')] bg-cover bg-top [mask-image:linear-gradient(to_bottom,black_30%,transparent)]" />
      <div className="container-site max-w-5xl">
        <header className="mb-12">
          <h1 className="font-light tracking-[-0.045em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('title')}</h1>
          <p className="mt-5 max-w-[56ch] text-lg text-ink-soft">{t('lead')}</p>
        </header>
        <SimpleConfigurator
          key={JSON.stringify([p, estil, origen, requestedEffect])}
          catalog={catalog}
          preselect={plan}
          initialStyles={styles}
          initialWeb={estil === 'combina' || styles.length > 0 || Boolean(ref) || Boolean(requestedEffect)}
          requestedEffect={requestedEffect}
          entry={entry}
          reference={ref ? { slug: ref.slug, name: ref.name } : undefined}
          bookingUrl={process.env.NEXT_PUBLIC_BOOKING_URL || undefined}
        />
      </div>
    </div>
  );
}
