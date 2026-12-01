import { describe, expect, it } from 'vitest';
import { classifyInterest, planFollowup, type FollowupInput } from './followup-schedule';

const sent = '2026-12-01T10:00:00Z';
const at = (days: number) => new Date(new Date(sent).getTime() + days * 86_400_000);
const base = (over: Partial<FollowupInput> = {}): FollowupInput => ({
  now: at(0),
  status: 'sent',
  sentAt: sent,
  firstViewedAt: null,
  validUntil: '2026-12-31',
  events: [],
  attemptedSteps: [],
  inboundRepliesSinceSent: 0,
  alreadyEscalated: false,
  ...over,
});

describe('planFollowup', () => {
  it('waits before day 3', () => expect(planFollowup(base({ now: at(2.9) })).action).toBe('none'));
  it('sends step 1 at day 3', () => expect(planFollowup(base({ now: at(3) }))).toMatchObject({ action: 'send_followup', step: 1 }));
  it('never repeats step 1', () => expect(planFollowup(base({ now: at(5), attemptedSteps: [1] })).action).toBe('none'));
  it('sends step 2 at day 7', () => expect(planFollowup(base({ now: at(7), attemptedSteps: [1] }))).toMatchObject({ action: 'send_followup', step: 2 }));
  it('does not skip step 1 even if late', () => expect(planFollowup(base({ now: at(8) }))).toMatchObject({ step: 1 }));
  it('escalates silent proposals after both reminders', () =>
    expect(planFollowup(base({ now: at(10), attemptedSteps: [1, 2] }))).toMatchObject({ action: 'escalate', reason: 'no_response' }));
  it('stops reminders once viewed', () =>
    expect(planFollowup(base({ now: at(3), firstViewedAt: at(1).toISOString(), events: [{ type: 'viewed', created_at: at(1).toISOString() }] })).action).toBe('none'));
  it('escalates hot interest once', () => {
    const events = [{ type: 'downloaded', created_at: at(1).toISOString() }];
    expect(planFollowup(base({ now: at(1), events })).action).toBe('escalate');
    expect(planFollowup(base({ now: at(1), events, alreadyEscalated: true })).action).toBe('none');
  });
  it('ignores closed proposals', () => expect(planFollowup(base({ status: 'accepted', now: at(3) })).action).toBe('none'));
  it('expires after validity', () => expect(planFollowup(base({ now: new Date('2027-01-01T12:00:00Z') })).action).toBe('expire'));
  it('does nothing for unsent proposals', () => expect(planFollowup(base({ sentAt: null, status: 'draft', now: at(5) })).action).toBe('none'));
});

describe('classifyInterest', () => {
  it('cold without signals', () => expect(classifyInterest([], 0)).toBe('cold'));
  it('warm after one view', () => expect(classifyInterest([{ type: 'viewed' }], 0)).toBe('warm'));
  it('hot after three views', () => expect(classifyInterest([{ type: 'viewed' }, { type: 'viewed' }, { type: 'viewed' }], 0)).toBe('hot'));
  it('hot on inbound reply', () => expect(classifyInterest([], 1)).toBe('hot'));
});
