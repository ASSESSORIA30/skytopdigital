import { describe, expect, it } from 'vitest';
import { AUTOMATIONS, DEFAULT_SETTINGS, evaluateSendGate, latestConsent } from './registry';

const on = { enabled: true, external_sending: true };

describe('evaluateSendGate', () => {
  const ok = { key: 'proposal_email' as const, channel: 'email' as const, setting: on, channelConfigured: true, consentGranted: true, hasRecipient: true };
  it('allows only when every condition holds', () => expect(evaluateSendGate(ok)).toEqual({ allowed: true }));
  it('blocks when the automation is off', () => expect(evaluateSendGate({ ...ok, setting: { ...on, enabled: false } })).toMatchObject({ reason: 'automation_disabled' }));
  it('blocks when external sending is off', () =>
    expect(evaluateSendGate({ ...ok, setting: { ...on, external_sending: false } })).toMatchObject({ reason: 'external_sending_off' }));
  it('blocks without credentials', () => expect(evaluateSendGate({ ...ok, channelConfigured: false })).toMatchObject({ reason: 'channel_not_configured' }));
  it('blocks without consent', () => expect(evaluateSendGate({ ...ok, consentGranted: false })).toMatchObject({ reason: 'no_consent' }));
  it('blocks a channel the automation does not use', () => expect(evaluateSendGate({ ...ok, channel: 'whatsapp' })).toMatchObject({ reason: 'channel_not_supported' }));
  it('does not require lead consent for internal notifications', () =>
    expect(evaluateSendGate({ ...ok, key: 'human_handoff', consentGranted: null })).toEqual({ allowed: true }));
  it('blocks with missing setting', () => expect(evaluateSendGate({ ...ok, setting: null })).toMatchObject({ allowed: false }));
});

describe('defaults', () => {
  it('ship with every external send off', () => {
    for (const a of AUTOMATIONS) expect(DEFAULT_SETTINGS[a.key].external_sending).toBe(false);
  });
  it('enable only the seeded automations', () => {
    const enabled = AUTOMATIONS.filter((a) => DEFAULT_SETTINGS[a.key].enabled).map((a) => a.key).sort();
    expect(enabled).toEqual(['human_handoff', 'lead_capture', 'proposal_acceptance']);
  });
});

describe('latestConsent', () => {
  it('uses the most recent row for the purpose', () => {
    const rows = [
      { purpose: 'commercial_email', granted: true, created_at: '2026-12-01T10:00:00Z' },
      { purpose: 'commercial_email', granted: false, created_at: '2026-12-02T10:00:00Z' },
      { purpose: 'whatsapp', granted: true, created_at: '2026-12-03T10:00:00Z' },
    ];
    expect(latestConsent(rows, 'commercial_email')).toBe(false);
    expect(latestConsent(rows, 'whatsapp')).toBe(true);
    expect(latestConsent([], 'whatsapp')).toBe(false);
  });
});
