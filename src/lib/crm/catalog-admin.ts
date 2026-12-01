import 'server-only';
import { defaultCatalog } from '@/lib/catalog/default-catalog';
import { catalogSchema, productSchema, type Catalog, type Product } from '@/lib/catalog/types';
import { isDemoMode } from '@/lib/demo';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Admin view of the editable catalog. Unlike `loadCatalog` (public, cached, service role), this reads
 * the raw rows through the admin's own session (RLS: admin only) and includes inactive products.
 */
export interface CatalogAdmin {
  /** 'db' when both tables hold data; otherwise the default file is shown and must be imported first. */
  source: 'db' | 'default';
  hasProductsInDb: boolean;
  hasSettingsInDb: boolean;
  products: Product[];
  invalid: { id: string; problem: string }[];
  version: string;
  vatRate: number;
  terms: Catalog['terms'];
  discounts: Catalog['discounts'];
  updatedAt: string | null;
}

function fromDefault(hasProductsInDb = false, hasSettingsInDb = false): CatalogAdmin {
  return {
    source: 'default',
    hasProductsInDb,
    hasSettingsInDb,
    products: [...defaultCatalog.products].sort((a, b) => a.sort - b.sort),
    invalid: [],
    version: defaultCatalog.version,
    vatRate: defaultCatalog.vatRate,
    terms: defaultCatalog.terms,
    discounts: defaultCatalog.discounts,
    updatedAt: null,
  };
}

export async function getCatalogAdmin(): Promise<CatalogAdmin> {
  if (isDemoMode) return fromDefault();
  const s = await createSupabaseServerClient();
  if (!s) return fromDefault();
  const [p, st] = await Promise.all([
    s.from('catalog_products').select('id, data, active, sort, updated_at').order('sort'),
    s.from('catalog_settings').select('version, vat_rate, terms, discounts, updated_at').maybeSingle(),
  ]);
  if (p.error) throw new Error(`No s'han pogut carregar les tarifes: ${p.error.message}`);
  if (st.error) throw new Error(`No s'ha pogut carregar la configuració de tarifes: ${st.error.message}`);
  const rows = (p.data ?? []) as { id: string; data: unknown; active: boolean; sort: number; updated_at: string }[];
  const settings = st.data as { version: string; vat_rate: number | string; terms: unknown; discounts: unknown; updated_at: string } | null;
  if (!rows.length || !settings) return fromDefault(rows.length > 0, Boolean(settings));

  const invalid: CatalogAdmin['invalid'] = [];
  const products = rows.flatMap((row) => {
    const r = productSchema.safeParse({ ...(row.data as object), id: row.id, active: row.active, sort: row.sort });
    if (!r.success) invalid.push({ id: row.id, problem: r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') });
    return r.success ? [r.data] : [];
  });
  const parsed = catalogSchema.safeParse({
    version: settings.version,
    currency: 'EUR',
    vatRate: Number(settings.vat_rate),
    products,
    discounts: settings.discounts,
    terms: settings.terms,
  });
  if (!parsed.success) {
    invalid.push({ id: 'configuració', problem: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') });
    return { ...fromDefault(true, true), invalid };
  }
  const updatedAt = [settings.updated_at, ...rows.map((r) => r.updated_at)].sort().at(-1) ?? null;
  return {
    source: 'db',
    hasProductsInDb: true,
    hasSettingsInDb: true,
    products: parsed.data.products,
    invalid,
    version: parsed.data.version,
    vatRate: parsed.data.vatRate,
    terms: parsed.data.terms,
    discounts: parsed.data.discounts,
    updatedAt,
  };
}
