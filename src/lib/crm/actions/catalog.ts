'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import { assertStaffWrite } from '@/lib/admin-guard';
import { defaultCatalog } from '@/lib/catalog/default-catalog';
import { CATALOG_TAG } from '@/lib/catalog/load';
import { catalogSchema, discountRuleSchema, productSchema, type Catalog, type Product } from '@/lib/catalog/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ActionState } from '../action-state';
import { assertDb, formObject, runAction } from '../action-utils';

/**
 * Catalog editor actions (admin only). Every write is validated with the catalog zod schemas, then the
 * public catalog cache is expired so prices update everywhere on the next request.
 */

async function db() {
  const s = await createSupabaseServerClient();
  if (!s) throw new Error('Supabase no està configurat.');
  return s;
}

function newVersion() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function invalidateCatalog() {
  // Expire immediately: the admin expects to see the new prices on the next request.
  revalidateTag(CATALOG_TAG, { expire: 0 });
  revalidatePath('/', 'layout');
}

/** "39,90" / "39.90" / "39" → 3990 cents. */
function eurosToCents(value: string | undefined, field: string) {
  if (value === undefined) throw new Error(`Falta l'import de ${field}.`);
  const n = Number(value.replace(/\s|€/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 1_000_000) throw new Error(`L'import de ${field} no és vàlid.`);
  return Math.round(n * 100);
}

function int(value: string | undefined, field: string, min = 0, max = 10_000) {
  const n = Number(value);
  if (value === undefined || !Number.isInteger(n) || n < min || n > max) throw new Error(`${field}: ha de ser un nombre enter entre ${min} i ${max}.`);
  return n;
}

const lines = (value: string | undefined) => (value ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
const slug = (v: string) => v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);

async function readSettings() {
  const s = await db();
  const { data, error } = await s.from('catalog_settings').select('version, vat_rate, terms, discounts').maybeSingle();
  if (error) throw new Error(`No s'ha pogut llegir la configuració: ${error.message}`);
  if (!data) throw new Error('Primer cal importar les tarifes per defecte.');
  return { s, settings: data as { version: string; vat_rate: number | string; terms: Catalog['terms']; discounts: Catalog['discounts'] } };
}

async function bumpVersion() {
  const s = await db();
  assertDb(await s.from('catalog_settings').update({ version: newVersion() }).eq('id', true), 'actualitzar la versió del catàleg');
}

// ---------------------------------------------------------------------------
// Import defaults
// ---------------------------------------------------------------------------
export async function importDefaultCatalog(_prev: ActionState, _fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    const user = await assertStaffWrite({ adminOnly: true });
    const catalog = catalogSchema.parse(defaultCatalog);
    const s = await db();
    // ignoreDuplicates: never overwrite rows an admin may already have edited.
    assertDb(
      await s.from('catalog_products').upsert(
        catalog.products.map((p) => ({ id: p.id, data: p, active: p.active, sort: p.sort, updated_by: user.id })),
        { onConflict: 'id', ignoreDuplicates: true },
      ),
      'importar els productes',
    );
    assertDb(
      await s.from('catalog_settings').upsert(
        { id: true, version: catalog.version, vat_rate: catalog.vatRate, terms: catalog.terms, discounts: catalog.discounts, updated_by: user.id },
        { onConflict: 'id', ignoreDuplicates: true },
      ),
      'importar la configuració',
    );
    invalidateCatalog();
    return { ok: true, message: `Tarifes per defecte importades (${catalog.products.length} productes).` };
  });
}

// ---------------------------------------------------------------------------
// Product
// ---------------------------------------------------------------------------
export async function saveProduct(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    const user = await assertStaffWrite({ adminOnly: true });
    const f = formObject(fd);
    const id = z.string().regex(/^[a-z0-9-]+$/).parse(f.productId);
    const s = await db();
    const { data: row, error } = await s.from('catalog_products').select('data, active, sort').eq('id', id).maybeSingle();
    if (error) throw new Error(`No s'ha pogut llegir el producte: ${error.message}`);
    if (!row) throw new Error('Aquest producte no existeix a la base de dades. Importa primer les tarifes per defecte.');
    const current = productSchema.parse({ ...(row.data as object), id, active: row.active, sort: row.sort });

    const limitCount = int(f.limitCount, 'Nombre de límits', 0, 50);
    const limits: Product['limits'] = [];
    for (let i = 0; i < limitCount; i++) {
      const ca = f[`limitCa_${i}`];
      const es = f[`limitEs_${i}`];
      if (!ca && !es) continue;
      if (!ca || !es) throw new Error(`Límit ${i + 1}: cal el text en català i en castellà.`);
      limits.push({ key: f[`limitKey_${i}`] ?? (slug(ca) || `limit_${i + 1}`), label: { ca, es } });
    }

    const units: Product['units'] = current.units.map((u, i) => {
      const max = int(f[`unitMax_${i}`], `Unitat «${u.label.ca}»: màxim`, 1, 100_000);
      const included = int(f[`unitIncluded_${i}`], `Unitat «${u.label.ca}»: incloses`, 0, 100_000);
      if (included > max) throw new Error(`Unitat «${u.label.ca}»: les incloses no poden superar el màxim.`);
      return {
        ...u,
        label: { ca: f[`unitCa_${i}`] ?? u.label.ca, es: f[`unitEs_${i}`] ?? u.label.es },
        included,
        unitPriceCents: eurosToCents(f[`unitPrice_${i}`], `la unitat «${u.label.ca}»`),
        max,
      };
    });

    const next = productSchema.parse({
      ...current,
      monthlyPriceCents: eurosToCents(f.price, 'la quota mensual'),
      priceIsFrom: f.priceIsFrom === 'on',
      minTermMonths: int(f.minTermMonths, 'Permanència mínima', 0, 120),
      sort: int(f.sort, 'Ordre', 0, 10_000),
      active: f.active === 'on',
      provisional: f.provisional === 'on',
      includes: { ca: lines(f.includesCa), es: lines(f.includesEs) },
      limits,
      units,
    });

    assertDb(
      await s.from('catalog_products').upsert({ id, data: next, active: next.active, sort: next.sort, updated_by: user.id }, { onConflict: 'id' }),
      'desar el producte',
    );
    await bumpVersion();
    invalidateCatalog();
    return { ok: true, message: `«${next.name.ca}» desat.` };
  });
}

