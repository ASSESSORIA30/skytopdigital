import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { services } from '@/content/services';
import { SkyLogo } from '@/components/brand/symbol';
import { company } from '@/content/legal';

export async function Footer() {
  const t = await getTranslations('common');
  const locale = (await getLocale()) as Locale;
  const year = new Date().getFullYear();
  return (
    <footer className="relative border-t border-line bg-night-950">
      <div className="container-site grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <SkyLogo />
          <p className="mt-5 text-mist">{t('footer.tagline')}</p>
          <address className="mt-5 text-sm not-italic text-mist">
            <span className="sr-only">{t('footer.contact')}: </span>
            SkyTopDigital · {company.street}, {company.postalCode} {company.city}
            <br />
            <a href={`mailto:${company.email}`} className="hover:text-ice">{company.email}</a>
          </address>
          <Link href="/configurador" className="mt-6 inline-flex rounded-full border border-line-strong px-5 py-2.5 text-sm hover:border-cyan hover:text-cyan">
            {t('cta.configure')}
          </Link>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ice">{t('footer.services')}</h2>
          <ul className="mt-4 space-y-2 text-sm text-mist">
            {services.map((s) => (
              <li key={s.key}>
                <Link href={{ pathname: '/serveis/[slug]', params: { slug: s.slug[locale] } }} className="hover:text-ice">
                  {s.name[locale]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ice">{t('footer.company')}</h2>
          <ul className="mt-4 space-y-2 text-sm text-mist">
            <li><Link href="/projectes" className="hover:text-ice">{t('nav.work')}</Link></li>
            <li><Link href="/plans" className="hover:text-ice">{t('nav.plans')}</Link></li>
            <li><Link href="/insights" className="hover:text-ice">{t('nav.insights')}</Link></li>
            <li><Link href="/nosaltres" className="hover:text-ice">{t('nav.about')}</Link></li>
            <li><Link href="/contacte" className="hover:text-ice">{t('nav.contact')}</Link></li>
            <li><Link href="/area-client" className="hover:text-ice">{t('nav.clientArea')}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ice">{t('footer.legal')}</h2>
          <ul className="mt-4 space-y-2 text-sm text-mist">
            <li><Link href="/avis-legal" className="hover:text-ice">{t('footer.legalNotice')}</Link></li>
            <li><Link href="/privadesa" className="hover:text-ice">{t('footer.privacy')}</Link></li>
            <li><Link href="/cookies" className="hover:text-ice">{t('footer.cookies')}</Link></li>
            <li><Link href="/condicions" className="hover:text-ice">{t('footer.terms')}</Link></li>
          </ul>
        </div>
      </div>
      <div className="container-site flex flex-wrap items-center justify-between gap-4 border-t border-line py-6 text-xs text-mist-600">
        <p>{t('footer.rights', { year })}</p>
        <a href="#top" className="hover:text-ice">{t('footer.backToTop')}</a>
      </div>
    </footer>
  );
}
