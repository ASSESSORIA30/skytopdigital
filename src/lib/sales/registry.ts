/**
 * Automation registry (pure data + gating rules, no I/O). The DB table `automation_settings` holds
 * the two switches per key; this file describes what each automation does and what it needs.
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

export type ExternalChannel = 'email' | 'whatsapp';
export type Requirement = 'supabase' | 'ai' | 'email' | 'whatsapp' | 'notify_email';

export interface AutomationDef {
  key: AutomationKey;
  label: string;
  description: string;
  trigger: string;
  /** Channels it can use to send messages outside the company. Empty = never sends externally. */
  channels: ExternalChannel[];
  /** Recipients: the lead (consent required) or the internal sales team. */
  recipient: 'lead' | 'internal' | 'none';
  requires: Requirement[];
  /** Optional requirements: the automation works without them but degrades (e.g. rules instead of AI). */
  optional: Requirement[];
}

export const AUTOMATIONS: AutomationDef[] = [
  {
    key: 'lead_capture',
    label: 'Captació de leads',
    description: 'Desa les sol·licituds del configurador (contacte, respostes, pressupost recalculat i consentiments) i crea una tasca per contactar.',
    trigger: 'POST /api/leads des del configurador públic',
    channels: [],
    recipient: 'none',
    requires: ['supabase'],
    optional: [],
  },
  {
    key: 'lead_qualification',
    label: 'Qualificació del lead',
    description: 'Puntua el lead de 0 a 100 (encaix, urgència, pressupost) i recomana serveis del catàleg. Amb IA si està configurada; si no, amb regles fixes.',
    trigger: 'Després de desar un lead nou',
    channels: [],
    recipient: 'none',
    requires: ['supabase'],
    optional: ['ai'],
  },
  {
    key: 'proposal_generation',
    label: 'Generació de proposta',
    description: 'Crea la proposta numerada (STD-AAAA-NNNN) amb el pressupost recalculat al servidor i validesa de 30 dies.',
    trigger: 'Després de desar (i qualificar) un lead',
    channels: [],
    recipient: 'none',
    requires: ['supabase'],
    optional: [],
  },
  {
    key: 'proposal_email',
    label: 'Enviament de proposta per correu',
    description: 'Envia l’enllaç de la proposta al lead per correu electrònic.',
    trigger: 'Després de generar la proposta, o manualment des de l’admin',
    channels: ['email'],
    recipient: 'lead',
    requires: ['supabase', 'email'],
    optional: [],
  },
  {
    key: 'proposal_whatsapp',
    label: 'Enviament de proposta per WhatsApp',
    description: 'Envia una plantilla de WhatsApp aprovada per Meta amb l’enllaç de la proposta.',
    trigger: 'Manualment des de l’admin',
    channels: ['whatsapp'],
    recipient: 'lead',
    requires: ['supabase', 'whatsapp'],
    optional: [],
  },
  {
    key: 'proposal_followup',
    label: 'Seguiment de propostes',
    description: 'Recordatoris a +3 i +7 dies si la proposta no s’ha obert ni acceptat. Si no hi ha resposta, passa a una persona.',
    trigger: 'Tasca programada diària (/api/cron/followups)',
    channels: ['email'],
    recipient: 'lead',
    requires: ['supabase', 'email'],
    optional: [],
  },
  {
    key: 'interest_detection',
    label: 'Detecció d’interès',
    description: 'Classifica l’interès (fred, tebi, calent) segons obertures, descàrregues i respostes, i avisa quan cal trucar.',
    trigger: 'Tasca programada diària (/api/cron/followups)',
    channels: [],
    recipient: 'none',
    requires: ['supabase'],
    optional: [],
  },
  {
    key: 'sales_assistant',
    label: 'Assessor comercial amb IA',
    description: 'Xat del configurador que pregunta pel negoci i calcula pressupostos només amb el motor de preus.',
    trigger: 'Visitant del configurador (POST /api/advisor)',
    channels: [],
    recipient: 'none',
    requires: ['ai'],
    optional: [],
  },
  {
    key: 'human_handoff',
    label: 'Derivació a una persona',
    description: 'Crea una tasca d’alta prioritat i, si el correu està activat, avisa l’equip comercial.',
    trigger: 'Quan la qualificació, el seguiment o l’acceptació ho requereixen',
    channels: ['email'],
    recipient: 'internal',
    requires: ['supabase'],
    optional: ['email', 'notify_email'],
  },
  {
    key: 'proposal_acceptance',
    label: 'Acceptació digital',
    description: 'Permet acceptar la proposta a la pàgina pública amb nom, NIF, casella de condicions i evidència (hora, IP xifrada, navegador, hash del pressupost).',
    trigger: 'POST /api/proposals/[token]/accept',
    channels: [],
    recipient: 'none',
    requires: ['supabase'],
    optional: [],
  },
  {
    key: 'contracting_kickoff',
    label: 'Inici de contractació',
    description: 'En acceptar: crea el client, un contracte en esborrany, el projecte en planificació i la tasca d’inici. (Pagament amb Stripe: pendent.)',
    trigger: 'Després d’una acceptació digital',
    channels: [],
    recipient: 'none',
    requires: ['supabase'],
    optional: [],
  },
];

