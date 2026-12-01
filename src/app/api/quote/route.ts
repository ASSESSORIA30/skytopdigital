import { NextResponse } from 'next/server';
import { loadCatalog } from '@/lib/catalog/load';
import { computeQuote, quoteInput } from '@/lib/pricing/engine';

/**
 * Server-side quote. The configurator shows a live preview computed in the browser, and confirms it
 * here: this response (from the server catalog) is the authoritative amount.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = quoteInput.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  const catalog = await loadCatalog();
  return NextResponse.json(computeQuote(parsed.data, catalog), { headers: { 'Cache-Control': 'no-store' } });
}
