import 'server-only';
import { NextResponse } from 'next/server';
import type { Locale } from '@/i18n/routing';
import { portalPath, type Section } from '@/app/[locale]/area-client/_lib/sections';

/** Rejects cross-site form posts (session cookies are SameSite=Lax, this is defence in depth). */
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}

export function redirectToSection(request: Request, section: Section, locale: Locale, query: Record<string, string>) {
  return NextResponse.redirect(new URL(portalPath(section, locale, query), request.url), 303);
}
