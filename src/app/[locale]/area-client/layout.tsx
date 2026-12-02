import { ScopedMessages } from '@/components/site/scoped-messages';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { SkySymbol } from '@/components/brand/symbol';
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

export default async function PortalLayoutWithMessages(props: Props) {
  return <ScopedMessages namespaces={['portal']}>{await PortalLayout(props)}</ScopedMessages>;
}

async function PortalLayout({ children, params }: Props) {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations('portal');
  const ctx = await getPortalContext(locale);

  if (ctx.mode === 'unconfigured' || ctx.mode === 'unlinked') {
    return (
      <div className="mx-auto max-w-xl px-4 pt-[calc(var(--header-h)+4rem)] pb-20">
        <h1 className="wdth-semi text-2xl font-semibold">{t('meta.title')}</h1>
        <p role="status" className="mt-4 text-ink-soft">{t(ctx.mode === 'unconfigured' ? 'states.unconfigured' : 'states.unlinked')}</p>
        {ctx.mode === 'unlinked' ? <SignOutForm locale={locale} label={t('nav.signOut')} /> : null}
      </div>
    );
  }

  const client = ctx.mode === 'demo' ? demoPortal.client : await loadClient(ctx);
  const navItems = [{ section: null, label: t('nav.overview') }, ...SECTIONS.map((s) => ({ section: s, label: t(`nav.${s}`) }))];

  return (
    <div className="relative isolate min-h-dvh pt-[calc(var(--header-h)+1.5rem)] md:pt-[calc(var(--header-h)+2rem)]">
      <div
        aria-hidden
        className="sky-backdrop pointer-events-none absolute inset-x-0 top-0 -z-10 h-[30rem] opacity-50 [mask-image:linear-gradient(to_bottom,#000_0%,rgb(0_0_0/0.5)_50%,transparent_100%)]"
      />
      <a href="#portal-main" className="sr-only-focusable fixed top-2 left-2 z-[60] rounded-full bg-action px-4 py-2 text-sm font-medium text-white">{t('nav.skip')}</a>
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        <header className="glass glass-rim flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <SkySymbol className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <p className="wdth-semi leading-tight font-semibold text-ink">{t('meta.title')}</p>
              {client ? <p className="truncate text-sm text-ink-soft">{client.name}</p> : null}
            </div>
          </div>
          {ctx.mode === 'live' ? <SignOutForm locale={locale} label={t('nav.signOut')} /> : null}
        </header>
      </div>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[15rem_1fr] lg:gap-10 lg:px-8 lg:py-10">
        <aside>
          <PortalNav items={navItems} locale={locale} label={t('nav.label')} menuLabel={t('nav.menu')} />
        </aside>
        <div id="portal-main" tabIndex={-1} className="min-w-0 pb-10 focus:outline-none">
          {ctx.mode === 'demo' ? <DemoBanner>{t('demo.banner')}</DemoBanner> : null}
          {children}
        </div>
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
