import 'server-only';
import { env, features } from '@/lib/env';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import {
  AUTOMATION_KEYS,
  DEFAULT_SETTINGS,
  automationDef,
  consentPurposeFor,
  evaluateSendGate,
  latestConsent,
  type AutomationKey,
  type AutomationSetting,
  type ExternalChannel,
  type Requirement,
  type SendGate,
} from './registry';

export * from './registry';

/** Service-role client or a clear error. Only for server code that already validated its input. */
export function adminDb() {
  const db = createSupabaseAdminClient();
  if (!db) throw new Error('Supabase (service role) no està configurat');
  return db;
}

/** Reads all switches. Falls back to the seeded defaults if the DB is missing or unreachable. */
export async function getAutomationSettings(): Promise<Record<AutomationKey, AutomationSetting>> {
  const db = createSupabaseAdminClient();
  const out = structuredClone(DEFAULT_SETTINGS);
  if (!db) return out;
  const { data, error } = await db.from('automation_settings').select('key, enabled, external_sending, config, updated_at');
  if (error || !data) {
    console.error('[automations] could not read settings, using safe defaults', error?.message);
    return out;
  }
  for (const row of data) {
    if ((AUTOMATION_KEYS as string[]).includes(row.key)) {
      out[row.key as AutomationKey] = {
        key: row.key as AutomationKey,
        enabled: Boolean(row.enabled),
        external_sending: Boolean(row.external_sending),
        config: (row.config as Record<string, unknown>) ?? {},
        updated_at: row.updated_at,
      };
    }
  }
  return out;
}

export async function getAutomationSetting(key: AutomationKey): Promise<AutomationSetting> {
  return (await getAutomationSettings())[key];
}

export async function isEnabled(key: AutomationKey): Promise<boolean> {
  return (await getAutomationSetting(key)).enabled;
}

export function requirementMet(r: Requirement): boolean {
  switch (r) {
    case 'supabase':
      return features.supabaseAdmin;
    case 'ai':
      return features.ai;
    case 'email':
      return features.email;
    case 'whatsapp':
      return features.whatsapp;
    case 'notify_email':
      return Boolean(env.salesNotifyEmail);
  }
}

const channelConfigured = (channel: ExternalChannel) => (channel === 'email' ? features.email : features.whatsapp);

/**
 * Whether `key` may send a message through `channel` right now.
 * Pass `leadId = null` only for internal notifications to the sales team (no consent needed).
 */
export async function canSendExternally(
  key: AutomationKey,
  channel: ExternalChannel,
  leadId: string | null,
  opts: { hasRecipient?: boolean } = {},
): Promise<SendGate> {
  const setting = await getAutomationSetting(key);
  let consentGranted: boolean | null = null;
  const def = automationDef(key);
  if (def.recipient === 'lead') {
    consentGranted = false;
    const db = createSupabaseAdminClient();
    if (db && leadId) {
      const { data } = await db.from('consents').select('purpose, granted, created_at').eq('lead_id', leadId);
      consentGranted = latestConsent(data ?? [], consentPurposeFor(channel));
    }
  }
  return evaluateSendGate({
    key,
    channel,
    setting,
    channelConfigured: channelConfigured(channel),
    consentGranted,
    hasRecipient: opts.hasRecipient ?? true,
  });
}

export type RunStatus = 'skipped' | 'success' | 'error' | 'dry_run';

/** Writes an automation_runs row. Never throws (logging must not break the business flow). */
export async function logRun(
  key: AutomationKey,
  status: RunStatus,
  data: { leadId?: string | null; proposalId?: string | null; input?: unknown; output?: unknown; error?: string | null } = {},
) {
  const db = createSupabaseAdminClient();
  if (!db) return;
  const { error } = await db.from('automation_runs').insert({
    key,
    status,
    lead_id: data.leadId ?? null,
    proposal_id: data.proposalId ?? null,
    input: (data.input ?? null) as never,
    output: (data.output ?? null) as never,
    error: data.error ? data.error.slice(0, 2000) : null,
  });
  if (error) console.error('[automations] logRun failed', key, error.message);
}

export interface DryRunReport {
  key: AutomationKey;
  enabled: boolean;
  externalSending: boolean;
  missing: Requirement[];
  missingOptional: Requirement[];
  channels: { channel: ExternalChannel; gate: SendGate }[];
  wouldRun: boolean;
}

/** "Prova en sec": evaluates switches and credentials without touching any lead or sending anything. */
export async function dryRunAutomation(key: AutomationKey): Promise<DryRunReport> {
  const def = automationDef(key);
  const setting = await getAutomationSetting(key);
  const channels = def.channels.map((channel) => ({
    channel,
    // Hypothetical recipient with consent: shows whether the switches/credentials would allow it.
    gate: evaluateSendGate({ key, channel, setting, channelConfigured: channelConfigured(channel), consentGranted: true, hasRecipient: true }),
  }));
  const report: DryRunReport = {
    key,
    enabled: setting.enabled,
    externalSending: setting.external_sending,
    missing: def.requires.filter((r) => !requirementMet(r)),
    missingOptional: def.optional.filter((r) => !requirementMet(r)),
    channels,
    wouldRun: setting.enabled && def.requires.every(requirementMet),
  };
  await logRun(key, 'dry_run', { input: { manual: true }, output: report });
  return report;
}
