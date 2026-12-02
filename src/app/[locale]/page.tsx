import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { projects } from '@/content/projects';
import { categoryLabels } from '@/content/insights';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { listPosts } from '@/lib/insights';
import { pageMetadata } from '@/lib/seo';
import { Hero } from '@/components/home/hero';
import { SolutionsExplorer } from '@/components/home/solutions-explorer';
import { MacbookScroll } from '@/components/home/macbook-scroll';
import { GlassCarousel } from '@/components/work/glass-carousel';
import { ChatScreen, DashCard, Phone, Toast } from '@/components/aero/mockups';
import { MiniBuilder } from '@/components/home/mini-builder';
import { ProjectCover } from '@/components/work/project-cover';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'home.meta' });
  return { ...pageMetadata({ href: '/', locale, title: t('title'), description: t('description') }), title: { absolute: t('title') } };
}

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');
  const tc = await getTranslations('common');
  const catalog = await loadPublicCatalog();
  const posts = (await listPosts(locale)).slice(0, 3);
  const facts = t.raw('model.facts') as { value: string; label: string }[];

  const items = projects.map((p) => ({
    id: p.slug,
    title: p.name,
    subtitle: p.service[locale],
    badge: tc(`status.${p.status}`),
    media: <ProjectCover project={p} className="aspect-[16/10] w-full" />,
    href: (
      <Link href={{ pathname: '/projectes/[slug]', params: { slug: p.slug } }} className="inline-flex rounded-full bg-action px-4 py-2 text-sm font-medium text-white hover:bg-action-hover">
        {t('work.open')}<span className="sr-only">: {p.name}</span>
      </Link>
    ),
  }));

  return (
    <>
      <Hero />

      {/* Solutions: editorial index with a live glass preview. */}
      <section aria-labelledby="solutions-title" className="relative py-28 md:py-36">
        <div className="container-site">
          <div className="mb-16 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <h2 id="solutions-title" className="font-light tracking-[-0.035em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">
              {t('solutions.title')}
            </h2>
            <p className="max-w-[52ch] text-lg text-ink-soft">{t('solutions.lead')}</p>
          </div>
          <SolutionsExplorer />
        </div>
      </section>

      <MacbookScroll />

      {/* Subscription model: a glass "instrument" with the real terms around the price. */}
      <section aria-labelledby="model-title" className="relative py-28 md:py-36">
        <div className="container-site grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div>
            <h2 id="model-title" className="font-light tracking-[-0.035em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('model.title')}</h2>
            <p className="mt-6 max-w-[54ch] text-lg text-ink-soft">{t('model.lead')}</p>
            <Link href="/plans" className="mt-9 inline-flex rounded-full bg-action px-6 py-3.5 font-medium text-white hover:bg-action-hover">{t('model.plansCta')}</Link>
          </div>
          <div className="sky-backdrop relative overflow-hidden rounded-[2.5rem] p-5 shadow-[var(--shadow-float)] sm:aspect-[5/4] sm:p-0">
            <div aria-hidden className="absolute inset-0 bg-linear-to-t from-white/50 to-transparent" />
            <div className="glass glass-rim relative mx-auto grid aspect-square w-[62%] place-items-center !rounded-full text-center sm:absolute sm:left-1/2 sm:top-1/2 sm:w-[46%] sm:-translate-x-1/2 sm:-translate-y-1/2">
              <div>
                <p className="text-sm text-ink-soft">{tc('price.from')}</p>
                <p className="tabular font-semibold tracking-tight text-navy [font-size:clamp(2.4rem,1rem+5vw,4.5rem)] [line-height:1]">39 €</p>
                <p className="text-sm text-ink-soft">{tc('price.perMonth').replace('/', '')} · {tc('price.noVat')}</p>
              </div>
            </div>
            <dl className="relative mt-5 grid grid-cols-2 gap-3 sm:contents">
              {facts.slice(0, 4).map((f, i) => {
                const pos = ['sm:left-[5%] sm:top-[7%]', 'sm:right-[5%] sm:top-[12%]', 'sm:left-[6%] sm:bottom-[9%]', 'sm:right-[5%] sm:bottom-[6%]'][i];
                return (
                  <div key={f.label} className={`glass-soft flex flex-col-reverse rounded-2xl p-3.5 sm:absolute ${pos} sm:w-[38%] sm:max-w-[13rem] sm:p-4`}>
                    <dt className="text-xs leading-snug text-ink-soft sm:text-sm">{f.label}</dt>
                    <dd className="tabular text-xl font-semibold tracking-tight text-ink sm:text-2xl">{f.value}</dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      </section>

      {/* Work: visionOS-style glass carousel. */}
      <section aria-labelledby="work-title" className="relative overflow-hidden bg-linear-to-b from-canvas via-sky-50 to-canvas py-28 md:py-36">
        <div className="container-site">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 id="work-title" className="font-light tracking-[-0.035em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('work.title')}</h2>
              <p className="mt-4 max-w-[56ch] text-ink-soft">{t('work.lead')}</p>
            </div>
            <Link href="/projectes" className="glass-soft rounded-full px-5 py-2.5 text-sm font-medium text-ink hover:bg-white">{tc('cta.seeWork')}</Link>
          </div>
          <GlassCarousel items={items} label={t('work.title')} />
        </div>
      </section>

      {/* Lab teaser */}
      <section aria-labelledby="lab-title" className="py-28 md:py-36">
        <div className="container-site">
          <div className="sky-backdrop relative overflow-hidden rounded-[2.5rem] px-6 py-16 shadow-[var(--shadow-float)] md:px-14 md:py-20">
            <div aria-hidden className="absolute inset-0 bg-linear-to-r from-white/80 via-white/40 to-transparent" />
            <div className="relative grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <h2 id="lab-title" className="font-light tracking-[-0.035em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('lab.title')}</h2>
                <p className="mt-6 max-w-[48ch] text-lg text-ink-soft">{t('lab.lead')}</p>
                <Link href="/lab" className="mt-8 inline-flex rounded-full bg-action px-6 py-3.5 font-medium text-white hover:bg-action-hover">{t('lab.cta')}</Link>
              </div>
              <div aria-hidden className="relative h-80 [perspective:1400px]">
                <DashCard className="absolute left-[4%] top-2 w-60 [transform:rotateY(18deg)_rotateX(4deg)]" title="CRM" label="Pipeline" value="24" demo="Demo" />
                <div className="absolute right-0 top-0 w-48 [transform:rotateY(-16deg)]">
                  <Phone><ChatScreen name="Agent IA" demo="Demo" messages={[{ me: true, text: locale === 'ca' ? 'Voldria un pressupost' : 'Quería un presupuesto' }, { me: false, text: locale === 'ca' ? 'Et faig tres preguntes i te’l preparo.' : 'Te hago tres preguntas y te lo preparo.' }]} /></Phone>
                </div>
                <Toast className="absolute bottom-[-1.5rem] left-0 max-w-[62%]" title={locale === 'ca' ? 'Reserva confirmada' : 'Reserva confirmada'} sub={locale === 'ca' ? 'Dijous, 17:00 · dades fictícies' : 'Jueves, 17:00 · datos ficticios'} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SENYAL: live price teaser in a glass instrument panel. */}
      <section aria-labelledby="builder-title" className="relative py-28 md:py-36">
        <div className="container-site">
          <div className="mb-12 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <h2 id="builder-title" className="font-light tracking-[-0.035em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('builder.title')}</h2>
            <p className="max-w-[52ch] text-lg text-ink-soft">{t('builder.lead')}</p>
          </div>
          <div className="glass-tint glass-rim rounded-[2.5rem] p-6 md:p-10">
            <MiniBuilder catalog={catalog} />
          </div>
        </div>
      </section>

      {/* Insights */}
      {posts.length ? (
        <section aria-labelledby="insights-title" className="py-24">
          <div className="container-site">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 id="insights-title" className="text-5xl font-light tracking-[-0.035em] text-ink md:text-6xl">{t('insights.title')}</h2>
                <p className="mt-3 text-mist">{t('insights.lead')}</p>
              </div>
              <Link href="/insights" className="glass-soft rounded-full px-5 py-2.5 text-sm font-medium text-ink hover:bg-white">{t('insights.all')}</Link>
            </div>
            <ul className="mt-12 divide-y divide-line border-y border-line">
              {posts.map((p) => (
                <li key={p.slug}>
                  <Link href={{ pathname: '/insights/[slug]', params: { slug: p.slug } }} className="group grid gap-2 py-7 md:grid-cols-[12rem_1fr_auto] md:items-baseline md:gap-8">
                    <span className="text-sm text-cyan">{categoryLabels[p.category][locale]}</span>
                    <span className="text-2xl font-normal tracking-tight text-ink group-hover:text-electric-ink">{p.title}</span>
                    <time dateTime={p.publishedAt} className="text-sm text-mist-600">{new Date(p.publishedAt).toLocaleDateString(locale === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</time>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Final call over the sky. */}
      <section aria-labelledby="final-title" className="relative isolate overflow-hidden py-32 md:py-44">
        <div aria-hidden className="sky-backdrop absolute inset-0 -z-10" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-canvas via-white/30 to-white/60" />
        <div className="container-site">
          <div className="glass glass-rim mx-auto max-w-4xl rounded-[2.5rem] px-6 py-14 text-center md:px-16 md:py-20">
            <h2 id="final-title" className="font-light tracking-[-0.045em] text-navy [font-size:clamp(3.5rem,2rem+6vw,8rem)] [line-height:0.9]">{t('final.title')}</h2>
            <p className="mx-auto mt-7 max-w-[46ch] text-lg text-ink-soft">{t('final.lead')}</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link href="/configurador" className="rounded-full bg-action px-7 py-4 font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] hover:bg-action-hover">{tc('cta.configure')}</Link>
              <Link href="/contacte" className="glass-soft rounded-full px-7 py-4 font-medium text-ink hover:bg-white">{t('final.contact')}</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
