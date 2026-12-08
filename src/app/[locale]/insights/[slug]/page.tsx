import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link, getPathname } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { absoluteUrl, SITE_URL } from '@/i18n/urls';
import { categoryLabels, type InsightCategory } from '@/content/insights';
import { services, type Service } from '@/content/services';
import { getPost, getTranslation } from '@/lib/insights';
import { pageMetadata, JsonLd, breadcrumbJsonLd } from '@/lib/seo';
import { Markdown } from '@/components/site/markdown';
import { SetAlternates } from '@/components/site/alternates';

/** Service page each article category links to (contextual internal link). */
const RELATED_SERVICE: Record<InsightCategory, Service['key']> = {
  'web-design': 'web',
  seo: 'web',
  ai: 'ai',
  automation: 'software',
  'crm-software': 'software',
  'digital-transformation': 'software',
};

type Params = Promise<{ locale: Locale; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await getPost(locale, slug);
  if (!post) return {};
  const meta = pageMetadata({ href: { pathname: '/insights/[slug]', params: { slug } }, locale, title: post.seoTitle ?? post.title, description: post.seoDescription ?? post.excerpt });
  const other: Locale = locale === 'ca' ? 'es' : 'ca';
  const tr = await getTranslation(post, other);
  const languages: Record<string, string> = { [locale]: absoluteUrl({ pathname: '/insights/[slug]', params: { slug } }, locale) };
  if (tr) languages[other] = absoluteUrl({ pathname: '/insights/[slug]', params: { slug: tr.slug } }, other);
  // x-default points at the Catalan (default-locale) version when it exists.
  if (languages.ca) languages['x-default'] = languages.ca;
  meta.alternates = { canonical: languages[locale], languages };
  meta.openGraph = { ...meta.openGraph, type: 'article', publishedTime: post.publishedAt };
  return meta;
}

export default async function InsightPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = await getPost(locale, slug);
  if (!post) notFound();
  const t = await getTranslations('insights');
  const tc = await getTranslations('common');
  const other: Locale = locale === 'ca' ? 'es' : 'ca';
  const tr = await getTranslation(post, other);
  const url = absoluteUrl({ pathname: '/insights/[slug]', params: { slug } }, locale);
  const related = services.find((s) => s.key === RELATED_SERVICE[post.category]);
  const date = new Date(post.publishedAt).toLocaleDateString(locale === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <article>
      {tr ? <SetAlternates alternates={{ [other]: getPathname({ href: { pathname: '/insights/[slug]', params: { slug: tr.slug } }, locale: other }) }} /> : null}
      <header className="blueprint border-b border-line pt-[calc(var(--header-h)+4rem)] pb-14">
        <div className="container-site max-w-5xl">
          <Link href="/insights" className="text-sm text-cyan hover:text-ice">{t('back')}</Link>
          <p className="mt-8 text-sm text-mist">{categoryLabels[post.category][locale]} · <time dateTime={post.publishedAt}>{t('published', { date })}</time></p>
          <h1 className="wdth-semi mt-4 font-bold tracking-tight [font-size:clamp(2.25rem,1.5rem+3vw,4.25rem)] [line-height:1.02]">{post.title}</h1>
          <p className="mt-6 max-w-[60ch] text-xl text-mist">{post.excerpt}</p>
        </div>
      </header>
      <div className="container-site max-w-5xl py-16">
        <div className="max-w-[68ch]"><Markdown source={post.body} /></div>
        {related ? (
          <p className="mt-10 max-w-[68ch] text-lg text-mist">
            {t('related')}:{' '}
            <Link href={{ pathname: '/serveis/[slug]', params: { slug: related.slug[locale] } }} className="text-cyan underline underline-offset-4 hover:text-ice">
              {related.seoTitle[locale]}
            </Link>
          </p>
        ) : null}
      </div>
      <aside className="border-t border-line py-16">
        <div className="container-site flex max-w-5xl flex-wrap items-center justify-between gap-6">
          <div>
            <h2 className="wdth-semi text-2xl font-semibold">{t('cta')}</h2>
            <p className="mt-1 text-mist">{t('ctaText')}</p>
          </div>
          <Link href="/configurador" className="rounded-full bg-action px-6 py-3.5 font-medium text-white hover:bg-action-hover">{tc('cta.configure')}</Link>
        </div>
      </aside>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: post.title,
          description: post.excerpt,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt ?? post.publishedAt,
          inLanguage: locale,
          mainEntityOfPage: url,
          author: { '@type': 'Organization', name: 'SkyTopDigital', url: SITE_URL },
          publisher: { '@id': `${SITE_URL}/#organization` },
        }}
      />
      <JsonLd data={breadcrumbJsonLd([{ name: 'SkyTopDigital', url: absoluteUrl('/', locale) }, { name: 'Insights', url: absoluteUrl('/insights', locale) }, { name: post.title, url }])} />
    </article>
  );
}
