import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { projects } from '@/content/projects';
import { pageMetadata } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';
import { ProjectCover } from '@/components/work/project-cover';
import { Showcase } from '@/components/work/showcase';
import { ChatScreen, DashCard, Phone } from '@/components/aero/mockups';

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
      <Showcase count={projects.length}>
        {projects.map((p, i) => (
          <article key={p.slug} data-scene aria-labelledby={`p-${p.slug}`} className="relative flex w-full items-center px-5 lg:h-full lg:w-[86vw] lg:px-[4vw]">
            <div className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <div className="relative z-10">
                <p className="tabular text-sm text-electric-ink">{String(i + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</p>
                <h2 id={`p-${p.slug}`} className="mt-3 font-light tracking-[-0.045em] text-ink [font-size:clamp(2.6rem,1.5rem+4vw,6rem)] [line-height:0.95]">{p.name}</h2>
                <p className="mt-4 text-lg text-ink-soft">{p.service[locale]}</p>
                <p className="mt-4 max-w-[44ch] text-ink-soft">{p.summary[locale]}</p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link href={{ pathname: '/projectes/[slug]', params: { slug: p.slug } }} className="rounded-full bg-action px-5 py-3 text-sm font-medium text-white hover:bg-action-hover">
                    {tc('cta.readMore')}<span className="sr-only">: {p.name}</span>
                  </Link>
                  <span className="rounded-full bg-sky-100 px-3 py-1.5 text-xs font-medium text-electric-ink">{tc(`status.${p.status}`)}</span>
                </div>
              </div>
              <div aria-hidden className="sky-backdrop relative aspect-[16/11] overflow-hidden rounded-[2.5rem] shadow-[var(--shadow-float)]">
                <div className="absolute inset-0 bg-linear-to-t from-white/50 to-transparent" />
                <div data-parallax="6" className="absolute left-[7%] top-[9%] w-[72%]">
                  <div className="glass glass-rim overflow-hidden rounded-[1.4rem] p-2">
                    <div className="overflow-hidden rounded-[1rem]"><ProjectCover project={p} className="aspect-[16/10] w-full" /></div>
                  </div>
                </div>
                {p.kind === 'crm' ? (
                  <div data-parallax="14" className="absolute bottom-[7%] right-[6%] w-[38%]">
                    <DashCard title={p.name} label="Pipeline" value="24" demo={tc('status.demo').split(' ')[0]} />
                  </div>
                ) : (
                  <div data-parallax="16" className="absolute bottom-[-12%] right-[7%] w-[24%] min-w-28">
                    <Phone>
                      {p.kind === 'ai' ? (
                        <ChatScreen name={p.name} messages={[{ me: false, text: locale === 'ca' ? 'Hola! En què et puc ajudar?' : '¡Hola! ¿En qué te puedo ayudar?' }]} demo="Demo" />
                      ) : (
                        <ProjectCover project={p} className="aspect-[9/17] w-full" />
                      )}
                    </Phone>
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </Showcase>
      <div className="h-24" />
    </>
  );
}
