import { NextResponse, type NextRequest } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import { createServerClient } from '@supabase/ssr';
import { routing } from './i18n/routing';

const intl = createIntlMiddleware(routing);

const PRIVATE = [/^\/admin(\/|$)/, /^(\/es)?\/(area-client|area-cliente)(\/|$)/];

/** Refreshes the Supabase session cookie on private routes and redirects anonymous users to login. */
async function withSession(request: NextRequest, response: NextResponse) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    const es = request.nextUrl.pathname.startsWith('/es/');
    const login = new URL(es ? '/es/acceso' : '/acces', request.url);
    login.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  return response;
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPrivate = PRIVATE.some((r) => r.test(pathname));
  if (pathname.startsWith('/admin')) {
    return withSession(request, NextResponse.next());
  }
  const response = intl(request);
  return isPrivate ? withSession(request, response) : response;
}

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  matcher: ['/((?!api|auth|og|_next|_vercel|.*\\..*).*)'],
};
