import type { Role } from '@/lib/auth';

/**
 * Sanitises the `next` parameter: only same-site relative paths (starting with a single `/`) are
 * accepted, which prevents open redirects (`//evil.com`, `/\evil.com`, `https://…`).
 */
export function safeNext(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 512) return null;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || /[\u0000-\u001f]/.test(raw)) return null;
  try {
    const u = new URL(raw, 'https://placeholder.invalid');
    if (u.origin !== 'https://placeholder.invalid') return null;
    return u.pathname + u.search + u.hash;
  } catch {
    return null;
  }
}

/** Where to send a user after signing in: staff go to /admin, clients to the client area. */
export function destinationFor(role: Role, next: string | null, locale: 'ca' | 'es') {
  const clientHome = locale === 'es' ? '/es/area-cliente' : '/area-client';
  if (role === 'admin' || role === 'staff') return next && !isAuthPage(next) ? next : '/admin';
  if (next && !next.startsWith('/admin') && !isAuthPage(next)) return next;
  return clientHome;
}

function isAuthPage(path: string) {
  return /^(\/es)?\/(acces|acceso)(\/|\?|$)/.test(path) && !path.includes('mode=new-password');
}
