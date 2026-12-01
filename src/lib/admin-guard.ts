import 'server-only';
import { redirect } from 'next/navigation';
import { getSessionUser, isStaff, type SessionUser } from '@/lib/auth';
import { isDemoMode } from '@/lib/demo';

export type AdminContext = { user: SessionUser; demo: false } | { user: null; demo: true };

/**
 * Call at the top of every admin page / server action.
 * - Demo mode (no Supabase, not production): read-only fictitious data.
 * - Otherwise: staff session required; `adminOnly` requires the admin role.
 */
export async function requireStaff(opts: { adminOnly?: boolean } = {}): Promise<AdminContext> {
  if (isDemoMode) return { user: null, demo: true };
  const user = await getSessionUser();
  if (!user) redirect('/acces?next=/admin');
  if (!isStaff(user)) redirect('/area-client');
  if (opts.adminOnly && user.role !== 'admin') redirect('/admin');
  return { user, demo: false };
}

/** For server actions: throws instead of redirecting, and refuses writes in demo mode. */
export async function assertStaffWrite(opts: { adminOnly?: boolean } = {}) {
  if (isDemoMode) throw new Error('Mode demostració: les dades no es poden modificar.');
  const user = await getSessionUser();
  if (!user || !isStaff(user)) throw new Error('No autoritzat');
  if (opts.adminOnly && user.role !== 'admin') throw new Error('Només administradors');
  return user;
}
