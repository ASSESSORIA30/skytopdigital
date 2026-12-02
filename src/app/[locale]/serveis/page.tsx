import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { services } from '@/content/services';
import { pageMetadata } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'services.meta' });
  return pageMetadata({ href: '/serveis', locale, title: t('title'), description: t('description') });
}

export default async function ServicesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('services');
  return (
    <>
      <PageIntro title={t('title')} lead={t('lead')} />
      <div className="container-site space-y-6 pb-28">
        {services.map((s, i) => (
          <Link
            key={s.key}
            href={{ pathname: '/serveis/[slug]', params: { slug: s.slug[locale] } }}
            className={`group grid gap-6 rounded-[2.5rem] p-8 transition-shadow md:grid-cols-[1.2fr_1fr] md:items-end md:p-12 ${i === 0 ? "relative overflow-hidden bg-[url('/aero/sky-1280.webp')] bg-cover bg-center shadow-[var(--shadow-float)]" : 'bg-white shadow-[0_0_0_1px_rgb(10_26_58/0.06)] hover:shadow-[0_0_0_1px_rgb(0_112_224/0.3)]'}`}
          >
            {i === 0 ? <span aria-hidden className="absolute inset-0 bg-linear-to-r from-white/85 via-white/60 to-white/20" /> : null}
            <div className="relative">
              <p className="text-sm font-medium text-electric-ink">{s.customQuote ? t('custom') : t('from')}</p>
              <h2 className="mt-3 font-light tracking-[-0.04em] text-ink [font-size:clamp(2.2rem,1.4rem+3vw,4.4rem)] [line-height:0.98]">{s.name[locale]}</h2>
              <p className="mt-4 max-w-[46ch] text-lg text-ink-soft">{s.headline[locale]}</p>
            </div>
            <div className="relative md:text-right">
              <span className="inline-flex rounded-full bg-action px-5 py-3 text-sm font-medium text-white group-hover:bg-action-hover">{t('more')}</span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
