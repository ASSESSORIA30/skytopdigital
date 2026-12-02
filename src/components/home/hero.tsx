import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { publishedProjects } from '@/content/portfolio';
import { ProjectStage } from '@/components/showcase/project-stage';
import { SkySymbol } from '@/components/brand/symbol';

/**
 * Editorial hero. Server-rendered, no WebGL and no client JavaScript: the headline is the LCP and
 * paints with the first HTML. The stage shows the first real project (laptop + phone) when its media
 * exists; until then, the brand symbol in glass holds the composition.
 */
export async function Hero() {
  const t = await getTranslations('home.hero');
  const locale = (await getLocale()) as Locale;
  const featured = publishedProjects()[0];
  const promises = t.raw('promises') as string[];

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden pt-[calc(var(--header-h)+3rem)] pb-20 md:pt-[calc(var(--header-h)+5rem)] md:pb-28">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[78%] bg-[url('/aero/sky-1280.webp')] bg-cover bg-top opacity-90 [mask-image:linear-gradient(to_bottom,black_40%,transparent)]" />
      <div className="container-site grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-10">
        <div className="relative z-10">
          <h1 id="hero-title" className="text-ink">
            <span className="block font-light tracking-[-0.045em] [font-size:clamp(2.8rem,1.2rem+5vw,6.4rem)] [line-height:0.94]">{t('titleA')}</span>
            <span className="block font-semibold tracking-[-0.05em] text-navy [font-size:clamp(2.8rem,1.2rem+5vw,6.4rem)] [line-height:0.94]">{t('titleB')}</span>
          </h1>
          <p className="mt-8 max-w-[26ch] text-2xl font-light leading-snug text-ink md:text-3xl">{t('claim')}</p>
          <p className="mt-5 flex flex-wrap items-baseline gap-x-2 text-ink">
            <span className="text-ink-soft">{t('from')}</span>
            <span className="tabular text-5xl font-semibold tracking-tight text-navy">{t('price')}</span>
            <span className="text-xl text-ink-soft">{t('perMonth')}</span>
          </p>
          <p className="mt-2 text-sm text-ink-faint">{t('note')}</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/configurador" className="rounded-full bg-action px-7 py-4 font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.75)] transition-colors hover:bg-action-hover">
              {t('cta')}
            </Link>
            <Link href="/projectes" className="rounded-full bg-white/80 px-7 py-4 font-medium text-ink shadow-[0_0_0_1px_rgb(10_26_58/0.08)] transition-colors hover:bg-white">
              {t('secondary')}
            </Link>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
            {promises.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <svg viewBox="0 0 20 20" className="h-4 w-4 text-action" aria-hidden><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {p}
              </li>
            ))}
          </ul>
        </div>

        <div className="hero-stage relative">
          {featured ? (
            <ProjectStage project={featured} locale={locale} priority />
          ) : (
            <div aria-hidden className="relative mx-auto grid aspect-square w-full max-w-[34rem] place-items-center">
              <div className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff,#dcefff_45%,#bfe3ff_75%,transparent_76%)] shadow-[0_60px_120px_-50px_rgb(0_90_200/0.5)]" />
              <div className="glass glass-rim absolute inset-[18%] !rounded-full" />
              <SkySymbol className="relative w-[46%] drop-shadow-[0_30px_40px_rgb(0_80_180/0.35)]" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
