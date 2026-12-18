'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { SkyLogo } from '@/components/brand/symbol';
import { useAlternates } from './alternates';

const NAV = [
  { href: '/serveis', key: 'services' },
  { href: '/projectes', key: 'work' },
  { href: '/plans', key: 'plans' },
  { href: '/insights', key: 'insights' },
  { href: '/nosaltres', key: 'about' },
] as const;

/** For routes with localized slugs: slugMap[pathname][fromLocale][slug] = the same page's slug in the other locale. */
export type SlugMap = Record<string, Record<Locale, Record<string, string>>>;

export function Header({ slugMap = {} }: { slugMap?: SlugMap }) {
  const t = useTranslations('common.nav');
  const locale = useLocale() as Locale;
  const other: Locale = locale === 'ca' ? 'es' : 'ca';
  const pathname = usePathname();
  const params = useParams();
  const alternates = useAlternates();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the menu on navigation (state reset during render, no effect needed) and with Escape.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // Server-rendered fallback: translate the slug so the link never points to a page that doesn't exist.
  // Prerendered pages report a concrete pathname ('/serveis/agentes-ia') and may report the localized
  // segment, so match on the section and rebuild the route template.
  const fallbackHref = () => {
    const slug = typeof params.slug === 'string' ? params.slug : undefined;
    const section = /^\/(serveis|servicios)\//.test(pathname) ? '/serveis/[slug]' : pathname.startsWith('/insights/') ? '/insights/[slug]' : '';
    const translated = slug && section ? slugMap[section]?.[locale]?.[slug] : undefined;
    return translated ? { pathname: section, params: { slug: translated } } : { pathname, params };
  };
  const switchLabel = other === 'es' ? 'ES' : 'CA';

  const languageLink = alternates[other] ? (
    <a href={alternates[other]} hrefLang={other} lang={other} className="rounded px-2 py-1 text-sm text-mist hover:text-ice" aria-label={t('switchTo')}>
      {switchLabel}
    </a>
  ) : (
    <Link
      href={fallbackHref() as any}
      locale={other}
      hrefLang={other}
      lang={other}
      className="rounded px-2 py-1 text-sm text-mist hover:text-ice"
      aria-label={t('switchTo')}
    >
      {switchLabel}
    </Link>
  );

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        scrolled || open ? 'border-b border-line bg-night-900/80 backdrop-blur-md' : 'border-b border-transparent'
      }`}
    >
      <div className="container-site flex h-[var(--header-h)] items-center justify-between gap-6">
        <Link href="/" className="relative z-10 shrink-0" aria-label="SkyTopDigital">
          <SkyLogo />
        </Link>

        <nav aria-label={t('label')} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={`rounded-full px-4 py-2 text-[0.95rem] transition-colors ${isActive(item.href) ? 'text-ice' : 'text-mist hover:text-ice'}`}
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="relative z-10 flex items-center gap-2">
          {languageLink}
          <Link href="/configurador" className="hidden rounded-full bg-action px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-action-hover sm:inline-flex">
            {t('cta')}
          </Link>
          <button
            ref={menuButton}
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? t('close') : t('menu')}</span>
            <span aria-hidden className="relative block h-3 w-5">
              <span className={`absolute left-0 h-px w-5 bg-ice transition-transform duration-300 ${open ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 h-px w-5 bg-ice transition-transform duration-300 ${open ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        hidden={!open}
        className="blueprint fixed inset-0 top-[var(--header-h)] h-[calc(100dvh-var(--header-h))] overflow-y-auto bg-night-900 lg:hidden"
      >
        <nav aria-label={t('label')} className="container-site flex min-h-full flex-col justify-between py-10">
          <ul className="space-y-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="wdth-expanded block py-2 text-4xl font-semibold tracking-tight">
                  {t(item.key)}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/contacte" className="wdth-expanded block py-2 text-4xl font-semibold tracking-tight">
                {t('contact')}
              </Link>
            </li>
          </ul>
          <div className="mt-10 space-y-3">
            <Link href="/configurador" className="flex w-full items-center justify-center rounded-full bg-action px-6 py-4 font-medium text-white">
              {t('cta')}
            </Link>
            <Link href="/area-client" className="block text-center text-sm text-mist underline-offset-4 hover:underline">
              {t('clientArea')}
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
