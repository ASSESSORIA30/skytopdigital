import 'server-only';
import { cache } from 'react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isDemoMode } from '@/lib/demo';
import { getDemoCrm } from '@/lib/demo/crm';
import { endOfTodayUtc } from './format';
import {
  FUNNEL_STAGES,
  LEAD_STAGES,
  WON_STAGES,
  type Channel,
  type Client,
  type ClientDocument,
  type Communication,
  type CommStatus,
  type ConfiguratorSession,
  type Contract,
  type ContractStatus,
  type Direction,
  type Interest,
  type Lead,
  type LeadStage,
  type Milestone,
  type Project,
  type ProjectNote,
  type ProjectStatus,
  type Proposal,
  type ProposalEvent,
  type ProposalStatus,
  type StaffMember,
  type Subscription,
  type Task,
  type TaskStatus,
  type Ticket,
} from './types';

/**
 * Typed data access for the admin CRM. Real mode queries go through the session-bound Supabase client
 * so RLS always applies. Demo mode returns the fictitious dataset from `@/lib/demo/crm`.
 */

async function db() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error('Supabase no està configurat.');
  return supabase;
}

function check<T>(res: { data: unknown; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`No s'han pogut carregar ${what}: ${res.error.message}`);
  return (res.data ?? []) as T;
}

const demo = cache(() => getDemoCrm());

// ---------------------------------------------------------------------------
// Name resolution (lead / client / project / proposal ids → display names)
// ---------------------------------------------------------------------------
export interface NameMaps {
  leads: Map<string, string>;
  clients: Map<string, string>;
  projects: Map<string, string>;
  staff: Map<string, string>;
}

export const leadDisplayName = (l: Pick<Lead, 'company' | 'contact_name'>) =>
  l.company ? `${l.company} (${l.contact_name})` : l.contact_name;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Accepts 'none' or a profile id; anything else (a tampered URL) is ignored instead of breaking the query. */
const assigneeFilter = (v: string | undefined) => (v === 'none' || (v && (UUID_RE.test(v) || isDemoMode)) ? v : undefined);

const uniq = (ids: (string | null | undefined)[]) => [...new Set(ids.filter((x): x is string => Boolean(x)))];

export async function resolveNames(ids: { leads?: (string | null)[]; clients?: (string | null)[]; projects?: (string | null)[] }): Promise<NameMaps> {
  const leadIds = uniq(ids.leads ?? []);
  const clientIds = uniq(ids.clients ?? []);
  const projectIds = uniq(ids.projects ?? []);
  const staff = await listStaff();
  const staffMap = new Map(staff.map((s) => [s.id, s.full_name ?? 'Sense nom']));
  if (isDemoMode) {
    const d = demo();
    return {
      leads: new Map(d.leads.filter((l) => leadIds.includes(l.id)).map((l) => [l.id, leadDisplayName(l)])),
      clients: new Map(d.clients.filter((c) => clientIds.includes(c.id)).map((c) => [c.id, c.name])),
      projects: new Map(d.projects.filter((p) => projectIds.includes(p.id)).map((p) => [p.id, p.name])),
      staff: staffMap,
    };
  }
  const s = await db();
  const [l, c, p] = await Promise.all([
    leadIds.length ? s.from('leads').select('id, company, contact_name').in('id', leadIds) : Promise.resolve({ data: [], error: null }),
    clientIds.length ? s.from('clients').select('id, name').in('id', clientIds) : Promise.resolve({ data: [], error: null }),
    projectIds.length ? s.from('projects').select('id, name').in('id', projectIds) : Promise.resolve({ data: [], error: null }),
  ]);
  return {
    leads: new Map(check<Pick<Lead, 'id' | 'company' | 'contact_name'>[]>(l, 'els contactes').map((r) => [r.id, leadDisplayName(r)])),
    clients: new Map(check<Pick<Client, 'id' | 'name'>[]>(c, 'els clients').map((r) => [r.id, r.name])),
    projects: new Map(check<Pick<Project, 'id' | 'name'>[]>(p, 'els projectes').map((r) => [r.id, r.name])),
    staff: staffMap,
  };
}

