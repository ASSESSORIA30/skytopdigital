/**
 * Row types for the CRM tables (see supabase/migrations/20261201000000_init.sql).
 * The Supabase client is untyped, so query helpers cast to these shapes.
 */

export const LEAD_STAGES = [
  'new_contact',
  'qualified',
  'proposal_sent',
  'negotiation',
  'accepted',
  'contracted',
  'in_development',
  'active',
  'lost',
] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];
/** Stages of the open funnel, in order (everything except `lost`). */
export const FUNNEL_STAGES = LEAD_STAGES.filter((s): s is Exclude<LeadStage, 'lost'> => s !== 'lost');
/** Stages that count as a won deal. */
export const WON_STAGES: LeadStage[] = ['accepted', 'contracted', 'in_development', 'active'];

export const PROPOSAL_STATUSES = ['draft', 'sent', 'viewed', 'accepted', 'rejected', 'expired'] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];
export const CONTRACT_STATUSES = ['draft', 'pending_signature', 'signed', 'active', 'ended', 'cancelled'] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];
export type SubscriptionStatus = 'incomplete' | 'trialing' | 'active' | 'past_due' | 'unpaid' | 'paused' | 'canceled';
export const PROJECT_STATUSES = ['planning', 'design', 'development', 'review', 'live', 'paused'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export const TASK_STATUSES = ['todo', 'in_progress', 'done', 'cancelled'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export const PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];
export const CHANNELS = ['email', 'whatsapp', 'web', 'phone', 'meeting', 'note'] as const;
export type Channel = (typeof CHANNELS)[number];
export const DIRECTIONS = ['inbound', 'outbound', 'internal'] as const;
export type Direction = (typeof DIRECTIONS)[number];
export const COMM_STATUSES = ['logged', 'queued', 'sent', 'delivered', 'failed', 'blocked'] as const;
export type CommStatus = (typeof COMM_STATUSES)[number];
export type TicketType = 'change_request' | 'incident' | 'question' | 'addon_request';
export type TicketStatus = 'open' | 'in_progress' | 'waiting_client' | 'resolved' | 'closed';
export type Interest = 'cold' | 'warm' | 'hot' | 'unknown';

type Json = unknown;

export interface StaffMember {
  id: string;
  full_name: string | null;
  role: 'admin' | 'staff';
}

export interface Lead {
  id: string;
  stage: LeadStage;
  company: string | null;
  contact_name: string;
  email: string;
  phone: string | null;
  website: string | null;
  sector: string | null;
  locale: 'ca' | 'es';
  source: string;
  needs: Json;
  budget_monthly_cents: number | null;
  quote: Json;
  monthly_estimate_cents: number | null;
  score: number | null;
  qualification: Json;
  interest: Interest | null;
  needs_human: boolean;
  assigned_to: string | null;
  client_id: string | null;
  lost_reason: string | null;
  next_action_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConfiguratorSession {
  id: string;
  lead_id: string | null;
  locale: string;
  answers: Json;
  website_analysis: Json;
  recommendation: Json;
  quote: Json;
  created_at: string;
}

export interface Proposal {
  id: string;
  number: string;
  public_token: string;
  lead_id: string | null;
  client_id: string | null;
  status: ProposalStatus;
  locale: string;
  title: string;
  summary: string | null;
  quote: Json;
  catalog_version: string;
  monthly_net_cents: number;
  min_term_months: number;
  valid_until: string;
  sent_at: string | null;
  first_viewed_at: string | null;
  accepted_at: string | null;
  accepted_name: string | null;
  accepted_tax_id: string | null;
  rejected_at: string | null;
  created_at: string;
}

export interface ProposalEvent {
  id: number;
  proposal_id: string;
  type: 'created' | 'sent' | 'viewed' | 'downloaded' | 'accepted' | 'rejected' | 'followup_sent' | 'question';
  meta: Json;
  created_at: string;
}

export interface Client {
  id: string;
  name: string;
  legal_name: string | null;
  tax_id: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  notes: string | null;
  created_at: string;
}

export interface Contract {
  id: string;
  client_id: string;
  proposal_id: string | null;
  status: ContractStatus;
  title: string;
  start_date: string | null;
  min_term_months: number;
  monthly_net_cents: number;
  document_path: string | null;
  signed_at: string | null;
  created_at: string;
}

export interface Subscription {
  id: string;
  client_id: string;
  contract_id: string | null;
  status: SubscriptionStatus;
  items: Json;
  monthly_net_cents: number;
  current_period_end: string | null;
  cancel_at: string | null;
  livemode: boolean;
  created_at: string;
}

export interface Project {
  id: string;
  client_id: string;
  contract_id: string | null;
  name: string;
  service: string;
  status: ProjectStatus;
  progress: number;
  start_date: string | null;
  due_date: string | null;
  client_visible_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectNote {
  id: string;
  project_id: string;
  author_id: string | null;
  body: string;
  created_at: string;
}

export interface Milestone {
  id: string;
  project_id: string;
  title: string;
  due_date: string | null;
  done_at: string | null;
  sort: number;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  due_at: string | null;
  assigned_to: string | null;
  lead_id: string | null;
  client_id: string | null;
  project_id: string | null;
  created_at: string;
}

export interface Communication {
  id: string;
  lead_id: string | null;
  client_id: string | null;
  channel: Channel;
  direction: Direction;
  subject: string | null;
  body: string | null;
  status: CommStatus;
  automation_key: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Ticket {
  id: string;
  client_id: string;
  project_id: string | null;
  type: TicketType;
  title: string;
  status: TicketStatus;
  priority: Priority;
  created_at: string;
}

export interface ClientDocument {
  id: string;
  client_id: string;
  kind: 'contract' | 'invoice' | 'proposal' | 'brief' | 'asset' | 'other';
  name: string;
  storage_path: string;
  size_bytes: number | null;
  created_at: string;
  /** Short-lived signed download URL (real mode only). */
  url?: string | null;
}

