import 'server-only';
import { features } from '@/lib/env';
import { isLiveSite } from '@/lib/site';

/**
 * Demo mode: when Supabase is not configured and the site is not live (SITE_LIVE), private
 * areas render read-only fictitious data so the experience can be reviewed on previews.
 * Demo data is always labelled as such and never mixed with real data.
 */
export const isDemoMode = !features.supabase && !isLiveSite;
