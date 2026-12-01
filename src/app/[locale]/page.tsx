import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { services } from '@/content/services';
import { projects } from '@/content/projects';
import { categoryLabels } from '@/content/insights';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { listPosts } from '@/lib/insights';
import { pageMetadata } from '@/lib/seo';
import { Hero } from '@/components/home/hero';
import { AscentMotion } from '@/components/home/ascent';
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
  const product = (id: string) => catalog.products.find((p) => p.id === id);
  const facts = t.raw('model.facts') as { value: string; label: string }[];

  return (
    <>
      <Hero />

      {/* The ascent: four layers of one system, in priority order. */}
      <section aria-labelledby="ascent-title" className="relative py-28 md:py-40">
        <div className="container-site">
          <div className="max-w-4xl">
            <h2 id="ascent-title" className="wdth-semi font-semibold tracking-tight [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">
              {t('ascent.title')}
            </h2>
            <p className="mt-6 max-w-[60ch] text-lg text-mist">{t('ascent.lead')}</p>
          </div>
        </div>
        <AscentMotion>
          <div className="container-site mt-20 space-y-24 md:mt-32 md:space-y-40 md:pl-16">
            {services.map((s) => {
              const first = product(s.productIds[0]!);
              return (
                <article key={s.key} data-layer className="grid gap-8 border-t border-line pt-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-16">
                  <div>
                    <h3
                      data-layer-name
                      className="font-extrabold leading-[0.85] tracking-[-0.03em] text-ice [font-variation-settings:'wdth'_var(--w,125)]"
                      // Size the giant word so even the longest name fits the viewport at full width.
                      style={{ fontSize: `min(10rem, calc((100vw - 9rem) / ${(s.short[locale].length * 0.82).toFixed(2)}))` }}
                    >
                      {s.short[locale]}
                    </h3>
                    <p data-layer-detail className="wdth-semi mt-6 max-w-[26ch] text-2xl font-medium leading-snug text-cyan-200 md:text-3xl">
                      {s.headline[locale]}
                    </p>
                  </div>
                  <div className="lg:pt-6">
                    <p data-layer-detail className="text-mist">{s.intro[locale]}</p>
                    <p data-layer-detail className="mt-8 text-sm text-mist-600">{t('ascent.includes')}</p>
                    <ul data-layer-detail className="mt-2 divide-y divide-line border-y border-line">
                      {s.builds[locale].map((b) => (
                        <li key={b.title} className="py-3">{b.title}</li>
                      ))}
                    </ul>
                    <div data-layer-detail className="mt-8 flex flex-wrap items-center justify-between gap-4">
                      {first ? (
                        <p className="tabular text-lg">
                          <span className="text-mist">{tc('price.from')} </span>
                          <span className="font-semibold">{formatEuros(first.monthlyPriceCents, locale)}</span>
                          <span className="text-mist">{tc('price.perMonth')} · {tc('price.noVat')}</span>
                        </p>
                      ) : null}
                      <Link
                        href={{ pathname: '/serveis/[slug]', params: { slug: s.slug[locale] } }}
                        className="rounded-full border border-line-strong px-5 py-2.5 text-sm hover:border-cyan hover:text-cyan"
                      >
                        {tc('cta.explore')}
                        <span className="sr-only">: {s.name[locale]}</span>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </AscentMotion>
      </section>

      {/* Subscription model: real terms, not marketing statistics. */}
      <section aria-labelledby="model-title" className="blueprint relative border-y border-line bg-night-950/60 py-28 md:py-36">
        <div className="container-site">
          <h2 id="model-title" className="wdth-semi max-w-5xl font-semibold tracking-tight [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">
            {t('model.title')}
          </h2>
          <p className="mt-6 max-w-[62ch] text-lg text-mist">{t('model.lead')}</p>
          <dl className="mt-16 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="flex flex-col-reverse justify-end bg-night-900 p-7">
                <dt className="mt-3 text-mist">{f.label}</dt>
                <dd className="wdth-expanded tabular text-5xl font-bold tracking-tight text-ice">{f.value}</dd>
              </div>
            ))}
          </dl>
          <Link href="/plans" className="mt-10 inline-flex rounded-full bg-action px-6 py-3.5 font-medium text-white hover:bg-action-hover">
            {tc('cta.seePlans')}
          </Link>
        </div>
      </section>

      {/* Work */}
      <section aria-labelledby="work-title" className="py-28 md:py-40">
        <div className="container-site">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 id="work-title" className="wdth-expanded font-bold tracking-tight [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">
                {t('work.title')}
              </h2>
              <p className="mt-4 max-w-[56ch] text-mist">{t('work.lead')}</p>
            </div>
            <Link href="/projectes" className="rounded-full border border-line-strong px-5 py-2.5 text-sm hover:border-cyan hover:text-cyan">
              {tc('cta.seeWork')}
            </Link>
          </div>
          <ul className="mt-14 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p, i) => (
              <li key={p.slug} className={i % 3 === 1 ? 'lg:translate-y-16' : undefined}>
                <Link href={{ pathname: '/projectes/[slug]', params: { slug: p.slug } }} className="group block">
                  <div className="overflow-hidden rounded-xl border border-line">
                    <ProjectCover project={p} className="aspect-[10/7] w-full transition-transform duration-700 ease-[var(--ease-altitude)] group-hover:scale-[1.04]" />
                  </div>
                  <div className="mt-4 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="wdth-semi text-xl font-semibold">{p.name}</h3>
                      <p className="text-sm text-mist">{p.service[locale]}</p>
                    </div>
                    <span className="shrink-0 rounded-full border border-line-strong px-2.5 py-0.5 text-xs text-mist">{tc(`status.${p.status}`)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* SENYAL: live price teaser */}
      <section aria-labelledby="builder-title" className="relative overflow-hidden border-t border-line py-28 md:py-36">
        <div aria-hidden className="blueprint-fine absolute inset-0 -z-10 [mask-image:radial-gradient(70%_60%_at_70%_50%,black,transparent)]" />
        <div className="container-site">
          <h2 id="builder-title" className="wdth-semi max-w-4xl font-semibold tracking-tight [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">
            {t('builder.title')}
          </h2>
          <p className="mb-14 mt-6 max-w-[60ch] text-lg text-mist">{t('builder.lead')}</p>
          <MiniBuilder catalog={catalog} />
        </div>
      </section>

      {/* Insights */}
      {posts.length ? (
        <section aria-labelledby="insights-title" className="border-t border-line py-28">
          <div className="container-site">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 id="insights-title" className="wdth-expanded text-5xl font-bold tracking-tight md:text-6xl">{t('insights.title')}</h2>
                <p className="mt-3 text-mist">{t('insights.lead')}</p>
              </div>
              <Link href="/insights" className="rounded-full border border-line-strong px-5 py-2.5 text-sm hover:border-cyan hover:text-cyan">{t('insights.all')}</Link>
            </div>
            <ul className="mt-12 divide-y divide-line border-y border-line">
              {posts.map((p) => (
                <li key={p.slug}>
                  <Link href={{ pathname: '/insights/[slug]', params: { slug: p.slug } }} className="group grid gap-2 py-7 md:grid-cols-[12rem_1fr_auto] md:items-baseline md:gap-8">
                    <span className="text-sm text-cyan">{categoryLabels[p.category][locale]}</span>
                    <span className="wdth-semi text-2xl font-semibold tracking-tight group-hover:text-cyan-200">{p.title}</span>
                    <time dateTime={p.publishedAt} className="text-sm text-mist-600">{new Date(p.publishedAt).toLocaleDateString(locale === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</time>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Final call */}
      <section aria-labelledby="final-title" className="relative overflow-hidden border-t border-line py-32 md:py-48">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-40 -z-10 mx-auto h-80 max-w-5xl rounded-[50%] bg-electric/20 blur-[120px]" />
        <div className="container-site text-center">
          <h2 id="final-title" className="wdth-expanded font-extrabold tracking-[-0.03em] [font-size:var(--text-display)] [line-height:var(--text-display--line-height)]">
            {t('final.title')}
          </h2>
          <p className="mx-auto mt-8 max-w-[50ch] text-lg text-mist">{t('final.lead')}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/configurador" className="rounded-full bg-action px-7 py-4 font-medium text-white hover:bg-action-hover">{tc('cta.configure')}</Link>
            <Link href="/contacte" className="rounded-full border border-line-strong px-7 py-4 font-medium hover:border-cyan hover:text-cyan">{t('final.contact')}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
