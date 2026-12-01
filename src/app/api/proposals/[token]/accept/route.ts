import { NextResponse } from 'next/server';
import { getTranslations } from 'next-intl/server';
import { features } from '@/lib/env';
import { clientIp } from '@/lib/sales/evidence';
import { acceptProposal, acceptanceInput, TOKEN_RE } from '@/lib/sales/proposals';
import { SlidingWindowLimiter } from '@/lib/sales/rate-limit';

export const runtime = 'nodejs';

const limiter = new SlidingWindowLimiter(5, 10 * 60_000);

/**
 * POST { name, taxId, acceptConditions: true, locale } →
 *   200 { ok: true, acceptedAt, number } | 4xx { ok: false, error }
 */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN_RE.test(token) && token !== 'demo') return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
  if (!limiter.hit(token).allowed) return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 });
  const parsed = acceptanceInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'invalid', fields: parsed.error.issues.map((i) => String(i.path[0] ?? '')) }, { status: 400 });
  }
  if (!features.supabaseAdmin) return NextResponse.json({ ok: false, error: 'demo' }, { status: 409 });
  const t = await getTranslations({ locale: parsed.data.locale, namespace: 'advisor' });
  const result = await acceptProposal(token, parsed.data, {
    ip: clientIp(req.headers),
    userAgent: req.headers.get('user-agent'),
    conditionsText: t('proposal.accept.checkbox'),
  });
  if (!result.ok) {
    const status = result.error === 'not_found' ? 404 : result.error === 'disabled' ? 503 : 409;
    return NextResponse.json(result, { status });
  }
  return NextResponse.json(result);
}
