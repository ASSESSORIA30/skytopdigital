import { NextResponse } from 'next/server';
import { z } from 'zod';
import { loadCatalog } from '@/lib/catalog/load';
import { quoteItemInput } from '@/lib/pricing/engine';
import { clientIp, hashIp } from '@/lib/sales/evidence';
import { pdfResponse, renderProposalPdf } from '@/lib/sales/pdf';
import { recomputeQuote } from '@/lib/sales/proposals';
import { SlidingWindowLimiter } from '@/lib/sales/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 30;

const limiter = new SlidingWindowLimiter(20, 10 * 60_000);
const body = z.object({
  locale: z.enum(['ca', 'es']),
  contact: z.object({
    name: z.string().trim().min(1).max(120),
    company: z.string().trim().max(160).optional(),
    email: z.email().max(200).optional().or(z.literal('')),
    website: z.string().trim().max(300).optional(),
  }),
  items: z.array(quoteItemInput).min(1).max(20),
  summary: z.string().trim().max(1200).optional(),
});

/**
 * POST { locale, contact: { name, company?, email?, website? }, items, summary? } → application/pdf
 * Stateless personalised proposal for the configurator. Amounts are recomputed here; nothing is stored.
 */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 });
  const key = hashIp(clientIp(req.headers), process.env.EVIDENCE_HASH_SALT || 'skytopdigital-evidence-v1') ?? 'unknown';
  if (!limiter.hit(key).allowed) return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 });
  const { locale, contact, items, summary } = parsed.data;
  const [quote, catalog] = await Promise.all([recomputeQuote(items), loadCatalog()]);
  if (!quote.lines.length) return NextResponse.json({ ok: false, error: 'empty_quote' }, { status: 400 });
  const now = new Date();
  const buf = await renderProposalPdf({
    locale,
    number: null,
    issuedAt: now.toISOString().slice(0, 10),
    validUntil: new Date(now.getTime() + 30 * 86_400_000).toISOString().slice(0, 10),
    contact: { name: contact.name, company: contact.company || null, email: contact.email || null, website: contact.website || null },
    summary: summary || null,
    quote,
    catalog,
    acceptUrl: null,
  });
  return pdfResponse(buf, locale === 'es' ? 'propuesta-skytopdigital.pdf' : 'proposta-skytopdigital.pdf');
}
