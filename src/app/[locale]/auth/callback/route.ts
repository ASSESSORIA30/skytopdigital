/**
 * The proxy rewrites unprefixed paths to the default locale, so `/auth/callback` is served from
 * here until the proxy lets `/auth/*` bypass next-intl. Same handler as `src/app/auth/callback`.
 */
export { GET } from '@/app/auth/callback/route';
