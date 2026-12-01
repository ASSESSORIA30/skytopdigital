/**
 * Follow-up and interest rules (pure). The cron job loads the data and applies the plan.
 *
 * - Reminders at +3 and +7 days after the proposal was sent, only while it has NOT been opened.
 * - Once opened, no automatic reminders: interest is classified and a person follows up.
 * - Hot interest (≥3 views, a PDF download, a question or an inbound reply) → escalate to a human.
 * - No reaction 10 days after sending → escalate (a person decides whether to call or close it).
 * - Past its validity date → expire.
 */

export const FOLLOWUP_OFFSETS_DAYS = [3, 7] as const;
export const ESCALATE_SILENT_AFTER_DAYS = 10;
const DAY = 86_400_000;

export type Interest = 'cold' | 'warm' | 'hot' | 'unknown';

export interface FollowupInput {
  now: Date;
  status: 'draft' | 'sent' | 'viewed' | 'accepted' | 'rejected' | 'expired';
  sentAt: string | null;
  firstViewedAt: string | null;
  validUntil: string; // YYYY-MM-DD
  events: { type: string; created_at: string }[];
  /** Steps (1-based) already attempted, sent or blocked, so they are never repeated. */
  attemptedSteps: number[];
  inboundRepliesSinceSent: number;
  alreadyEscalated: boolean;
}

export interface FollowupPlan {
  action: 'none' | 'expire' | 'send_followup' | 'escalate';
  step?: number;
  interest: Interest;
  reason: string;
}

export function classifyInterest(events: { type: string }[], inboundReplies: number): Interest {
  const views = events.filter((e) => e.type === 'viewed').length;
  const strong = events.some((e) => e.type === 'downloaded' || e.type === 'question') || inboundReplies > 0;
  if (strong || views >= 3) return 'hot';
  if (views >= 1) return 'warm';
  return 'cold';
}

export function planFollowup(i: FollowupInput): FollowupPlan {
  const interest = classifyInterest(i.events, i.inboundRepliesSinceSent);
  if (['accepted', 'rejected', 'expired'].includes(i.status)) return { action: 'none', interest, reason: 'closed' };
  // Valid through the end of validUntil (Europe/Madrid ≈ UTC+1/+2; a few hours of grace is fine).
  if (i.now.getTime() > new Date(`${i.validUntil}T23:59:59Z`).getTime()) return { action: 'expire', interest, reason: 'validity_passed' };

  const baseIso = i.sentAt ?? null;
  if (!baseIso) return { action: 'none', interest, reason: 'not_sent' };
  const elapsedDays = (i.now.getTime() - new Date(baseIso).getTime()) / DAY;

  if (interest === 'hot') {
    return i.alreadyEscalated ? { action: 'none', interest, reason: 'already_escalated' } : { action: 'escalate', interest, reason: 'hot_interest' };
  }
  const viewed = Boolean(i.firstViewedAt) || interest === 'warm';
  if (viewed) return { action: 'none', interest, reason: 'viewed_waiting' };

  // Not opened yet: reminders in order, never skipping or repeating a step.
  for (let s = 0; s < FOLLOWUP_OFFSETS_DAYS.length; s++) {
    const step = s + 1;
    if (i.attemptedSteps.includes(step)) continue;
    if (elapsedDays >= FOLLOWUP_OFFSETS_DAYS[s]!) return { action: 'send_followup', step, interest, reason: `day_${FOLLOWUP_OFFSETS_DAYS[s]}` };
    return { action: 'none', interest, reason: 'waiting' };
  }
  if (elapsedDays >= ESCALATE_SILENT_AFTER_DAYS && !i.alreadyEscalated) return { action: 'escalate', interest, reason: 'no_response' };
  return { action: 'none', interest, reason: 'waiting' };
}
