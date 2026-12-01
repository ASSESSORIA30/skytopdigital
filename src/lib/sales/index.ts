import 'server-only';
import type { QuoteInput } from '@/lib/pricing/engine';

/**
 * Sales engine public API (implemented by the sales/automation module).
 * Admin and portal code must call these functions instead of re-implementing sales logic.
 */
export type AutomationKey =
  | 'lead_capture'
  | 'lead_qualification'
  | 'proposal_generation'
  | 'proposal_email'
  | 'proposal_whatsapp'
  | 'proposal_followup'
  | 'interest_detection'
  | 'sales_assistant'
  | 'human_handoff'
  | 'proposal_acceptance'
  | 'contracting_kickoff';

export interface ProposalRef { id: string; number: string; token: string }
export type SendResult = { status: 'sent' | 'blocked' | 'dry_run'; reason?: string };

export async function createProposalFromLead(
  _leadId: string,
  _opts?: { items?: QuoteInput['items']; validDays?: number; actorId?: string },
): Promise<ProposalRef> {
  throw new Error('createProposalFromLead: not implemented yet');
}

export async function sendProposal(_proposalId: string, _channel: 'email' | 'whatsapp', _actorId?: string): Promise<SendResult> {
  throw new Error('sendProposal: not implemented yet');
}

export async function qualifyLead(_leadId: string): Promise<{ score: number; summary: string }> {
  throw new Error('qualifyLead: not implemented yet');
}
