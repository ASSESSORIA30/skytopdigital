import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { publishedProjects } from '@/content/portfolio';
import { pageMetadata } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';
import { ProjectStage } from '@/components/showcase/project-stage';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'work.meta' });
  return pageMetadata({ href: '/projectes', locale, title: t('title'), description: t('description') });
}

export default async function WorkPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('work');
  const work = publishedProjects();
  return (
    <>
      <PageIntro title={t('title')} lead={t('lead')} />
      <div className="container-site pb-28">
        {work.length ? (
          <div className="space-y-32 md:space-y-44">
            {work.map((p, i) => (
              <article key={p.slug} aria-labelledby={`p-${p.slug}`} className="scene-rise">
                <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
                  <div>
                    <p className="tabular text-sm font-medium text-electric-ink">{String(i + 1).padStart(2, '0')} · {p.kind[locale]}</p>
                    <h2 id={`p-${p.slug}`} className="mt-2 font-light tracking-[-0.045em] text-ink [font-size:clamp(2.6rem,1.5rem+4vw,6rem)] [line-height:0.95]">{p.name}</h2>
                    <p className="mt-4 max-w-[52ch] text-lg text-ink-soft">{p.summary[locale]}</p>
                  </div>
                  <Link href={{ pathname: '/projectes/[slug]', params: { slug: p.slug } }} className="rounded-full bg-action px-6 py-3.5 font-medium text-white hover:bg-action-hover">
                    {locale === 'ca' ? 'Veure el projecte' : 'Ver el proyecto'}<span className="sr-only">: {p.name}</span>
                  </Link>
                </div>
                <div className="scene-parallax mx-auto max-w-6xl">
                  <ProjectStage project={p} locale={locale} priority={i === 0} interactive />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[2.5rem] bg-white p-10 text-center shadow-[0_0_0_1px_rgb(10_26_58/0.06)] md:p-16">
            <p className="mx-auto max-w-[52ch] text-xl text-ink-soft">{t('empty')}</p>
            <Link href="/configurador" className="mt-8 inline-flex rounded-full bg-action px-7 py-4 font-medium text-white hover:bg-action-hover">{t('cta')}</Link>
          </div>
        )}
      </div>
    </>
  );
}
