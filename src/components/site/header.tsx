'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, usePathname as useCurrentPath } from 'next/navigation';
import { CONCEPTS } from '@/components/proto/types';
import { styleConfigurator } from '@/components/proto/styles';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { SkySymbol } from '@/components/brand/symbol';
import { wordmark } from '@/components/brand/logo-data';
import { useAlternates } from './alternates';

const NAV = [
  { href: '/', key: 'home' },
  { href: '/serveis', key: 'services' },
  { href: '/projectes', key: 'work' },
  { href: '/plans', key: 'plans' },
  { href: '/insights', key: 'insights' },
] as const;

/**
 * Apple-style floating navbar in liquid glass. Links swell like a dock under the pointer (the hovered
 * link and its neighbours), a light follows the cursor along the rim, and the bar slims on scroll.
 */
export function Header() {
  const t = useTranslations('common.nav');
  const locale = useLocale() as Locale;
  const other: Locale = locale === 'ca' ? 'es' : 'ca';
  const pathname = usePathname();
  const params = useParams();
  const currentPath = useCurrentPath();
  const concept = pathname === '/prototips/[concept]'
    ? CONCEPTS.find((item) => currentPath.split('/').filter(Boolean).at(-1) === item)
    : undefined;
  const quoteHref = concept
    ? styleConfigurator(concept)
    : pathname === '/projectes/[slug]' && typeof params.slug === 'string'
      ? { pathname: '/configurador' as const, query: { origen: params.slug } }
      : '/configurador';
  const quoteLabel = locale === 'ca' ? 'Demana pressupost' : 'Pide presupuesto';
  const quoteClass = 'inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full border border-[#161616] bg-[#ffce42] px-3 text-xs font-bold text-[#161616] shadow-[2px_2px_0_#161616] hover:bg-[#ffda68] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161616] sm:px-5 sm:text-sm';
  const languageParams = concept ? { ...params, concept } : params;
  const alternates = useAlternates();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));
  const scaleFor = (i: number) => (hover === null ? 1 : i === hover ? 1.14 : Math.abs(i - hover) === 1 ? 1.06 : 1);

  const languageHref = alternates[other];
  const languageClass = 'grid h-9 min-w-9 place-items-center rounded-full px-2 text-sm font-medium text-ink-soft transition-colors hover:bg-white/70 hover:text-ink';
  const languageLink = languageHref ? (
    <a href={languageHref} hrefLang={other} lang={other} className={languageClass} aria-label={t('switchTo')}>{other.toUpperCase()}</a>
  ) : (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Link href={{ pathname, params: languageParams } as any} locale={other} hrefLang={other} lang={other} className={languageClass} aria-label={t('switchTo')}>
      {other.toUpperCase()}
    </Link>
  );

  if (pathname === '/carta') return null;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 md:pt-4">
      <div
        ref={bar}
        onPointerMove={(e) => {
          const r = bar.current?.getBoundingClientRect();
          if (r) bar.current!.style.setProperty('--mx', `${e.clientX - r.left}px`);
        }}
        className={`glass glass-rim pointer-events-auto relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-full pl-3 pr-2 transition-[max-width,height,box-shadow] duration-500 ease-[var(--ease-altitude)] ${
          scrolled ? 'h-14 max-w-6xl' : 'h-16 max-w-7xl'
        }`}
      >
        {/* Cursor light travelling along the bar. */}
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full opacity-70 [background:radial-gradient(180px_60px_at_var(--mx,50%)_0%,rgb(255_255_255/0.9),transparent_70%)]" />

        <Link href="/" className="relative flex shrink-0 items-center gap-2 rounded-full pr-2" aria-label="SkyTopDigital">
          <SkySymbol className="h-8 w-8" />
          <svg viewBox={wordmark.viewBox} className="hidden h-6 w-auto sm:block" aria-hidden>
            <path fill="#0085F4" d={wordmark.sky} />
            <path fill="#001852" d={wordmark.top} />
            <path fill="#001852" d={wordmark.digital} />
          </svg>
        </Link>

        <nav aria-label={t('label')} className="relative hidden lg:block" onPointerLeave={() => setHover(null)}>
          <ul className="flex items-center">
            {NAV.map((item, i) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  onPointerEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  style={{ transform: `scale(${scaleFor(i)})` }}
                  className={`relative block origin-bottom whitespace-nowrap rounded-full px-3 py-2 text-[0.95rem] transition-[transform,color,background-color] duration-300 ease-[var(--ease-altitude)] xl:px-4 ${
                    isActive(item.href) ? 'bg-white/80 font-medium text-ink shadow-[0_1px_0_rgb(255_255_255)_inset,0_4px_14px_-6px_rgb(0_60_140/0.35)]' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="relative flex items-center gap-1.5">
          <span className="mr-1 hidden whitespace-nowrap rounded-full bg-sky-100/80 px-3 py-1 text-xs font-medium text-electric-ink 2xl:inline">{t('priceChip')}</span>
          {languageLink}
          {pathname === '/configurador' ? (
            <a href="#main" className={quoteClass} onClick={() => setOpen(false)}>{quoteLabel}</a>
          ) : (
            <Link href={quoteHref} className={quoteClass} onClick={() => setOpen(false)}>{quoteLabel}</Link>
          )}
          <button
            ref={menuButton}
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full bg-white/70 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? t('close') : t('menu')}</span>
            <span aria-hidden className="relative block h-3 w-4">
              <span className={`absolute left-0 h-[1.5px] w-4 rounded bg-ink transition-transform duration-300 ${open ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 h-[1.5px] w-4 rounded bg-ink transition-transform duration-300 ${open ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
          </button>
        </div>
      </div>

      <div id="mobile-menu" hidden={!open} className="pointer-events-auto fixed inset-x-3 top-20 bottom-3 lg:hidden">
        <nav aria-label={t('label')} className="glass glass-rim flex h-full flex-col justify-between overflow-y-auto rounded-[2rem] p-6">
          <ul className="space-y-1">
            {[...NAV, { href: '/configurador', key: 'contact' } as const].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block rounded-2xl px-3 py-2.5 text-3xl font-light tracking-tight text-ink hover:bg-white/60">
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 space-y-3">
            <p className="text-center text-sm font-medium text-electric-ink">{t('priceChip')}</p>
            <Link href="/configurador" className="flex w-full items-center justify-center rounded-full bg-action px-6 py-4 font-medium text-white">{t('cta')}</Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
