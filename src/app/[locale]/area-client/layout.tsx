import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Image from 'next/image';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { Button, DemoBanner } from '@/components/admin/ui';
import { signOut } from '../acces/_lib/actions';
import { PortalNav } from './_components/portal-nav';
import { getPortalContext, loadClient } from './_lib/data';
import { SECTIONS } from './_lib/sections';
import { demoPortal } from '@/lib/demo/portal';

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'portal' });
  return { title: { default: t('meta.title'), template: `%s · ${t('meta.title')}` }, robots: { index: false, follow: false } };
}

export default async function PortalLayout({ children, params }: Props) {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations('portal');
  const ctx = await getPortalContext(locale);

  if (ctx.mode === 'unconfigured' || ctx.mode === 'unlinked') {
    return (
      <main id="main" className="mx-auto max-w-xl px-4 py-20">
        <h1 className="wdth-semi text-2xl font-semibold">{t('meta.title')}</h1>
        <p role="status" className="mt-4 text-mist">{t(ctx.mode === 'unconfigured' ? 'states.unconfigured' : 'states.unlinked')}</p>
        {ctx.mode === 'unlinked' ? <SignOutForm locale={locale} label={t('nav.signOut')} /> : null}
      </main>
    );
  }

  const client = ctx.mode === 'demo' ? demoPortal.client : await loadClient(ctx);
  const navItems = [{ section: null, label: t('nav.overview') }, ...SECTIONS.map((s) => ({ section: s, label: t(`nav.${s}`) }))];

  return (
    <div className="min-h-dvh">
      <a href="#portal-main" className="sr-only-focusable fixed left-2 top-2 z-50 rounded bg-electric px-3 py-2">{t('nav.skip')}</a>
      <header className="border-b border-line bg-night-950/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <Image src="/brand/symbol.svg" alt="" width={28} height={28} unoptimized />
            <div>
              <p className="wdth-semi font-semibold leading-tight">{t('meta.title')}</p>
              {client ? <p className="text-xs text-mist">{client.name}</p> : null}
            </div>
          </div>
          {ctx.mode === 'live' ? <SignOutForm locale={locale} label={t('nav.signOut')} /> : null}
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[14rem_1fr] lg:gap-10 lg:px-8 lg:py-10">
        <aside>
          <PortalNav items={navItems} locale={locale} label={t('nav.label')} menuLabel={t('nav.menu')} />
        </aside>
        <main id="portal-main" className="min-w-0">
          {ctx.mode === 'demo' ? <DemoBanner>{t('demo.banner')}</DemoBanner> : null}
          {children}
        </main>
      </div>
    </div>
  );
}

function SignOutForm({ locale, label }: { locale: string; label: string }) {
  return (
    <form action={signOut}>
      <input type="hidden" name="locale" value={locale} />
      <Button type="submit" variant="secondary">{label}</Button>
    </form>
  );
}
