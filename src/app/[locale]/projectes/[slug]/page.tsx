import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { projects, projectBySlug } from '@/content/projects';
import { pageMetadata } from '@/lib/seo';
import { ProjectCover } from '@/components/work/project-cover';
import { CrmDemo, AiDemo } from '@/components/work/demos';
import { Laptop } from '@/components/aero/mockups';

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
      <header className="relative isolate overflow-hidden pt-[calc(var(--header-h)+4rem)] pb-10">
        <div aria-hidden className="sky-backdrop absolute inset-0 -z-20" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-white/10 via-white/30 to-canvas" />
        <div className="container-site">
          <Link href="/projectes" className="glass-soft inline-flex rounded-full px-4 py-2 text-sm font-medium text-ink hover:bg-white">{t('back')}</Link>
          <h1
            className="mt-8 font-light tracking-[-0.045em] text-ink [line-height:0.92]"
            // The longest word must fit the viewport: giant type, never horizontal scroll.
            style={{ fontSize: `min(var(--text-display), calc((100vw - 3rem) / ${(Math.max(...p.name.split(' ').map((w) => w.length)) * 0.62).toFixed(2)}))` }}
          >
            {p.name}
          </h1>
          <dl className="mt-8 flex flex-wrap gap-3 text-sm">
            <div className="glass-soft rounded-2xl px-4 py-3"><dt className="text-ink-faint">{t('service')}</dt><dd className="mt-0.5 font-medium text-ink">{p.service[locale]}</dd></div>
            <div className="glass-soft rounded-2xl px-4 py-3"><dt className="text-ink-faint">{t('status')}</dt><dd className="mt-0.5 font-medium text-ink">{tc(`status.${p.status}`)}</dd></div>
          </dl>
        </div>
        <div aria-hidden className="container-site mt-12">
          <div className="mx-auto max-w-5xl">
            <Laptop><ProjectCover project={p} className="h-full w-full" /></Laptop>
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
