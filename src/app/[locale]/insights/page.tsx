import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { insightCategories, categoryLabels, type InsightCategory } from '@/content/insights';
import { listPosts } from '@/lib/insights';
import { pageMetadata } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'insights.meta' });
  return pageMetadata({ href: '/insights', locale, title: t('title'), description: t('description') });
}

export default async function InsightsPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<{ c?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { c } = await searchParams;
  const category = (insightCategories as readonly string[]).includes(c ?? '') ? (c as InsightCategory) : undefined;
  const t = await getTranslations('insights');
  const posts = await listPosts(locale, category);
  const fmt = (d: string) => new Date(d).toLocaleDateString(locale === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <PageIntro title={t('title')} lead={t('lead')} />
      <div className="container-site py-16">
        <nav aria-label={t('filter')}>
          <ul className="flex flex-wrap gap-2">
            <li>
              <Link href="/insights" aria-current={!category ? 'page' : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm ${!category ? 'border-cyan text-ice' : 'border-line-strong text-mist hover:text-ice'}`}>{t('all')}</Link>
            </li>
            {insightCategories.map((cat) => (
              <li key={cat}>
                <Link href={{ pathname: '/insights', query: { c: cat } }} aria-current={category === cat ? 'page' : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm ${category === cat ? 'border-cyan text-ice' : 'border-line-strong text-mist hover:text-ice'}`}>
                  {categoryLabels[cat][locale]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {posts.length ? (
          <ul className="mt-12 divide-y divide-line border-y border-line">
            {posts.map((p) => (
              <li key={p.slug}>
                <Link href={{ pathname: '/insights/[slug]', params: { slug: p.slug } }} className="group grid gap-3 py-9 md:grid-cols-[12rem_1fr] md:gap-10">
                  <div className="text-sm">
                    <p className="text-cyan">{categoryLabels[p.category][locale]}</p>
                    <time dateTime={p.publishedAt} className="text-mist-600">{fmt(p.publishedAt)}</time>
                  </div>
                  <div>
                    <h2 className="wdth-semi text-3xl font-semibold tracking-tight group-hover:text-cyan-200">{p.title}</h2>
                    <p className="mt-2 max-w-[65ch] text-mist">{p.excerpt}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-12 text-mist">{t('empty')}</p>
        )}
      </div>
    </>
  );
}