export const AUTOMATION_KEYS = AUTOMATIONS.map((a) => a.key);
export const automationDef = (key: AutomationKey) => AUTOMATIONS.find((a) => a.key === key)!;

export interface AutomationSetting {
  key: AutomationKey;
  enabled: boolean;
  external_sending: boolean;
  config: Record<string, unknown>;
  updated_at?: string | null;
}

/** Mirrors the seed in the init migration. Used when the DB is not reachable. */
export const DEFAULT_SETTINGS: Record<AutomationKey, AutomationSetting> = Object.fromEntries(
  AUTOMATION_KEYS.map((key) => [
    key,
    { key, enabled: ['lead_capture', 'human_handoff', 'proposal_acceptance'].includes(key), external_sending: false, config: {} },
  ]),
) as Record<AutomationKey, AutomationSetting>;

export type SendGate =
  | { allowed: true }
  | {
      allowed: false;
      reason: 'automation_disabled' | 'external_sending_off' | 'channel_not_configured' | 'channel_not_supported' | 'no_consent' | 'no_recipient';
    };

/**
 * The single rule for every external send. All conditions must hold:
 * 1. the automation is enabled; 2. its external-sending switch is on; 3. the channel provider is
 * configured (credentials); 4. the automation is allowed to use that channel; 5. for messages to a
 * lead, the lead has an explicit, non-withdrawn consent for the channel.
 */
export function evaluateSendGate(input: {
  key: AutomationKey;
  channel: ExternalChannel;
  setting: Pick<AutomationSetting, 'enabled' | 'external_sending'> | null;
  channelConfigured: boolean;
  /** null when the recipient is internal staff (no marketing consent needed). */
  consentGranted: boolean | null;
  hasRecipient: boolean;
}): SendGate {
  const def = automationDef(input.key);
  if (!input.setting?.enabled) return { allowed: false, reason: 'automation_disabled' };
  if (!input.setting.external_sending) return { allowed: false, reason: 'external_sending_off' };
  if (!def.channels.includes(input.channel)) return { allowed: false, reason: 'channel_not_supported' };
  if (!input.channelConfigured) return { allowed: false, reason: 'channel_not_configured' };
  if (!input.hasRecipient) return { allowed: false, reason: 'no_recipient' };
  if (def.recipient === 'lead' && input.consentGranted !== true) return { allowed: false, reason: 'no_consent' };
  return { allowed: true };
}

export const consentPurposeFor = (channel: ExternalChannel) => (channel === 'email' ? 'commercial_email' : 'whatsapp');

/** Latest consent row wins (a later withdrawal overrides an earlier grant). */
export function latestConsent(rows: { purpose: string; granted: boolean; created_at: string }[], purpose: string): boolean {
  const relevant = rows.filter((r) => r.purpose === purpose).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return relevant[0]?.granted === true;
}

export const GATE_REASON_LABEL: Record<Exclude<SendGate, { allowed: true }>['reason'], string> = {
  automation_disabled: 'L’automatització està desactivada',
  external_sending_off: 'L’enviament extern està desactivat',
  channel_not_configured: 'Falten les credencials del canal',
  channel_not_supported: 'Aquesta automatització no pot fer servir aquest canal',
  no_consent: 'El contacte no ha donat consentiment per a aquest canal',
  no_recipient: 'No hi ha destinatari (correu o telèfon)',
};
