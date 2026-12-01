import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { projects, projectBySlug } from '@/content/projects';
import { pageMetadata } from '@/lib/seo';
import { ProjectCover } from '@/components/work/project-cover';
import { CrmDemo, AiDemo } from '@/components/work/demos';

type Params = Promise<{ locale: Locale; slug: string }>;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => projects.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = projectBySlug(slug);
  if (!p) return {};
  // Cases in preparation are not indexed until the content is approved.
  return pageMetadata({ href: { pathname: '/projectes/[slug]', params: { slug } }, locale, title: p.name, description: p.summary[locale], noindex: p.status === 'pending' });
}

export default async function ProjectPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const p = projectBySlug(slug);
  if (!p) notFound();
  const t = await getTranslations('work');
  const tc = await getTranslations('common');
  return (
    <article>
      <header className="pt-[calc(var(--header-h)+4rem)]">
        <div className="container-site">
          <Link href="/projectes" className="text-sm text-cyan hover:text-ice">{t('back')}</Link>
          <h1
            className="wdth-expanded mt-6 font-extrabold tracking-[-0.03em] [line-height:var(--text-display--line-height)]"
            // The longest word must fit the viewport: giant type, never horizontal scroll.
            style={{ fontSize: `min(var(--text-display), calc((100vw - 3rem) / ${(Math.max(...p.name.split(' ').map((w) => w.length)) * 0.86).toFixed(2)}))` }}
          >
            {p.name}
          </h1>
          <dl className="mt-10 grid max-w-3xl grid-cols-2 gap-6 border-t border-line pt-6 text-sm">
            <div><dt className="text-mist-600">{t('service')}</dt><dd className="mt-1 text-lg">{p.service[locale]}</dd></div>
            <div><dt className="text-mist-600">{t('status')}</dt><dd className="mt-1 text-lg">{tc(`status.${p.status}`)}</dd></div>
          </dl>
        </div>
        <div className="container-site mt-14">
          <div className="overflow-hidden rounded-2xl border border-line">
            <ProjectCover project={p} className="aspect-[16/8] w-full" />
          </div>
        </div>
      </header>

      <div className="container-site grid gap-12 py-20 md:grid-cols-[1fr_2fr]">
        <p className="text-lg text-mist">{p.summary[locale]}</p>
        {p.status === 'pending' ? (
          <div role="note" className="blueprint-fine rounded-xl border border-dashed border-line-strong p-8">
            <h2 className="text-xl font-semibold">{t('pendingTitle')}</h2>
            <p className="mt-2 text-mist">{t('pendingText')}</p>
          </div>
        ) : null}
      </div>

      {p.demo === 'crm' || p.demo === 'ai' ? (
        <section aria-labelledby="demo" className="border-t border-line py-20">
          <div className="container-site">
            <h2 id="demo" className="wdth-semi text-3xl font-semibold">{t('demoTitle')}</h2>
            <p className="mt-2 text-sm text-warning">{t('demoNote')}</p>
            <div className="mt-10">{p.demo === 'crm' ? <CrmDemo locale={locale} /> : <AiDemo locale={locale} />}</div>
          </div>
        </section>
      ) : null}

      <section className="border-t border-line py-20">
        <div className="container-site flex flex-wrap items-center justify-between gap-6">
          <h2 className="wdth-semi text-3xl font-semibold">{t('similar')}</h2>
          <Link href="/configurador" className="rounded-full bg-action px-7 py-4 font-medium text-white hover:bg-action-hover">{tc('cta.configure')}</Link>
        </div>
      </section>
    </article>
  );
}
