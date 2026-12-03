import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { mediaFor, type CaseStudy, type Project } from '@/content/portfolio';
import { LaptopFrame, PhoneFrame } from './devices';
import { ProjectVideo } from './project-video';

function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden className={className}>
      <path d="M5 15L15 5M7 5h8v8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A complete case study, built only from real material: the live site's cover, two recordings of
 * the journey (desktop and mobile) and section captures, with a short text of what was done and
 * what can be seen. It closes on «Parlem», which opens the configurator with this case as reference.
 */
export async function CaseStudyView({ project: p, study, locale }: { project: Project; study: CaseStudy; locale: Locale }) {
  const t = await getTranslations('work');
  const m = mediaFor(p.slug);
  const talk = { pathname: '/configurador' as const, query: { origen: p.slug } };
  // Software cases (not a public website) use their own wording: no "published website" claims.
  const tx = (key: 'talk' | 'journeyLead' | 'closingTitle') => (study.medium === 'app' ? t(`app.${key}`) : t(key));

  return (
    <article>
      <header className="relative isolate overflow-hidden pt-[calc(var(--header-h)+3rem)]">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[70%] bg-[url('/aero/sky-1280.webp')] bg-cover bg-top [mask-image:linear-gradient(to_bottom,black_40%,transparent)]" />
        <div className="container-site">
          <Link href="/projectes" className="inline-flex rounded-full bg-white/80 px-4 py-2 text-sm font-medium text-ink hover:bg-white">{t('back')}</Link>
          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end">
            <div>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-electric-ink">
                <span>{t('caseLabel')}</span><span aria-hidden className="h-px w-6 bg-current" /><span>{p.kind[locale]}</span>
              </p>
              <h1 className="mt-3 font-light tracking-[-0.05em] text-ink [font-size:clamp(3rem,1.5rem+6vw,8rem)] [line-height:0.92]">{p.name}</h1>
            </div>
            <div className="lg:pb-3">
              <p className="max-w-[46ch] text-lg text-ink-soft md:text-xl">{p.summary[locale]}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href={talk} className="group inline-flex min-h-12 items-center gap-3 rounded-full bg-navy py-2 pl-6 pr-2 font-medium text-white hover:bg-action">
                  {tx('talk')}
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-navy transition-transform duration-500 group-hover:rotate-45"><Arrow /></span>
                </Link>
                {p.url ? (
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-medium text-navy shadow-[inset_0_0_0_1px_rgb(0_24_82/0.22)] hover:bg-white">
                    {t('visit')} <span className="sr-only">(www.{p.url.replace(/^https?:\/\/(www\.)?/, '')})</span><Arrow />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </div>
        {m.cover ? (
          <div className="container-site mt-12 md:mt-16">
            <Image
              src={m.cover.src}
              alt={study.medium === 'app' ? t('app.coverAlt', { name: p.name }) : t('coverAlt', { name: p.name })}
              width={m.cover.width}
              height={m.cover.height}
              priority
              sizes="(min-width: 1440px) 1360px, 94vw"
              placeholder={m.cover.blur ? 'blur' : 'empty'}
              blurDataURL={m.cover.blur}
              className="w-full rounded-[1.75rem] shadow-[0_0_0_1px_rgb(10_26_58/0.06),0_60px_100px_-60px_rgb(0_40_100/0.6)] md:rounded-[2.25rem]"
            />
          </div>
        ) : null}
      </header>

      <section aria-labelledby="case-project" className="container-site grid gap-10 py-20 md:py-28 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <h2 id="case-project" className="text-sm font-medium text-electric-ink">{t('project')}</h2>
          <p className="mt-5 font-light tracking-[-0.025em] text-ink [font-size:clamp(1.5rem,1.15rem+1.2vw,2.3rem)] [line-height:1.2]">{study.intro[locale]}</p>
        </div>
        <div>
          <h3 className="text-sm font-medium text-electric-ink">{t('done')}</h3>
          <ol className="mt-5 border-t border-line">
            {p.scope[locale].map((s, i) => (
              <li key={s} className="flex items-baseline gap-4 border-b border-line py-4 text-lg text-ink">
                <span className="tabular text-sm text-ink-faint">0{i + 1}</span>{s}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {m.desktop || m.mobile ? (
        <section aria-labelledby="case-journey" className="relative isolate overflow-hidden bg-navy py-20 text-white md:py-28">
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_80%_0%,rgb(46_155_255/0.28),transparent_70%)]" />
          <div className="container-site">
            <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
              <h2 id="case-journey" className="font-light tracking-[-0.04em] [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('journey')}</h2>
              <p className="max-w-[48ch] text-lg text-sky-100 lg:justify-self-end">{tx('journeyLead')}</p>
            </div>
            <div className="mt-14 grid items-end gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.3fr)] lg:gap-14">
              {m.desktop ? (
                <figure>
                  <LaptopFrame><ProjectVideo independent video={m.desktop} alt={t('videoAlt', { name: p.name, device: t('desktop').toLowerCase() })} /></LaptopFrame>
                  <figcaption className="mt-8 text-sm text-sky-200">{t('desktop')} · {m.desktop.width}×{m.desktop.height}</figcaption>
                </figure>
              ) : null}
              {m.mobile ? (
                <figure className="mx-auto w-[min(70vw,17rem)] lg:w-full">
                  <PhoneFrame screen={`${m.mobile.width} / ${m.mobile.height}`}><ProjectVideo independent video={m.mobile} alt={t('videoAlt', { name: p.name, device: t('mobile').toLowerCase() })} /></PhoneFrame>
                  <figcaption className="mt-5 text-sm text-sky-200">{t('mobile')} · iPhone</figcaption>
                </figure>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="case-visible" className="container-site py-20 md:py-28">
        <h2 id="case-visible" className="font-light tracking-[-0.04em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('visible')}</h2>
        <ol className="mt-12 md:mt-16">
          {study.visible.map((v, i) => {
            const g = v.gallery !== undefined ? m.gallery?.[v.gallery] : undefined;
            return (
              <li key={v.title[locale]} className={`grid gap-6 border-t border-line py-10 md:gap-10 ${g ? 'lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] lg:items-center' : 'lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]'}`}>
                <div className="flex gap-5">
                  <span className="tabular pt-1.5 text-sm text-ink-faint">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3 className="text-2xl font-normal tracking-[-0.02em] text-ink md:text-3xl">{v.title[locale]}</h3>
                    <p className="mt-3 max-w-[46ch] text-lg text-ink-soft">{v.text[locale]}</p>
                  </div>
                </div>
                {g ? (
                  <Image src={g.src} alt={g.alt[locale] || p.name} width={g.width} height={g.height} sizes="(min-width: 1024px) 58vw, 92vw" className="w-full rounded-[1.4rem] shadow-[0_0_0_1px_rgb(10_26_58/0.07),0_30px_60px_-40px_rgb(0_60_140/0.45)]" />
                ) : (
                  <p className="text-ink-faint lg:pt-2">
                    <a href="#case-journey" className="font-medium text-action underline underline-offset-4">{t('seeJourney', { device: (v.video === 'mobile' ? t('mobile') : t('desktop')).toLowerCase() })}</a>
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        <ul className="mt-6 space-y-1 border-t border-line pt-6 text-sm text-ink-faint">
          {study.notes[locale].map((n) => <li key={n}>{n}</li>)}
        </ul>
      </section>

      <section aria-labelledby="case-closing" className="container-site pb-28">
        <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-navy px-7 py-12 text-white md:px-14 md:py-16">
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_100%_0%,rgb(46_155_255/0.35),transparent_70%)]" />
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_auto] lg:items-end">
            <div>
              <h2 id="case-closing" className="font-light tracking-[-0.04em] [font-size:clamp(2.2rem,1.4rem+2.8vw,4rem)] [line-height:1]">{tx('closingTitle')}</h2>
              <p className="mt-5 max-w-[52ch] text-lg text-sky-100">{t('closingLead')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link href={talk} className="group inline-flex min-h-12 items-center gap-3 rounded-full bg-white py-2 pl-6 pr-2 font-medium text-navy hover:bg-sky-50">
                {tx('talk')}
                <span className="grid h-9 w-9 place-items-center rounded-full bg-navy text-white transition-transform duration-500 group-hover:rotate-45"><Arrow /></span>
              </Link>
              <Link href="/plans" className="inline-flex min-h-12 items-center rounded-full px-5 font-medium text-white underline-offset-4 hover:underline">{t('comparePlans')}</Link>
            </div>
          </div>
        </div>
      </section>
    </article>
  );
}
