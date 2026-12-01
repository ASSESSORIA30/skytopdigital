import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getSessionUser } from '@/lib/auth';
import { isDemoMode } from '@/lib/demo';
import { features } from '@/lib/env';
import { buttonClass } from '@/components/admin/ui';
import { LoginPanel, NewPasswordForm } from './_components/login-panel';
import { destinationFor, safeNext } from './_lib/next-path';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const KNOWN_ERRORS = new Set(['link_invalid']);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'portal.auth' });
  return { title: t('metaTitle'), robots: { index: false, follow: false } };
}

export default async function AccessPage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations('portal.auth');
  const next = safeNext(typeof sp.next === 'string' ? sp.next : null);
  const mode = sp.mode === 'new-password' ? 'new-password' : 'login';
  const error = typeof sp.error === 'string' && KNOWN_ERRORS.has(sp.error) ? sp.error : undefined;

  let body: ReactNode;
  if (!features.supabase) {
    body = (
      <div className="space-y-4">
        <p role="status" className="rounded-md border border-warning/40 bg-warning/5 px-4 py-3 text-sm text-warning">{t('notConfigured')}</p>
        {isDemoMode ? (
          <Link href="/area-client" className={buttonClass('primary')}>{t('viewDemo')}</Link>
        ) : null}
      </div>
    );
  } else {
    const user = await getSessionUser();
    if (mode === 'new-password') {
      body = user ? <NewPasswordForm locale={locale} /> : <LoginPanel next={next} locale={locale} initialError="session_expired" />;
    } else {
      if (user) redirect(destinationFor(user.role, next, locale));
      body = <LoginPanel next={next} locale={locale} initialError={error} />;
    }
  }

  return (
    <main id="main" className="blueprint-fine flex min-h-dvh items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-lg border border-line bg-night-800/80 p-6 sm:p-8">
        <p className="text-sm text-mist">SkyTopDigital</p>
        <h1 className="wdth-semi mt-1 text-2xl font-semibold tracking-tight">{t('title')}</h1>
        <p className="mt-2 mb-6 text-sm text-mist">{t('intro')}</p>
        {body}
      </div>
    </main>
  );
}