// ---------------------------------------------------------------------------
// Staff
// ---------------------------------------------------------------------------
export const listStaff = cache(async (): Promise<StaffMember[]> => {
  if (isDemoMode) return demo().staff;
  const s = await db();
  return check<StaffMember[]>(
    await s.from('profiles').select('id, full_name, role').in('role', ['admin', 'staff']).order('full_name'),
    "l'equip",
  );
});

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------
export interface LeadFilters {
  q?: string;
  stage?: LeadStage;
  source?: string;
  interest?: Interest;
  needsHuman?: boolean;
  /** 'none' = unassigned, otherwise a profile id. */
  assigned?: string;
}

export async function listLeads(filters: LeadFilters = {}): Promise<Lead[]> {
  const f = { ...filters, assigned: assigneeFilter(filters.assigned) };
  if (isDemoMode) {
    const q = f.q?.toLowerCase();
    return demo()
      .leads.filter((l) => !f.stage || l.stage === f.stage)
      .filter((l) => !f.source || l.source === f.source)
      .filter((l) => !f.interest || l.interest === f.interest)
      .filter((l) => !f.needsHuman || l.needs_human)
      .filter((l) => !f.assigned || (f.assigned === 'none' ? !l.assigned_to : l.assigned_to === f.assigned))
      .filter((l) => !q || [l.company, l.contact_name, l.email].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const s = await db();
  let query = s.from('leads').select('*').order('created_at', { ascending: false }).limit(500);
  if (f.stage) query = query.eq('stage', f.stage);
  if (f.source) query = query.eq('source', f.source);
  if (f.interest) query = query.eq('interest', f.interest);
  if (f.needsHuman) query = query.eq('needs_human', true);
  if (f.assigned) query = f.assigned === 'none' ? query.is('assigned_to', null) : query.eq('assigned_to', f.assigned);
  if (f.q) {
    // PostgREST filter syntax: strip characters that would break the `or` expression.
    const term = f.q.replace(/[%,()*\\]/g, ' ').trim();
    if (term) query = query.or(`company.ilike.%${term}%,contact_name.ilike.%${term}%,email.ilike.%${term}%`);
  }
  return check<Lead[]>(await query, 'els contactes');
}

export async function listLeadSources(): Promise<string[]> {
  if (isDemoMode) return [...new Set(demo().leads.map((l) => l.source))].sort();
  const s = await db();
  const rows = check<{ source: string }[]>(await s.from('leads').select('source').limit(2000), 'les fonts');
  return [...new Set(rows.map((r) => r.source))].sort();
}

export interface LeadDetail {
  lead: Lead;
  sessions: ConfiguratorSession[];
  communications: Communication[];
  tasks: Task[];
  proposals: Proposal[];
}

export async function getLeadDetail(id: string): Promise<LeadDetail | null> {
  if (isDemoMode) {
    const d = demo();
    const lead = d.leads.find((l) => l.id === id);
    if (!lead) return null;
    return {
      lead,
      sessions: d.sessions.filter((x) => x.lead_id === id),
      communications: d.communications.filter((x) => x.lead_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)),
      tasks: d.tasks.filter((x) => x.lead_id === id),
      proposals: d.proposals.filter((x) => x.lead_id === id),
    };
  }
  const s = await db();
  const { data: lead, error } = await s.from('leads').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(`No s'ha pogut carregar el contacte: ${error.message}`);
  if (!lead) return null;
  const [sessions, comms, tasks, proposals] = await Promise.all([
    s.from('configurator_sessions').select('*').eq('lead_id', id).order('created_at', { ascending: false }),
    s.from('communications').select('*').eq('lead_id', id).order('created_at', { ascending: false }).limit(200),
    s.from('tasks').select('*').eq('lead_id', id).order('due_at', { ascending: true, nullsFirst: false }),
    s.from('proposals').select('*').eq('lead_id', id).order('created_at', { ascending: false }),
  ]);
  return {
    lead: lead as Lead,
    sessions: check(sessions, 'les sessions del configurador'),
    communications: check(comms, 'les comunicacions'),
    tasks: check(tasks, 'les tasques'),
    proposals: check(proposals, 'les propostes'),
  };
}

// ---------------------------------------------------------------------------
// Proposals
// ---------------------------------------------------------------------------
export async function listProposals(f: { status?: ProposalStatus } = {}): Promise<Proposal[]> {
  if (isDemoMode) {
    return demo()
      .proposals.filter((p) => !f.status || p.status === f.status)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const s = await db();
  let q = s.from('proposals').select('*').order('created_at', { ascending: false }).limit(300);
  if (f.status) q = q.eq('status', f.status);
  return check<Proposal[]>(await q, 'les propostes');
}

export async function getProposalDetail(id: string): Promise<{ proposal: Proposal; events: ProposalEvent[]; lead: Lead | null } | null> {
  if (isDemoMode) {
    const d = demo();
    const proposal = d.proposals.find((p) => p.id === id);
    if (!proposal) return null;
    return {
      proposal,
      events: d.proposalEvents.filter((e) => e.proposal_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)),
      lead: d.leads.find((l) => l.id === proposal.lead_id) ?? null,
    };
  }
  const s = await db();
  const { data: proposal, error } = await s.from('proposals').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(`No s'ha pogut carregar la proposta: ${error.message}`);
  if (!proposal) return null;
  const p = proposal as Proposal;
  const [events, lead] = await Promise.all([
    s.from('proposal_events').select('*').eq('proposal_id', id).order('created_at', { ascending: false }),
    p.lead_id ? s.from('leads').select('*').eq('id', p.lead_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
  ]);
  return { proposal: p, events: check(events, "l'historial"), lead: (lead.data as Lead | null) ?? null };
}

// ---------------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------------
export interface ClientSummary extends Client {
  mrrCents: number;
  activeSubscriptions: number;
  activeContracts: number;
  openProjects: number;
  openTickets: number;
  isActive: boolean;
}

const ACTIVE_CONTRACT: ContractStatus[] = ['signed', 'active'];
const OPEN_TICKET = ['open', 'in_progress', 'waiting_client'];

export async function listClients(): Promise<ClientSummary[]> {
  let clients: Client[], subs: Subscription[], contracts: Contract[], projects: Project[], tickets: Ticket[];
  if (isDemoMode) {
    ({ clients, subscriptions: subs, contracts, projects, tickets } = demo());
  } else {
    const s = await db();
    const res = await Promise.all([
      s.from('clients').select('*').order('name').limit(1000),
      s.from('subscriptions').select('id, client_id, status, monthly_net_cents'),
      s.from('contracts').select('id, client_id, status'),
      s.from('projects').select('id, client_id, status'),
      s.from('tickets').select('id, client_id, status').in('status', OPEN_TICKET),
    ]);
    clients = check(res[0], 'els clients');
    subs = check(res[1], 'les subscripcions');
    contracts = check(res[2], 'els contractes');
    projects = check(res[3], 'els projectes');
    tickets = check(res[4], 'les sol·licituds');
  }
  return clients.map((c) => {
    const active = subs.filter((x) => x.client_id === c.id && x.status === 'active');
    const activeContracts = contracts.filter((x) => x.client_id === c.id && ACTIVE_CONTRACT.includes(x.status)).length;
    return {
      ...c,
      mrrCents: active.reduce((sum, x) => sum + x.monthly_net_cents, 0),
      activeSubscriptions: active.length,
      activeContracts,
      openProjects: projects.filter((x) => x.client_id === c.id && x.status !== 'live').length,
      openTickets: tickets.filter((x) => x.client_id === c.id && OPEN_TICKET.includes(x.status)).length,
      isActive: active.length > 0 || activeContracts > 0,
    };
  });
}

export interface ClientDetail {
  client: Client;
  contracts: Contract[];
  subscriptions: Subscription[];
  projects: Project[];
  tickets: Ticket[];
  documents: ClientDocument[];
  communications: Communication[];
  leads: Lead[];
}

export async function getClientDetail(id: string): Promise<ClientDetail | null> {
  if (isDemoMode) {
    const d = demo();
    const client = d.clients.find((c) => c.id === id);
    if (!client) return null;
    const by = <T extends { client_id: string | null }>(rows: T[]) => rows.filter((r) => r.client_id === id);
    return {
      client,
      contracts: by(d.contracts),
      subscriptions: by(d.subscriptions),
      projects: by(d.projects),
      tickets: by(d.tickets),
      documents: by(d.documents).map((doc) => ({ ...doc, url: null })),
      communications: by(d.communications),
      leads: by(d.leads),
    };
  }
  const s = await db();
  const { data: client, error } = await s.from('clients').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(`No s'ha pogut carregar el client: ${error.message}`);
  if (!client) return null;
  const res = await Promise.all([
    s.from('contracts').select('*').eq('client_id', id).order('created_at', { ascending: false }),
    s.from('subscriptions').select('*').eq('client_id', id).order('created_at', { ascending: false }),
    s.from('projects').select('*').eq('client_id', id).order('created_at', { ascending: false }),
    s.from('tickets').select('id, client_id, project_id, type, title, status, priority, created_at').eq('client_id', id).order('created_at', { ascending: false }).limit(50),
    s.from('documents').select('id, client_id, kind, name, storage_path, size_bytes, created_at').eq('client_id', id).order('created_at', { ascending: false }),
    s.from('communications').select('*').eq('client_id', id).order('created_at', { ascending: false }).limit(50),
    s.from('leads').select('*').eq('client_id', id),
  ]);
  const documents = check<ClientDocument[]>(res[4], 'els documents');
  // Short-lived signed URLs so staff can download private files (storage RLS still applies).
  if (documents.length) {
    const { data: signed } = await s.storage.from('client-documents').createSignedUrls(documents.map((d) => d.storage_path), 300);
    const urls = new Map((signed ?? []).map((x) => [x.path, x.signedUrl]));
    for (const doc of documents) doc.url = urls.get(doc.storage_path) ?? null;
  }
  return {
    client: client as Client,
    contracts: check(res[0], 'els contractes'),
    subscriptions: check(res[1], 'les subscripcions'),
    projects: check(res[2], 'els projectes'),
    tickets: check(res[3], 'les sol·licituds'),
    documents,
    communications: check(res[5], 'les comunicacions'),
    leads: check(res[6], 'els contactes'),
  };
}

// ---------------------------------------------------------------------------
// Contracts
// ---------------------------------------------------------------------------
export async function listContracts(f: { status?: ContractStatus } = {}): Promise<Contract[]> {
  if (isDemoMode) return demo().contracts.filter((c) => !f.status || c.status === f.status);
  const s = await db();
  let q = s.from('contracts').select('*').order('created_at', { ascending: false }).limit(500);
  if (f.status) q = q.eq('status', f.status);
  return check<Contract[]>(await q, 'els contractes');
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------
export async function listProjects(f: { status?: ProjectStatus } = {}): Promise<Project[]> {
  if (isDemoMode) return demo().projects.filter((p) => !f.status || p.status === f.status);
  const s = await db();
  let q = s.from('projects').select('*').order('updated_at', { ascending: false }).limit(500);
  if (f.status) q = q.eq('status', f.status);
  return check<Project[]>(await q, 'els projectes');
}

export interface ProjectDetail {
  project: Project;
  milestones: Milestone[];
  notes: ProjectNote[];
  tasks: Task[];
}

export async function getProjectDetail(id: string): Promise<ProjectDetail | null> {
  if (isDemoMode) {
    const d = demo();
    const project = d.projects.find((p) => p.id === id);
    if (!project) return null;
    return {
      project,
      milestones: d.milestones.filter((m) => m.project_id === id).sort((a, b) => a.sort - b.sort),
      notes: d.projectNotes.filter((n) => n.project_id === id),
      tasks: d.tasks.filter((t) => t.project_id === id),
    };
  }
  const s = await db();
  const { data: project, error } = await s.from('projects').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(`No s'ha pogut carregar el projecte: ${error.message}`);
  if (!project) return null;
  const [ms, notes, tasks] = await Promise.all([
    s.from('project_milestones').select('*').eq('project_id', id).order('sort').order('due_date'),
    s.from('project_notes').select('*').eq('project_id', id).order('created_at', { ascending: false }),
    s.from('tasks').select('*').eq('project_id', id).order('due_at', { ascending: true, nullsFirst: false }),
  ]);
  return { project: project as Project, milestones: check(ms, 'les fites'), notes: check(notes, 'les notes'), tasks: check(tasks, 'les tasques') };
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------
export interface TaskFilters {
  status?: TaskStatus | 'open';
  assigned?: string;
  dueBefore?: string;
}

export async function listTasks(filters: TaskFilters = {}): Promise<Task[]> {
  const f = { ...filters, assigned: assigneeFilter(filters.assigned) };
  const sortTasks = (a: Task, b: Task) => (a.due_at ?? '9999').localeCompare(b.due_at ?? '9999');
  if (isDemoMode) {
    return demo()
      .tasks.filter((t) => !f.status || (f.status === 'open' ? t.status === 'todo' || t.status === 'in_progress' : t.status === f.status))
      .filter((t) => !f.assigned || (f.assigned === 'none' ? !t.assigned_to : t.assigned_to === f.assigned))
      .filter((t) => !f.dueBefore || (t.due_at !== null && t.due_at <= f.dueBefore))
      .sort(sortTasks);
  }
  const s = await db();
  let q = s.from('tasks').select('*').order('due_at', { ascending: true, nullsFirst: false }).limit(500);
  if (f.status === 'open') q = q.in('status', ['todo', 'in_progress']);
  else if (f.status) q = q.eq('status', f.status);
  if (f.assigned) q = f.assigned === 'none' ? q.is('assigned_to', null) : q.eq('assigned_to', f.assigned);
  if (f.dueBefore) q = q.lte('due_at', f.dueBefore);
  return check<Task[]>(await q, 'les tasques');
}

// ---------------------------------------------------------------------------
// Communications
// ---------------------------------------------------------------------------
export interface CommFilters {
  channel?: Channel;
  direction?: Direction;
  status?: CommStatus;
}

export async function listCommunications(f: CommFilters = {}, limit = 200): Promise<Communication[]> {
  if (isDemoMode) {
    return demo()
      .communications.filter((c) => (!f.channel || c.channel === f.channel) && (!f.direction || c.direction === f.direction) && (!f.status || c.status === f.status))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  }
  const s = await db();
  let q = s.from('communications').select('*').order('created_at', { ascending: false }).limit(limit);
  if (f.channel) q = q.eq('channel', f.channel);
  if (f.direction) q = q.eq('direction', f.direction);
  if (f.status) q = q.eq('status', f.status);
  return check<Communication[]>(await q, 'les comunicacions');
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
export type ActivityItem =
  | { kind: 'communication'; at: string; item: Communication }
  | { kind: 'proposal_event'; at: string; item: ProposalEvent; proposal: Pick<Proposal, 'id' | 'number' | 'title'> | null };

export interface Dashboard {
  stageCounts: Record<LeadStage, number>;
  totalLeads: number;
  mrrCents: number;
  activeSubscriptions: number;
  testModeSubscriptions: number;
  openProposals: { count: number; monthlyCents: number };
  draftProposals: number;
  needsHuman: Lead[];
  todayTasks: Task[];
  activity: ActivityItem[];
}

function countStages(rows: { stage: LeadStage }[]) {
  const counts = Object.fromEntries(LEAD_STAGES.map((s) => [s, 0])) as Record<LeadStage, number>;
  for (const r of rows) counts[r.stage] += 1;
  return counts;
}

export async function getDashboard(): Promise<Dashboard> {
  const endToday = endOfTodayUtc().toISOString();
  let stages: { stage: LeadStage }[];
  let subs: Pick<Subscription, 'status' | 'monthly_net_cents' | 'livemode'>[];
  let proposals: Pick<Proposal, 'id' | 'number' | 'title' | 'status' | 'monthly_net_cents'>[];
  let needsHuman: Lead[];
  let events: ProposalEvent[];
  if (isDemoMode) {
    const d = demo();
    stages = d.leads;
    subs = d.subscriptions;
    proposals = d.proposals;
    needsHuman = d.leads.filter((l) => l.needs_human && l.stage !== 'lost');
    events = [...d.proposalEvents].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10);
  } else {
    const s = await db();
    const res = await Promise.all([
      s.from('leads').select('stage').limit(10000),
      s.from('subscriptions').select('status, monthly_net_cents, livemode').eq('status', 'active'),
      s.from('proposals').select('id, number, title, status, monthly_net_cents').limit(5000),
      s.from('leads').select('*').eq('needs_human', true).neq('stage', 'lost').order('updated_at', { ascending: false }).limit(20),
      s.from('proposal_events').select('*').order('created_at', { ascending: false }).limit(10),
    ]);
    stages = check(res[0], 'els contactes');
    subs = check(res[1], 'les subscripcions');
    proposals = check(res[2], 'les propostes');
    needsHuman = check(res[3], 'els contactes');
    events = check(res[4], "l'activitat");
  }
  const [todayTasks, comms] = await Promise.all([listTasks({ status: 'open', dueBefore: endToday }), listCommunications({}, 10)]);
  const activeSubs = subs.filter((x) => x.status === 'active');
  const open = proposals.filter((p) => p.status === 'sent' || p.status === 'viewed');
  const byId = new Map(proposals.map((p) => [p.id, p]));
  const activity: ActivityItem[] = [
    ...comms.map((c): ActivityItem => ({ kind: 'communication', at: c.created_at, item: c })),
    ...events.map((e): ActivityItem => {
      const p = byId.get(e.proposal_id);
      return { kind: 'proposal_event', at: e.created_at, item: e, proposal: p ? { id: p.id, number: p.number, title: p.title } : null };
    }),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12);
  return {
    stageCounts: countStages(stages),
    totalLeads: stages.length,
    mrrCents: activeSubs.reduce((sum, x) => sum + x.monthly_net_cents, 0),
    activeSubscriptions: activeSubs.length,
    testModeSubscriptions: activeSubs.filter((x) => !x.livemode).length,
    openProposals: { count: open.length, monthlyCents: open.reduce((sum, p) => sum + p.monthly_net_cents, 0) },
    draftProposals: proposals.filter((p) => p.status === 'draft').length,
    needsHuman,
    todayTasks,
    activity,
  };
}

// ---------------------------------------------------------------------------
// Statistics (only from real rows)
// ---------------------------------------------------------------------------
export interface Stats {
  totalLeads: number;
  stageCounts: Record<LeadStage, number>;
  /** For each funnel stage: open leads that are at that stage or beyond. */
  reached: { stage: LeadStage; count: number }[];
  sources: { source: string; total: number; won: number; lost: number }[];
  won: number;
  lost: number;
  lostReasons: { reason: string; count: number }[];
  avgSubscriptionCents: number | null;
  activeSubscriptions: number;
  avgAcceptedProposalCents: number | null;
  acceptedProposals: number;
  proposalsByStatus: Record<ProposalStatus, number>;
}

export async function getStats(): Promise<Stats> {
  type LeadLite = Pick<Lead, 'stage' | 'source' | 'lost_reason'>;
  let leads: LeadLite[];
  let subs: Pick<Subscription, 'status' | 'monthly_net_cents'>[];
  let proposals: Pick<Proposal, 'status' | 'monthly_net_cents'>[];
  if (isDemoMode) {
    const d = demo();
    leads = d.leads;
    subs = d.subscriptions;
    proposals = d.proposals;
  } else {
    const s = await db();
    const res = await Promise.all([
      s.from('leads').select('stage, source, lost_reason').limit(20000),
      s.from('subscriptions').select('status, monthly_net_cents').eq('status', 'active'),
      s.from('proposals').select('status, monthly_net_cents').limit(20000),
    ]);
    leads = check(res[0], 'els contactes');
    subs = check(res[1], 'les subscripcions');
    proposals = check(res[2], 'les propostes');
  }
  const stageCounts = countStages(leads);
  const open = leads.filter((l) => l.stage !== 'lost');
  const reached = FUNNEL_STAGES.map((stage, i) => ({
    stage,
    count: open.filter((l) => FUNNEL_STAGES.indexOf(l.stage as (typeof FUNNEL_STAGES)[number]) >= i).length,
  }));
  const sourceMap = new Map<string, { source: string; total: number; won: number; lost: number }>();
  for (const l of leads) {
    const row = sourceMap.get(l.source) ?? { source: l.source, total: 0, won: 0, lost: 0 };
    row.total += 1;
    if (WON_STAGES.includes(l.stage)) row.won += 1;
    if (l.stage === 'lost') row.lost += 1;
    sourceMap.set(l.source, row);
  }
  const reasons = new Map<string, number>();
  for (const l of leads.filter((x) => x.stage === 'lost')) {
    const r = l.lost_reason?.trim() || 'Sense motiu indicat';
    reasons.set(r, (reasons.get(r) ?? 0) + 1);
  }
  const activeSubs = subs.filter((x) => x.status === 'active');
  const accepted = proposals.filter((p) => p.status === 'accepted');
  const proposalsByStatus = { draft: 0, sent: 0, viewed: 0, accepted: 0, rejected: 0, expired: 0 } as Record<ProposalStatus, number>;
  for (const p of proposals) proposalsByStatus[p.status] += 1;
  return {
    totalLeads: leads.length,
    stageCounts,
    reached,
    sources: [...sourceMap.values()].sort((a, b) => b.total - a.total),
    won: leads.filter((l) => WON_STAGES.includes(l.stage)).length,
    lost: stageCounts.lost,
    lostReasons: [...reasons.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
    avgSubscriptionCents: activeSubs.length ? Math.round(activeSubs.reduce((s, x) => s + x.monthly_net_cents, 0) / activeSubs.length) : null,
    activeSubscriptions: activeSubs.length,
    avgAcceptedProposalCents: accepted.length ? Math.round(accepted.reduce((s, x) => s + x.monthly_net_cents, 0) / accepted.length) : null,
    acceptedProposals: accepted.length,
    proposalsByStatus,
  };
}
