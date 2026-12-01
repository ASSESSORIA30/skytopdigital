import 'server-only';
import type { QuoteInput } from '@/lib/pricing/engine';
import { createProposalForLead, sendProposalById } from './proposals';
import { qualifyLeadById } from './qualification';
import type { ProposalRef, SendResult } from './types';

/**
 * Sales engine public API (implemented by the sales/automation module).
 * Admin and portal code must call these functions instead of re-implementing sales logic.
 */
export type { AutomationKey } from './registry';
export type { ProposalRef, SendResult } from './types';

export { AUTOMATIONS, GATE_REASON_LABEL, automationDef } from './registry';
export { isEnabled, canSendExternally, logRun, getAutomationSettings, dryRunAutomation } from './automations';
export { notifyHuman } from './notify';
export { acceptProposal, getProposalByToken, proposalUrl, recomputeQuote } from './proposals';
export { runFollowups } from './followup';
export { analyzeWebsite } from './website-analysis';

/** Creates a draft proposal for a lead. The quote is always recomputed on the server from the catalog. */
export async function createProposalFromLead(
  leadId: string,
  opts?: { items?: QuoteInput['items']; validDays?: number; actorId?: string },
): Promise<ProposalRef> {
  return createProposalForLead(leadId, opts);
}

/**
 * Sends the proposal link. Never sends unless the automation and its external-sending switch are on,
 * the channel is configured and the lead consented; otherwise records a 'blocked' communication.
 */
export async function sendProposal(proposalId: string, channel: 'email' | 'whatsapp', actorId?: string): Promise<SendResult> {
  return sendProposalById(proposalId, channel, actorId);
}

/** Scores the lead (AI with rule-based fallback) and stores the result. */
export async function qualifyLead(leadId: string): Promise<{ score: number; summary: string }> {
  const q = await qualifyLeadById(leadId);
  return { score: q.score, summary: q.summary };
}
