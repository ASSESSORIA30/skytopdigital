import { NextResponse } from 'next/server';
import { features } from '@/lib/env';
import { loadCatalog } from '@/lib/catalog/load';
import { DEMO_PROPOSAL_TOKEN, demoProposal } from '@/lib/demo/sales';
import { pdfResponse, renderProposalPdf } from '@/lib/sales/pdf';
import { getProposalByToken, proposalUrl, recordProposalEvent, type PublicProposal } from '@/lib/sales/proposals';

export const runtime = 'nodejs';
export const maxDuration = 30;

/** GET /api/proposals/:token/pdf[?inline=1] → application/pdf (records a 'downloaded' event). */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let p: PublicProposal | null = null;
  if (!features.supabaseAdmin) {
    if (token === DEMO_PROPOSAL_TOKEN) p = demoProposal(new URL(req.url).searchParams.get('locale') === 'es' ? 'es' : 'ca');
  } else {
    p = await getProposalByToken(token);
  }
  if (!p) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
  const catalog = await loadCatalog();
  const buf = await renderProposalPdf({
    locale: p.locale,
    number: p.number,
    issuedAt: p.createdAt.slice(0, 10),
    validUntil: p.validUntil,
    contact: p.contact,
    summary: p.summary,
    quote: p.quote,
    catalog,
    acceptUrl: p.status === 'accepted' || p.expired ? null : proposalUrl(p.token, p.locale),
  });
  if (features.supabaseAdmin) await recordProposalEvent(p.id, 'downloaded', {});
  return pdfResponse(buf, `${p.number}.pdf`, new URL(req.url).searchParams.get('inline') !== '1');
}
