import { NextResponse } from 'next/server';
import { z } from 'zod';
import { clientIp, hashIp } from '@/lib/sales/evidence';
import { SlidingWindowLimiter } from '@/lib/sales/rate-limit';
import { AnalysisError, analyzeWebsite } from '@/lib/sales/website-analysis';

export const runtime = 'nodejs';
export const maxDuration = 30;

const limiter = new SlidingWindowLimiter(6, 10 * 60_000);
const body = z.object({
  url: z.string().trim().min(3).max(2048),
  locale: z.enum(['ca', 'es']).default('ca'),
  /** The visitor must agree to the analysis (stored as a 'website_analysis' consent with the lead later). */
  consent: z.literal(true),
  aiSummary: z.boolean().optional(),
});

/**
 * POST { url, locale, consent: true, aiSummary? } →
 *   200 { ok: true, analysis: WebsiteAnalysis } | 4xx { ok: false, error }
 */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 });
  const key = hashIp(clientIp(req.headers), process.env.EVIDENCE_HASH_SALT || 'skytopdigital-evidence-v1') ?? 'unknown';
  const rl = limiter.hit(key);
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } });
  try {
    const analysis = await analyzeWebsite(parsed.data.url, { locale: parsed.data.locale, aiSummary: parsed.data.aiSummary });
    return NextResponse.json({ ok: true, analysis }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    const code = e instanceof AnalysisError ? e.code : 'network';
    const status = code === 'invalid_url' || code === 'blocked_host' ? 400 : 422;
    return NextResponse.json({ ok: false, error: code }, { status });
  }
}
