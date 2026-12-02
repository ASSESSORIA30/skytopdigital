import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { absoluteUrl } from '@/i18n/urls';
import { pageMetadata, JsonLd, breadcrumbJsonLd } from '@/lib/seo';
import { solutionById } from '@/content/solutions';
import { demoById, labDemos } from '@/components/lab/registry';
import { DemoShell } from '@/components/lab/demo-shell';

type Params = Promise<{ locale: Locale; demo: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => labDemos.map((d) => ({ locale, demo: d.id })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, demo: id } = await params;
  const demo = demoById(id);
  if (!demo) return {};
  const t = await getTranslations({ locale, namespace: 'lab.meta' });
  return pageMetadata({
    href: { pathname: '/lab/[demo]', params: { demo: id } },
    locale,
    title: t('demoTitle', { name: demo.name[locale] }),
    description: t('demoDescription', { pitch: demo.pitch[locale] }),
  });
}

export default async function LabDemoPage({ params }: { params: Params }) {
  const { locale, demo: id } = await params;
  setRequestLocale(locale);
  const demo = demoById(id);
  if (!demo) notFound();
  const t = await getTranslations('lab.demo');
  const tn = await getTranslations('common.nav');
  const solution = solutionById(demo.solutionId);
  const others = labDemos.filter((d) => d.id !== demo.id);
  const href = { pathname: '/lab/[demo]' as const, params: { demo: demo.id } };

  const aside = (
    <aside className="glass glass-rim flex flex-col gap-5 rounded-[2rem] p-6 lg:h-[calc(100svh-var(--header-h)-6.25rem)] lg:min-h-[38rem] lg:overflow-y-auto" aria-labelledby="lab-solution">
      <div>
        <h2 id="lab-solution" className="text-sm font-medium text-electric-ink">{t('whatItDoes')}</h2>
        <p className="mt-2 text-2xl font-light leading-tight tracking-[-0.02em] text-ink">{solution?.name[locale] ?? demo.name[locale]}</p>
        <p className="mt-2 text-sm text-ink-soft">{demo.pitch[locale]}</p>
      </div>
      <ul className="space-y-3">
        {demo.bullets[locale].map((b) => (
          <li key={b} className="flex gap-3 text-[0.95rem] leading-snug text-ink">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-100 text-electric-ink" aria-hidden>
              <svg viewBox="0 0 20 20" className="h-3 w-3"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            {b}
          </li>
        ))}
      </ul>
      <p className="rounded-2xl bg-white/60 p-3 text-xs leading-relaxed text-ink-soft">{t('privacy')}</p>
      <div className="mt-auto">
        <Link
          href={{ pathname: '/configurador', query: { s: demo.solutionId } }}
          className="flex min-h-13 w-full items-center justify-center rounded-full bg-action px-6 text-center font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] transition-colors hover:bg-action-hover"
        >
          {t('cta')}
        </Link>
        <p className="mt-2 text-center text-xs text-ink-faint">{t('ctaNote')}</p>
      </div>
    </aside>
  );

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: tn('home'), url: absoluteUrl('/', locale) },
          { name: 'SkyTop Lab', url: absoluteUrl('/lab', locale) },
          { name: demo.name[locale], url: absoluteUrl(href, locale) },
        ])}
      />
      <section className="relative isolate pb-10 pt-[calc(var(--header-h)+1.25rem)] md:pt-[calc(var(--header-h)+1.5rem)]">
        <div aria-hidden className="sky-backdrop absolute inset-0 -z-20" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-white/30 via-white/10 to-canvas" />
        <div className="mx-auto w-full max-w-[112rem] px-3 sm:px-5">
          <DemoShell id={demo.id} name={demo.name[locale]} solutionId={demo.solutionId} aside={aside} />
        </div>
      </section>

      <nav aria-labelledby="lab-more" className="container-site pb-24 pt-6">
        <h2 id="lab-more" className="text-2xl font-light tracking-[-0.02em] text-ink">{t('more')}</h2>
        <ul className="mt-5 flex flex-wrap gap-2">
          {others.map((d) => (
            <li key={d.id}>
              <Link href={{ pathname: '/lab/[demo]', params: { demo: d.id } }} className="glass-soft inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium text-ink transition-colors hover:bg-white/90">
                {d.name[locale]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
