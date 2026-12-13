import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { services } from '@/content/services';
import { publishedProjects } from '@/content/portfolio';
import { categoryLabels } from '@/content/insights';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { listPosts } from '@/lib/insights';
import { pageMetadata } from '@/lib/seo';
import { CreativeShowcase } from '@/components/proto/creative-showcase';
import { AudioDock } from '@/components/proto/audio-dock';
import { HomeStage } from '@/components/home/stage';
import { CyborgShowcase } from '@/components/immersive/cyborg-showcase';
import { ProjectStage } from '@/components/showcase/project-stage';
import { PlanSheet } from '@/components/pricing/plan-sheet';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'home.meta' });
  return { ...pageMetadata({ href: '/', locale, title: t('title'), description: t('description') }), title: { absolute: t('title') } };
}

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');
  const tPlans = await getTranslations('plans');
  const catalog = await loadPublicCatalog();
  const posts = (await listPosts(locale)).slice(0, 2);
  const work = publishedProjects();
  const [web, ...custom] = services;
  return (
    <div className="agency-home">
      <AudioDock concept="home" ca={locale === 'ca'} />
      <HomeStage
        copy={{
          titleA: t('hero.titleA'), titleB: t('hero.titleB'), claim: t('hero.claim'), from: t('hero.from'), price: t('hero.price'), perMonth: t('hero.perMonth'),
          note: t('hero.note'), cta: t('hero.cta'), more: t('hero.secondary'), scroll: t('hero.scroll'),
        }}
      />
      <CyborgShowcase locale={locale} />
      <CreativeShowcase locale={locale} />
      <section className="container-site py-14 md:py-24" aria-labelledby="caliu-title">
        <Link href="/carta" prefetch={false} className="caliu-card">
          <span className="caliu-photo" aria-hidden />
          <div className="caliu-card-copy">
            <p className="text-sm font-semibold text-electric-ink">{locale === 'ca' ? 'Projecte de demostració · Restauració' : 'Proyecto de demostración · Restauración'}</p>
            <h2 id="caliu-title">Caliu<span>.</span></h2>
            <p className="max-w-[35ch] text-lg text-ink-soft">{locale === 'ca' ? 'Una carta de brasa que pots explorar, plat a plat, fins a preparar la teva comanda.' : 'Una carta de brasa que puedes explorar, plato a plato, hasta preparar tu pedido.'}</p>
            <span className="caliu-open">{locale === 'ca' ? 'Obre la carta' : 'Abrir la carta'} <span aria-hidden>↗</span></span>
          </div>
        </Link>
      </section>

      {/* Projects: one cinematic scene per real project (shown only when its real media exists). */}
      {work.length ? (
        <section aria-labelledby="work-title" className="py-24 md:py-32">
          <div className="container-site">
            <div className="mb-16 flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 id="work-title" className="font-light tracking-[-0.04em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('work.title')}</h2>
                <p className="mt-4 max-w-[52ch] text-lg text-ink-soft">{t('work.lead')}</p>
              </div>
              <Link href="/projectes" className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-ink shadow-[0_0_0_1px_rgb(10_26_58/0.08)] hover:bg-sky-50">{t('work.all')}</Link>
            </div>
            <div className="space-y-28 md:space-y-40">
              {work.map((p, i) => (
                <article key={p.slug} aria-labelledby={`w-${p.slug}`} className={`scene-rise grid items-center gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16 ${i % 2 ? 'lg:[&>div:first-child]:order-2' : ''}`}>
                  <div>
                    <p className="text-sm font-medium text-electric-ink">{p.kind[locale]}</p>
                    <h3 id={`w-${p.slug}`} className="mt-2 font-light tracking-[-0.04em] text-ink [font-size:clamp(2.4rem,1.5rem+3.4vw,5rem)] [line-height:0.95]">{p.name}</h3>
                    <p className="mt-5 max-w-[44ch] text-lg text-ink-soft">{p.summary[locale]}</p>
                    <Link href={{ pathname: '/projectes/[slug]', params: { slug: p.slug } }} className="mt-7 inline-flex rounded-full bg-action px-5 py-3 text-sm font-medium text-white hover:bg-action-hover">
                      {t('work.open')}<span className="sr-only">: {p.name}</span>
                    </Link>
                  </div>
                  <div className="scene-parallax">
                    <ProjectStage project={p} locale={locale} />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Services: websites first, then the two custom services. */}
      <section aria-labelledby="services-title" className="agency-lime py-24 md:py-32">
        <div className="container-site">
          <div className="mb-14 grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end">
            <h2 id="services-title" className="font-light tracking-[-0.04em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('services.title')}</h2>
            <p className="max-w-[54ch] text-lg text-ink-soft">{t('services.lead')}</p>
          </div>
          <Link href={{ pathname: '/serveis/[slug]', params: { slug: web!.slug[locale] } }} className="group relative block overflow-hidden rounded-[2.5rem] bg-[#161a10] p-8 shadow-[var(--shadow-float)] md:p-14">
            <div aria-hidden className="absolute inset-0 bg-linear-to-r from-[#191c16] to-[#242a1a]" />
            <div className="relative max-w-2xl">
              <p className="inline-flex rounded-full bg-action px-3 py-1 text-xs font-medium text-white">{t('services.main')}</p>
              <h3 className="mt-5 font-light tracking-[-0.04em] text-ink [font-size:clamp(2.4rem,1.5rem+3.4vw,4.8rem)] [line-height:0.95]">{web!.name[locale]}</h3>
              <p className="mt-5 text-lg text-ink-soft">{web!.headline[locale]}</p>
              <p className="mt-8 flex flex-wrap items-center gap-4">
                <span className="tabular text-2xl font-semibold text-navy">{t('services.from')}</span>
                <span className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-ink shadow-sm transition-colors group-hover:bg-sky-50">{t('services.more')}</span>
              </p>
            </div>
          </Link>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {custom.map((s) => (
              <Link key={s.key} href={{ pathname: '/serveis/[slug]', params: { slug: s.slug[locale] } }} className="group flex flex-col rounded-[2rem] bg-white p-8 shadow-[0_0_0_1px_rgb(10_26_58/0.06),0_24px_50px_-34px_rgb(0_60_140/0.35)] transition-shadow hover:shadow-[0_0_0_1px_rgb(0_112_224/0.3),0_30px_60px_-34px_rgb(0_60_140/0.45)] md:p-10">
                <p className="text-sm font-medium text-electric-ink">{t('services.custom')}</p>
                <h3 className="mt-3 text-3xl font-light tracking-tight text-ink">{s.name[locale]}</h3>
                <p className="mt-3 flex-1 text-ink-soft">{s.headline[locale]}</p>
                <span className="mt-6 text-sm font-medium text-action group-hover:underline">{t('services.more')}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing: the three plans as one sheet; each choice opens «Parlem» with the plan selected. */}
      <section id="tarifes" aria-labelledby="pricing-title" className="relative py-24 md:py-32">
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-canvas via-sky-50 to-canvas" />
        <div className="container-site">
          <div className="mb-12 grid gap-6 md:mb-16 lg:grid-cols-[1.1fr_1fr] lg:items-end">
            <div>
              <p className="text-sm font-medium text-electric-ink">{tPlans('eyebrow')}</p>
              <h2 id="pricing-title" className="mt-4 font-light tracking-[-0.04em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('pricing.title')}</h2>
            </div>
            <div className="max-w-[52ch] lg:justify-self-end">
              <p className="text-2xl font-light tracking-[-0.02em] text-ink">{tPlans('claim')}</p>
              <p className="mt-3 text-lg text-ink-soft">{t('pricing.lead')}</p>
            </div>
          </div>
          <PlanSheet products={catalog.products} locale={locale} />
          <div className="mt-8 flex flex-col gap-6 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
            <Link href="/plans" className="inline-flex items-center gap-2 font-medium text-action underline-offset-4 hover:underline">{t('pricing.all')} <span aria-hidden>→</span></Link>
            <p className="max-w-[60ch] text-ink-soft">
              <span className="font-medium text-ink">{t('pricing.customTitle')}.</span> {t('pricing.customText')}{' '}
              <Link href="/configurador" className="font-medium text-action underline underline-offset-4">{t('pricing.customCta')}</Link>
            </p>
          </div>
        </div>
      </section>

      {posts.length ? (
        <section aria-labelledby="blog-title" className="py-24">
          <div className="container-site">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 id="blog-title" className="text-5xl font-light tracking-[-0.04em] text-ink md:text-6xl">{t('blog.title')}</h2>
                <p className="mt-3 text-ink-soft">{t('blog.lead')}</p>
              </div>
              <Link href="/insights" className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-ink shadow-[0_0_0_1px_rgb(10_26_58/0.08)] hover:bg-sky-50">{t('blog.all')}</Link>
            </div>
            <ul className="mt-12 grid gap-6 md:grid-cols-2">
              {posts.map((p) => (
                <li key={p.slug}>
                  <Link href={{ pathname: '/insights/[slug]', params: { slug: p.slug } }} className="group block h-full rounded-[2rem] bg-white p-8 shadow-[0_0_0_1px_rgb(10_26_58/0.06)] transition-shadow hover:shadow-[0_0_0_1px_rgb(0_112_224/0.3)]">
                    <span className="text-sm font-medium text-electric-ink">{categoryLabels[p.category][locale]}</span>
                    <span className="mt-3 block text-2xl font-normal tracking-tight text-ink group-hover:text-electric-ink">{p.title}</span>
                    <span className="mt-3 block text-ink-soft">{p.excerpt}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="final-title" className="agency-lime relative isolate overflow-hidden py-32 md:py-40">

        <div className="container-site text-center">
          <h2 id="final-title" className="font-light tracking-[-0.05em] text-navy [font-size:clamp(3.5rem,2rem+6vw,8rem)] [line-height:0.9]">{t('final.title')}</h2>
          <p className="mx-auto mt-7 max-w-[46ch] text-lg text-ink-soft">{t('final.lead')}</p>
          <Link href="/configurador" className="mt-10 inline-flex rounded-full bg-action px-8 py-4 font-medium text-white shadow-[0_14px_30px_-18px_#c8ff3840] hover:bg-action-hover">{t('final.cta')}</Link>
        </div>
      </section>
    </div>
  );
}
