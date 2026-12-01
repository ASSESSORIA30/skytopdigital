import 'server-only';
import { features } from '@/lib/env';

/**
 * Demo mode: when Supabase is not configured and we are NOT on the production deployment, private
 * areas render read-only fictitious data so the experience can be reviewed on previews.
 * Demo data is always labelled as such and never mixed with real data.
 */
export const isDemoMode = !features.supabase && process.env.VERCEL_ENV !== 'production';
