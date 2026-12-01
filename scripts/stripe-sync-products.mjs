#!/usr/bin/env node
/**
 * Creates (or reuses) Stripe TEST-mode Products and monthly Prices from the default catalog and
 * prints the `stripePriceId` of each product, to be pasted into the catalog (/admin/tarifes or
 * src/lib/catalog/default-catalog.ts).
 *
 *   STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-sync-products.mjs [--all]
 *
 * - Refuses anything that is not an `sk_test_` key (live billing needs explicit owner authorisation).
 * - Idempotent: products use a fixed id (`std_<catalog id>`), prices a lookup key that includes the
 *   amount, so re-running never duplicates; a price change creates a new Price (old ones are kept).
 * - By default only self-serve products (fixed monthly price, no custom quote) are synced;
 *   `--all` also syncs "from" prices.
 * - Requires Node >= 22.18 (native TypeScript type stripping to read the catalog file).
 */
import Stripe from 'stripe';

const key = process.env.STRIPE_SECRET_KEY ?? '';
if (!key.startsWith('sk_test_')) {
  console.error('Refusing to run: STRIPE_SECRET_KEY must be a TEST key (sk_test_...). Live billing is not authorised.');
  process.exit(1);
}
const includeAll = process.argv.includes('--all');

let defaultCatalog;
try {
  ({ defaultCatalog } = await import('../src/lib/catalog/default-catalog.ts'));
} catch (e) {
  console.error('Could not load the catalog. Use Node >= 22.18 (or run with --experimental-strip-types).', e.message);
  process.exit(1);
}

const stripe = new Stripe(key);
const result = {};

for (const p of defaultCatalog.products) {
  if (!p.active || p.billing !== 'monthly') continue;
  const selfServe = !p.priceIsFrom && !p.requiresCustomQuote;
  if (!selfServe && !includeAll) continue;

  const productId = `std_${p.id}`;
  let product;
  try {
    product = await stripe.products.retrieve(productId);
    if (product.name !== p.name.ca) product = await stripe.products.update(productId, { name: p.name.ca, description: p.summary.ca });
  } catch (e) {
    if (e?.statusCode !== 404) throw e;
    product = await stripe.products.create({
      id: productId,
      name: p.name.ca,
      description: p.summary.ca,
      metadata: { product_id: p.id, catalog_version: defaultCatalog.version },
    });
  }

  const lookupKey = `std_${p.id}_monthly_${p.monthlyPriceCents}`;
  const existing = await stripe.prices.list({ lookup_keys: [lookupKey], limit: 1 });
  const price =
    existing.data[0] ??
    (await stripe.prices.create({
      product: product.id,
      currency: 'eur',
      unit_amount: p.monthlyPriceCents,
      recurring: { interval: 'month' },
      tax_behavior: 'exclusive',
      lookup_key: lookupKey,
      nickname: `${p.name.ca} · mensual`,
      metadata: { product_id: p.id, catalog_version: defaultCatalog.version },
    }));
  if (product.default_price !== price.id) await stripe.products.update(product.id, { default_price: price.id });
  result[p.id] = price.id;
  console.error(`✓ ${p.id.padEnd(20)} ${price.id}  (${(p.monthlyPriceCents / 100).toFixed(2)} € /mes sense IVA${selfServe ? '' : ', preu orientatiu'})`);
}

console.log(JSON.stringify(result, null, 2));
