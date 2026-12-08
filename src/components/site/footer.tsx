import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { services } from '@/content/services';
import { SkySymbol } from '@/components/brand/symbol';
import { wordmark } from '@/components/brand/logo-data';
import { company } from '@/content/legal';

/** Glassy footer: a liquid-glass panel over the sky, with a giant translucent wordmark beneath it. */
export async function Footer() {
  const t = await getTranslations('common');
  const locale = (await getLocale()) as Locale;
  const year = new Date().getFullYear();
  const linkCls = 'rounded-md text-ink-soft transition-colors hover:text-ink';
  return (
    <footer className="relative isolate overflow-hidden pt-24">
      <div aria-hidden className="sky-backdrop absolute inset-0 -z-20" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-canvas via-white/20 to-transparent" />

      <div className="container-site">
        <div className="glass glass-rim grid gap-12 rounded-[2.5rem] p-8 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:p-12">
          <div className="max-w-sm">
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label="SkyTopDigital">
              <SkySymbol className="h-10 w-10" />
              <svg viewBox={wordmark.viewBox} className="h-7 w-auto" aria-hidden>
                <path fill="#0085F4" d={wordmark.sky} />
                <path fill="#001852" d={wordmark.top} />
                <path fill="#001852" d={wordmark.digital} />
              </svg>
            </Link>
            <p className="mt-5 text-ink-soft">{t('footer.tagline')}</p>
            <address className="mt-5 text-sm not-italic text-ink-soft">
              <span className="sr-only">{t('footer.contact')}: </span>
              SkyTopDigital · {company.street}, {company.postalCode} {company.city}
              <br />
              <a href={`mailto:${company.email}`} className={linkCls}>{company.email}</a>
            </address>
            <Link href="/configurador" className="mt-6 inline-flex rounded-full bg-action px-5 py-3 text-sm font-medium text-white hover:bg-action-hover">
              {t('cta.configure')}
            </Link>
          </div>
          <nav aria-labelledby="f-services">
            <h2 id="f-services" className="text-sm font-semibold text-ink">{t('footer.services')}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {services.map((s) => (
                <li key={s.key}>
                  <Link href={{ pathname: '/serveis/[slug]', params: { slug: s.slug[locale] } }} className={linkCls}>{s.name[locale]}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-labelledby="f-company">
            <h2 id="f-company" className="text-sm font-semibold text-ink">{t('footer.company')}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/projectes" className={linkCls}>{t('nav.work')}</Link></li>
              <li><Link href="/plans" className={linkCls}>{t('nav.plans')}</Link></li>
              <li><Link href="/insights" className={linkCls}>{t('nav.insights')}</Link></li>
              <li><Link href="/nosaltres" className={linkCls}>{t('nav.about')}</Link></li>
              <li><Link href="/configurador" className={linkCls}>{t('nav.contact')}</Link></li>
            </ul>
          </nav>
          <nav aria-labelledby="f-legal">
            <h2 id="f-legal" className="text-sm font-semibold text-ink">{t('footer.legal')}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/avis-legal" className={linkCls}>{t('footer.legalNotice')}</Link></li>
              <li><Link href="/privadesa" className={linkCls}>{t('footer.privacy')}</Link></li>
              <li><Link href="/cookies" className={linkCls}>{t('footer.cookies')}</Link></li>
              <li><Link href="/condicions" className={linkCls}>{t('footer.terms')}</Link></li>
            </ul>
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 px-2 py-6 text-xs text-ink-soft">
          <p>{t('footer.rights', { year })}</p>
          <a href="#top" className="rounded-md hover:text-ink">{t('footer.backToTop')}</a>
        </div>
      </div>

      {/* Giant glass wordmark, cropped by the bottom edge. */}
      <div aria-hidden className="pointer-events-none -mb-[4vw] mt-2 select-none px-[2vw]">
        <svg viewBox={`0 0 ${wordmark.viewBox.split(' ')[2]} 128`} className="w-full" preserveAspectRatio="xMidYMin meet">
          <defs>
            <linearGradient id="wm-glass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
              <stop offset="1" stopColor="#ffffff" stopOpacity=".25" />
            </linearGradient>
          </defs>
          <path d={wordmark.sky} fill="url(#wm-glass)" stroke="#ffffff" strokeOpacity=".9" strokeWidth="1" />
          <path d={wordmark.top} fill="url(#wm-glass)" stroke="#ffffff" strokeOpacity=".9" strokeWidth="1" />
        </svg>
      </div>
    </footer>
  );
}
