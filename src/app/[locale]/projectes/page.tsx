import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { projects } from '@/content/projects';
import { pageMetadata } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';
import { ProjectCover } from '@/components/work/project-cover';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'work.meta' });
  return pageMetadata({ href: '/projectes', locale, title: t('title'), description: t('description') });
}

export default async function WorkPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('work');
  const tc = await getTranslations('common');
  return (
    <>
      <PageIntro title={t('title')} lead={t('lead')} />
      <div className="container-site py-20">
        <ul className="grid gap-x-8 gap-y-16 md:grid-cols-2">
          {projects.map((p, i) => (
            <li key={p.slug} className={i % 2 ? 'md:mt-24' : undefined}>
              <Link href={{ pathname: '/projectes/[slug]', params: { slug: p.slug } }} className="group block">
                <div className="overflow-hidden rounded-xl border border-line">
                  <ProjectCover project={p} className="aspect-[10/7] w-full transition-transform duration-700 group-hover:scale-[1.04]" />
                </div>
                <div className="mt-5 flex items-start justify-between gap-4">
                  <div>
                    <h2 className="wdth-expanded text-2xl font-bold tracking-tight sm:text-3xl">{p.name}</h2>
                    <p className="mt-1 text-mist">{p.service[locale]}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-line-strong px-3 py-1 text-xs text-mist">{tc(`status.${p.status}`)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
