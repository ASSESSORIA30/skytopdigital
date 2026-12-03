import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { projectBySlug, publishedProjects, mediaFor } from '@/content/portfolio';
import { pageMetadata } from '@/lib/seo';
import { ProjectStage } from '@/components/showcase/project-stage';
import { PhoneFrame } from '@/components/showcase/devices';
import { ProjectVideo } from '@/components/showcase/project-video';
import { CaseStudyView } from '@/components/showcase/case-study';

type Params = Promise<{ locale: Locale; slug: string }>;

/** Only projects with real media get a page. */
export function generateStaticParams() {
  return routing.locales.flatMap((locale) => publishedProjects().map((p) => ({ locale, slug: p.slug })));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = projectBySlug(slug);
  if (!p) return {};
  return pageMetadata({ href: { pathname: '/projectes/[slug]', params: { slug } }, locale, title: p.name, description: p.summary[locale] });
}

export default async function ProjectPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const p = projectBySlug(slug);
  const m = p ? mediaFor(p.slug) : {};
  if (!p || !m.cover) notFound();
  if (p.caseStudy) return <CaseStudyView project={p} study={p.caseStudy} locale={locale} />;
  const t = await getTranslations('work');
  return (
    <article>
      <header className="relative isolate overflow-hidden pt-[calc(var(--header-h)+3.5rem)]">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[75%] bg-[url('/aero/sky-1280.webp')] bg-cover bg-top [mask-image:linear-gradient(to_bottom,black_40%,transparent)]" />
        <div className="container-site">
          <Link href="/projectes" className="inline-flex rounded-full bg-white/80 px-4 py-2 text-sm font-medium text-ink hover:bg-white">{t('back')}</Link>
          <p className="mt-8 text-sm font-medium text-electric-ink">{p.kind[locale]}</p>
          <h1 className="mt-2 font-light tracking-[-0.05em] text-ink [font-size:clamp(3rem,1.5rem+6vw,8rem)] [line-height:0.92]">{p.name}</h1>
          <p className="mt-6 max-w-[56ch] text-xl text-ink-soft">{p.summary[locale]}</p>
          {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex rounded-full bg-action px-6 py-3 font-medium text-white hover:bg-action-hover">{t('visit')}</a> : null}
        </div>
        <div className="container-site mt-14">
          <div className="mx-auto max-w-6xl"><ProjectStage project={p} locale={locale} priority /></div>
        </div>
      </header>

      {m.mobile && (m.mobile.webm || m.mobile.mp4) ? (
        <section aria-label={locale === 'ca' ? 'Versió mòbil' : 'Versión móvil'} className="container-site flex justify-center py-24">
          <div className="w-[min(78vw,22rem)]">
            <PhoneFrame screen={`${m.mobile.width} / ${m.mobile.height}`}><ProjectVideo video={m.mobile} alt={`${p.name}: ${locale === 'ca' ? 'versió mòbil' : 'versión móvil'}`} /></PhoneFrame>
          </div>
        </section>
      ) : null}

      {m.gallery?.length ? (
        <section className="container-site grid gap-6 py-16 md:grid-cols-2">
          {m.gallery.map((g) => (
            <Image key={g.src} src={g.src} alt={g.alt[locale] || p.name} width={g.width} height={g.height} sizes="(min-width: 768px) 45vw, 92vw" className="w-full rounded-[1.6rem] shadow-[0_0_0_1px_rgb(10_26_58/0.06),0_30px_60px_-40px_rgb(0_60_140/0.4)]" />
          ))}
        </section>
      ) : null}

      <section className="container-site grid gap-10 py-20 md:grid-cols-[1fr_2fr]">
        <h2 className="text-3xl font-light tracking-tight text-ink">{t('scope')}</h2>
        <ul className="flex flex-wrap gap-3">
          {p.scope[locale].map((s) => <li key={s} className="rounded-full bg-white px-5 py-2.5 font-medium text-ink shadow-[0_0_0_1px_rgb(10_26_58/0.08)]">{s}</li>)}
        </ul>
      </section>

      <section className="container-site pb-28">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[2.5rem] bg-navy p-10 text-white md:p-14">
          <h2 className="text-3xl font-light tracking-tight md:text-4xl">{t('similar')}</h2>
          <Link href={{ pathname: '/configurador', query: { origen: p.slug } }} className="rounded-full bg-white px-7 py-4 font-medium text-navy hover:bg-sky-50">{t('cta')}</Link>
        </div>
      </section>
    </article>
  );
}
