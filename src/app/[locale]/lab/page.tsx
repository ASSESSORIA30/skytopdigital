import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { absoluteUrl } from '@/i18n/urls';
import { pageMetadata, JsonLd, breadcrumbJsonLd } from '@/lib/seo';
import { LabCatalog, LabCatalogFallback } from '@/components/lab/catalog';
import { LabPalette } from '@/components/lab/palette';

type Params = Promise<{ locale: Locale }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'lab.meta' });
  return pageMetadata({ href: '/lab', locale, title: t('title'), description: t('description') });
}

export default async function LabPage({ params }: { params: Params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('lab.catalog');
  const tn = await getTranslations('common.nav');

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: tn('home'), url: absoluteUrl('/', locale) }, { name: 'SkyTop Lab', url: absoluteUrl('/lab', locale) }])} />

      <section className="relative isolate overflow-hidden" aria-labelledby="lab-title">
        <div aria-hidden className="sky-backdrop absolute inset-0 -z-20" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-white/80 via-white/40 to-white/5" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-linear-to-b from-transparent to-canvas" />
        <div className="container-site grid items-end gap-10 pb-16 pt-[calc(var(--header-h)+4rem)] md:pb-24 md:pt-[calc(var(--header-h)+6rem)] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div>
            <p className="glass-soft inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm text-ink-soft">
              <span className="rounded-full bg-action px-2.5 py-0.5 text-xs font-medium text-white">Lab</span>
              {t('fictitious')}
            </p>
            <h1 id="lab-title" className="mt-7 text-ink">
              <span className="block font-light tracking-[-0.035em] [font-size:clamp(2.75rem,1.2rem+5.6vw,7rem)] [line-height:0.95]">{t('line1')}</span>
              <span className="block font-semibold tracking-[-0.04em] text-navy [font-size:clamp(2.75rem,1.2rem+5.6vw,7rem)] [line-height:0.95]">{t('line2')}</span>
            </h1>
            <p className="mt-7 max-w-[46ch] text-lg leading-relaxed text-ink-soft md:text-xl">{t('lead')}</p>
            <p className="mt-4 max-w-[52ch] text-sm text-ink-faint">{t('fictitiousNote')}</p>
          </div>
          <div className="lg:justify-self-end">
            <LabPalette />
          </div>
        </div>
      </section>

      <section className="container-site pb-24 md:pb-32" aria-label="SkyTop Lab">
        <Suspense fallback={<LabCatalogFallback />}>
          <LabCatalog />
        </Suspense>

        <div className="sky-backdrop relative isolate mt-16 overflow-hidden rounded-[2.5rem] md:mt-24">
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-white/70 to-white/10" />
          <div className="flex flex-col items-start gap-6 p-8 md:flex-row md:items-end md:justify-between md:p-14">
            <div>
              <h2 className="text-4xl font-light tracking-[-0.03em] text-ink md:text-6xl">{t('bandTitle')}</h2>
              <p className="mt-4 max-w-[44ch] text-lg text-ink-soft">{t('bandText')}</p>
            </div>
            <Link href="/configurador" className="inline-flex min-h-13 shrink-0 items-center rounded-full bg-action px-7 font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] transition-colors hover:bg-action-hover">
              {t('bandCta')}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
