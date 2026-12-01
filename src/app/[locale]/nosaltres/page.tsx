import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';
import { SkySymbol } from '@/components/brand/symbol';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'about.meta' });
  return pageMetadata({ href: '/nosaltres', locale, title: t('title'), description: t('description') });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('about');
  const tc = await getTranslations('common');
  const principles = t.raw('principles') as { title: string; text: string }[];
  const stack = t.raw('stack') as string[];
  return (
    <>
      <PageIntro title={t('title')} lead={t('lead')} />
      <section aria-labelledby="principles" className="container-site grid gap-10 py-20 md:grid-cols-[1fr_2fr] md:py-28">
        <h2 id="principles" className="wdth-semi text-3xl font-semibold">{t('principlesTitle')}</h2>
        <dl className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
          {principles.map((p) => (
            <div key={p.title} className="border-t border-line pt-5">
              <dt className="text-xl font-semibold">{p.title}</dt>
              <dd className="mt-2 text-mist">{p.text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="own-case" className="blueprint border-y border-line bg-night-950/60 py-20 md:py-28">
        <div className="container-site grid items-center gap-12 md:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 id="own-case" className="wdth-expanded font-bold tracking-tight [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{t('ownCaseTitle')}</h2>
            <p className="mt-6 max-w-[56ch] text-lg text-mist">{t('ownCaseText')}</p>
            <Link href="/configurador" className="mt-8 inline-flex rounded-full bg-electric px-6 py-3.5 font-medium text-white hover:bg-electric-400">{tc('cta.configure')}</Link>
          </div>
          <SkySymbol className="mx-auto w-48 md:w-72" />
        </div>
      </section>
      <section aria-labelledby="stack" className="container-site grid gap-10 py-20 md:grid-cols-[1fr_2fr]">
        <h2 id="stack" className="wdth-semi text-3xl font-semibold">{t('stackTitle')}</h2>
        <ul className="flex flex-wrap gap-2">
          {stack.map((s) => <li key={s} className="rounded-full border border-line-strong px-4 py-2 text-mist">{s}</li>)}
        </ul>
      </section>
    </>
  );
}