// ---------------------------------------------------------------------------
// Global settings
// ---------------------------------------------------------------------------
export async function saveCatalogSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    const user = await assertStaffWrite({ adminOnly: true });
    const f = formObject(fd);
    const { s, settings } = await readSettings();
    const vatPercent = Number((f.vatPercent ?? '').replace(',', '.'));
    if (!Number.isFinite(vatPercent) || vatPercent < 0 || vatPercent > 100) throw new Error("L'IVA ha de ser un percentatge entre 0 i 100.");
    const vatRate = Math.round(vatPercent * 100) / 10_000;
    const terms: Catalog['terms'] = {
      standardWebMinTermMonths: int(f.standardWebMinTermMonths, 'Permanència estàndard de les webs', 0, 120),
      extraHourCents: eurosToCents(f.extraHour, "l'hora addicional"),
      notes: { ca: lines(f.notesCa), es: lines(f.notesEs) },
    };
    const version = newVersion();
    const parsed = catalogSchema.parse({ version, currency: 'EUR', vatRate, products: [], discounts: settings.discounts, terms });
    assertDb(
      await s
        .from('catalog_settings')
        .upsert({ id: true, version, vat_rate: parsed.vatRate, terms: parsed.terms, discounts: parsed.discounts, updated_by: user.id }, { onConflict: 'id' }),
      'desar la configuració',
    );
    invalidateCatalog();
    return { ok: true, message: 'Configuració desada.' };
  });
}

// ---------------------------------------------------------------------------
// Discount rules
// ---------------------------------------------------------------------------
async function writeDiscounts(discounts: Catalog['discounts'], userId: string) {
  const parsed = z.array(discountRuleSchema).parse(discounts);
  const s = await db();
  assertDb(
    await s.from('catalog_settings').update({ discounts: parsed, version: newVersion(), updated_by: userId }).eq('id', true),
    'desar les regles de descompte',
  );
  invalidateCatalog();
}

export async function createDiscountRule(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    const user = await assertStaffWrite({ adminOnly: true });
    const f = formObject(fd);
    const { s, settings } = await readSettings();
    const appliesTo = fd.getAll('appliesTo').filter((v): v is string => typeof v === 'string');
    if (!appliesTo.length) throw new Error('Tria almenys un producte al qual s’aplica el descompte.');
    const { data: productRows } = await s.from('catalog_products').select('id');
    const known = new Set((productRows ?? []).map((r: { id: string }) => r.id));
    const unknown = appliesTo.filter((id) => !known.has(id));
    if (unknown.length) throw new Error(`Productes desconeguts: ${unknown.join(', ')}`);
    const percent = Number((f.percent ?? '').replace(',', '.'));
    if (!Number.isFinite(percent) || percent <= 0 || percent > 50) throw new Error('El percentatge ha de ser més gran que 0 i com a màxim 50.');
    const code = f.code ? f.code.toUpperCase().replace(/\s+/g, '') : null;
    if (code && !/^[A-Z0-9_-]{3,40}$/.test(code)) throw new Error('El codi només pot tenir lletres, xifres, guions i guions baixos (3 a 40 caràcters).');
    if (code && settings.discounts.some((d) => d.code?.toUpperCase() === code)) throw new Error('Ja hi ha una regla amb aquest codi.');
    if (f.validUntil && !/^\d{4}-\d{2}-\d{2}$/.test(f.validUntil)) throw new Error('Data de caducitat no vàlida.');
    if (!f.labelCa || !f.labelEs) throw new Error('Cal el nom de la regla en català i en castellà.');
    const rule = discountRuleSchema.parse({
      id: `disc-${Date.now().toString(36)}`,
      label: { ca: f.labelCa, es: f.labelEs },
      percent,
      appliesTo,
      code,
      active: f.active === 'on',
      validUntil: f.validUntil ?? null,
    });
    await writeDiscounts([...settings.discounts, rule], user.id);
    return { ok: true, message: `Regla «${rule.label.ca}» creada${rule.active ? ' i activada' : ' (inactiva)'}.` };
  });
}

export async function setDiscountRuleActive(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    const user = await assertStaffWrite({ adminOnly: true });
    const f = z.object({ discountId: z.string().min(1).max(64), active: z.enum(['1', '0']) }).parse(formObject(fd));
    const { settings } = await readSettings();
    if (!settings.discounts.some((d) => d.id === f.discountId)) throw new Error('Aquesta regla ja no existeix.');
    await writeDiscounts(
      settings.discounts.map((d) => (d.id === f.discountId ? { ...d, active: f.active === '1' } : d)),
      user.id,
    );
    return { ok: true, message: f.active === '1' ? 'Regla activada.' : 'Regla desactivada.' };
  });
}
