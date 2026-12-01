import 'server-only';
import { unstable_cache } from 'next/cache';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { defaultCatalog } from './default-catalog';
import { catalogSchema, productSchema, type Catalog } from './types';

export const CATALOG_TAG = 'catalog';

/**
 * Loads the editable catalog from Supabase, falling back to the default file when the DB is not
 * configured or empty. Invalid rows are skipped (never priced) and logged.
 */
export const loadCatalog = unstable_cache(
  async (): Promise<Catalog> => {
    const db = createSupabaseAdminClient();
    if (!db) return defaultCatalog;
    const [{ data: products, error: pErr }, { data: settings, error: sErr }] = await Promise.all([
      db.from('catalog_products').select('id, data, active, sort').order('sort'),
      db.from('catalog_settings').select('version, vat_rate, terms, discounts').maybeSingle(),
    ]);
    if (pErr || sErr || !products?.length || !settings) return defaultCatalog;
    const parsed = products.flatMap((row) => {
      const r = productSchema.safeParse({ ...row.data, id: row.id, active: row.active, sort: row.sort });
      if (!r.success) console.error('[catalog] invalid product', row.id, r.error.issues);
      return r.success ? [r.data] : [];
    });
    const result = catalogSchema.safeParse({
      version: settings.version,
      currency: 'EUR',
      vatRate: Number(settings.vat_rate),
      products: parsed,
      discounts: settings.discounts,
      terms: settings.terms,
    });
    if (!result.success) {
      console.error('[catalog] invalid settings, using defaults', result.error.issues);
      return defaultCatalog;
    }
    return result.data;
  },
  ['catalog'],
  { tags: [CATALOG_TAG], revalidate: 300 },
);

/** Public-facing view: active products only. */
export async function loadPublicCatalog() {
  const c = await loadCatalog();
  return { ...c, products: c.products.filter((p) => p.active).sort((a, b) => a.sort - b.sort) };
}
