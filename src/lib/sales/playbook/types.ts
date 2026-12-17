/**
 * Sales playbook (SkyTop Sales AI). Pure, deterministic helpers that prepare and check commercial
 * messages. Nothing in this folder sends, schedules or stores anything: drafts are for a person to
 * review, and every external send still goes through `evaluateSendGate` (registry.ts).
 */
export type PlaybookLocale = 'ca' | 'es';
export type L<T = string> = Record<PlaybookLocale, T>;

/** Commercial stages covered by the playbook, in order. */
export const STAGES = ['first_contact', 'diagnosis', 'proposal', 'objection', 'meeting', 'close', 'followup'] as const;
export type Stage = (typeof STAGES)[number];

export type Channel = 'email' | 'whatsapp' | 'phone' | 'linkedin' | 'in_person';

/** Something we actually observed about the prospect. Drafts may only reference these. */
export interface Signal {
  /** e.g. 'website', 'job_post', 'news', 'referral', 'inbound_form', 'event', 'reply'. */
  kind: string;
  /** What we saw, written as a neutral fact ("la web no té versió en castellà"). */
  fact: string;
  /** Where it was observed (URL or note). Required: no source, no claim. */
  source: string;
}
