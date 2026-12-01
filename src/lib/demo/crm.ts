import 'server-only';
import { defaultCatalog } from '@/lib/catalog/default-catalog';
import { computeQuote, type QuoteInput } from '@/lib/pricing/engine';
import type {
  Client,
  ClientDocument,
  Communication,
  ConfiguratorSession,
  Contract,
  Lead,
  Milestone,
  Project,
  ProjectNote,
  Proposal,
  ProposalEvent,
  StaffMember,
  Subscription,
  Task,
  Ticket,
} from '@/lib/crm/types';

/**
 * FICTITIOUS demo dataset for the admin CRM. Used ONLY when `isDemoMode` is true (no Supabase).
 * Every company and person here is invented and obviously labelled as demo data. Amounts are computed
 * with the pricing engine from the default catalog, never typed by hand.
 */

export interface DemoCrm {
  staff: StaffMember[];
  clients: Client[];
  leads: Lead[];
  sessions: ConfiguratorSession[];
  proposals: Proposal[];
  proposalEvents: ProposalEvent[];
  contracts: Contract[];
  subscriptions: Subscription[];
  projects: Project[];
  projectNotes: ProjectNote[];
  milestones: Milestone[];
  tasks: Task[];
  communications: Communication[];
  tickets: Ticket[];
  documents: ClientDocument[];
}

const DAY = 86_400_000;

function build(now: Date): DemoCrm {
  const at = (days: number, hour = 10) => {
    const d = new Date(now.getTime() + days * DAY);
    d.setUTCHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const day = (days: number) => at(days).slice(0, 10);
  const quote = (input: QuoteInput) => computeQuote(input, defaultCatalog, now);

  const qWeb: QuoteInput = { items: [{ productId: 'web-essential' }] };
  const qPremiumCrm: QuoteInput = { items: [{ productId: 'web-premium' }, { productId: 'crm', units: { users: 4 } }] };
  const qSignatureAi: QuoteInput = { items: [{ productId: 'web-signature' }, { productId: 'ai-web-agent' }] };
  const qAutomation: QuoteInput = { items: [{ productId: 'web-premium' }, { productId: 'automation', units: { workflows: 3 } }] };
  const qCrm: QuoteInput = { items: [{ productId: 'crm' }, { productId: 'automation' }] };

  const staff: StaffMember[] = [
    { id: 'demo-staff-1', full_name: 'Usuari demo (admin)', role: 'admin' },
    { id: 'demo-staff-2', full_name: 'Comercial demo', role: 'staff' },
  ];

  const clients: Client[] = [
    { id: 'demo-client-1', name: 'Empresa Demo 1', legal_name: 'Empresa Demo 1 SL', tax_id: 'B00000001', email: 'hola@empresa-demo-1.example', phone: '+34 600 000 001', website: 'https://empresa-demo-1.example', notes: 'Client fictici de demostració.', created_at: at(-200) },
    { id: 'demo-client-2', name: 'Fusteria Exemple SL', legal_name: 'Fusteria Exemple SL', tax_id: 'B00000002', email: 'info@fusteria-exemple.example', phone: '+34 600 000 002', website: null, notes: null, created_at: at(-60) },
    { id: 'demo-client-3', name: 'Clínica Fictícia Demo', legal_name: 'Clínica Fictícia Demo SLP', tax_id: 'B00000003', email: 'recepcio@clinica-ficticia.example', phone: null, website: 'https://clinica-ficticia.example', notes: null, created_at: at(-6) },
  ];

  const lead = (l: Partial<Lead> & Pick<Lead, 'id' | 'stage' | 'contact_name' | 'email'>): Lead => ({
    company: null,
    phone: null,
    website: null,
    sector: null,
    locale: 'ca',
    source: 'web',
    needs: {},
    budget_monthly_cents: null,
    quote: null,
    monthly_estimate_cents: null,
    score: null,
    qualification: null,
    interest: 'unknown',
    needs_human: false,
    assigned_to: null,
    client_id: null,
    lost_reason: null,
    next_action_at: null,
    created_at: at(-1),
    updated_at: at(-1),
    ...l,
  });

  const leads: Lead[] = [
    lead({ id: 'demo-lead-1', stage: 'new_contact', company: 'Botiga Exemple SL', contact_name: 'Persona Demo A', email: 'a@botiga-exemple.example', phone: '+34 600 000 101', sector: 'Comerç', source: 'web', needs: { missatge: 'Volem vendre en línia i no sabem per on començar.', serveis: ['web', 'ecommerce'] }, needs_human: true, interest: 'warm', created_at: at(-0.2), updated_at: at(-0.2) }),
    lead({ id: 'demo-lead-2', stage: 'new_contact', company: 'Restaurant Demo', contact_name: 'Persona Demo B', email: 'b@restaurant-demo.example', sector: 'Restauració', source: 'configurator', locale: 'es', quote: qWeb, monthly_estimate_cents: quote(qWeb).netCents, needs: { objectiu: 'Reserves en línia', idiomes: 2 }, created_at: at(-1), updated_at: at(-1) }),
    lead({ id: 'demo-lead-3', stage: 'qualified', company: 'Gestoria Exemple', contact_name: 'Persona Demo C', email: 'c@gestoria-exemple.example', sector: 'Serveis professionals', source: 'referral', quote: qCrm, monthly_estimate_cents: quote(qCrm).netCents, score: 72, interest: 'warm', qualification: { resum: 'Necessita centralitzar clients i automatitzar recordatoris. Pressupost coherent amb el CRM.', encaix: 'alt', riscos: ['Equip petit, poca disponibilitat per a la formació'] }, assigned_to: 'demo-staff-2', next_action_at: at(1), created_at: at(-5), updated_at: at(-2) }),
    lead({ id: 'demo-lead-4', stage: 'proposal_sent', company: 'Taller Fictici SL', contact_name: 'Persona Demo D', email: 'd@taller-fictici.example', sector: 'Automoció', source: 'configurator', quote: qAutomation, monthly_estimate_cents: quote(qAutomation).netCents, score: 64, interest: 'warm', assigned_to: 'demo-staff-1', created_at: at(-12), updated_at: at(-3) }),
    lead({ id: 'demo-lead-5', stage: 'negotiation', company: 'Acadèmia Demo', contact_name: 'Persona Demo E', email: 'e@academia-demo.example', sector: 'Formació', source: 'web', quote: qSignatureAi, monthly_estimate_cents: quote(qSignatureAi).netCents, score: 81, interest: 'hot', needs_human: true, qualification: { resum: 'Demana condicions de permanència més curtes. Cal resposta personal.' }, assigned_to: 'demo-staff-1', created_at: at(-20), updated_at: at(-1) }),
    lead({ id: 'demo-lead-6', stage: 'accepted', company: 'Clínica Fictícia Demo', contact_name: 'Persona Demo F', email: 'f@clinica-ficticia.example', sector: 'Salut', source: 'referral', quote: qPremiumCrm, monthly_estimate_cents: quote(qPremiumCrm).netCents, score: 88, interest: 'hot', client_id: 'demo-client-3', assigned_to: 'demo-staff-2', created_at: at(-25), updated_at: at(-6) }),
    lead({ id: 'demo-lead-7', stage: 'in_development', company: 'Fusteria Exemple SL', contact_name: 'Persona Demo G', email: 'g@fusteria-exemple.example', sector: 'Indústria', source: 'phone', quote: qAutomation, monthly_estimate_cents: quote(qAutomation).netCents, score: 70, interest: 'hot', client_id: 'demo-client-2', created_at: at(-70), updated_at: at(-40) }),
    lead({ id: 'demo-lead-8', stage: 'active', company: 'Empresa Demo 1', contact_name: 'Persona Demo H', email: 'h@empresa-demo-1.example', sector: 'Serveis', source: 'web', quote: qPremiumCrm, monthly_estimate_cents: quote(qPremiumCrm).netCents, score: 90, interest: 'hot', client_id: 'demo-client-1', created_at: at(-220), updated_at: at(-200) }),
    lead({ id: 'demo-lead-9', stage: 'lost', company: 'Hotel Exemple', contact_name: 'Persona Demo I', email: 'i@hotel-exemple.example', sector: 'Turisme', source: 'web', quote: qSignatureAi, monthly_estimate_cents: quote(qSignatureAi).netCents, score: 40, interest: 'cold', lost_reason: 'Pressupost per sota del mínim', created_at: at(-40), updated_at: at(-15) }),
  ];

  const sessions: ConfiguratorSession[] = [
    { id: 'demo-session-1', lead_id: 'demo-lead-2', locale: 'es', answers: { tipus_negoci: 'Restaurant', pagines: 4, idiomes: ['ca', 'es'], reserves: true, termini: '1-3 mesos' }, website_analysis: null, recommendation: { productes: ['web-essential'] }, quote: qWeb, created_at: at(-1) },
    { id: 'demo-session-2', lead_id: 'demo-lead-4', locale: 'ca', answers: { tipus_negoci: 'Taller', automatitzacions: ['cites', 'recordatoris', 'factures'] }, website_analysis: { rendiment: 'baix', mobil: 'parcial' }, recommendation: null, quote: qAutomation, created_at: at(-12) },
  ];

  const proposal = (p: Partial<Proposal> & Pick<Proposal, 'id' | 'number' | 'status' | 'title'>, input: QuoteInput): Proposal => {
    const q = quote(input);
    return {
      public_token: `demo-token-${p.id}`,
      lead_id: null,
      client_id: null,
      locale: 'ca',
      summary: null,
      quote: q,
      catalog_version: q.catalogVersion,
      monthly_net_cents: q.netCents,
      min_term_months: q.minTermMonths,
      valid_until: day(30),
      sent_at: null,
      first_viewed_at: null,
      accepted_at: null,
      accepted_name: null,
      accepted_tax_id: null,
      rejected_at: null,
      created_at: at(-3),
      ...p,
    };
  };

  const proposals: Proposal[] = [
    proposal({ id: 'demo-prop-1', number: 'DEMO-0001', status: 'sent', title: 'Web Premium i automatitzacions', lead_id: 'demo-lead-4', sent_at: at(-3), created_at: at(-3), summary: 'Proposta fictícia de demostració.' }, qAutomation),
    proposal({ id: 'demo-prop-2', number: 'DEMO-0002', status: 'viewed', title: 'Web Signature amb agent IA', lead_id: 'demo-lead-5', sent_at: at(-8), first_viewed_at: at(-7), created_at: at(-8) }, qSignatureAi),
    proposal({ id: 'demo-prop-3', number: 'DEMO-0003', status: 'accepted', title: 'Web Premium i CRM', lead_id: 'demo-lead-6', client_id: 'demo-client-3', sent_at: at(-10), first_viewed_at: at(-9), accepted_at: at(-6), accepted_name: 'Persona Demo F', accepted_tax_id: 'B00000003', created_at: at(-10) }, qPremiumCrm),
    proposal({ id: 'demo-prop-4', number: 'DEMO-0004', status: 'draft', title: 'CRM i automatització', lead_id: 'demo-lead-3', created_at: at(-1) }, qCrm),
    proposal({ id: 'demo-prop-5', number: 'DEMO-0005', status: 'rejected', title: 'Web Signature amb agent IA', lead_id: 'demo-lead-9', sent_at: at(-30), first_viewed_at: at(-29), rejected_at: at(-15), created_at: at(-30) }, qSignatureAi),
  ];

  let eventId = 1;
  const ev = (proposal_id: string, type: ProposalEvent['type'], created_at: string, meta: Record<string, unknown> = {}): ProposalEvent => ({ id: eventId++, proposal_id, type, meta, created_at });
  const proposalEvents: ProposalEvent[] = [
    ev('demo-prop-1', 'created', at(-3, 9)),
    ev('demo-prop-1', 'sent', at(-3, 10), { channel: 'email' }),
    ev('demo-prop-2', 'created', at(-8, 9)),
    ev('demo-prop-2', 'sent', at(-8, 10), { channel: 'email' }),
    ev('demo-prop-2', 'viewed', at(-7, 18)),
    ev('demo-prop-2', 'question', at(-1, 11), { text: 'Es pot reduir la permanència?' }),
    ev('demo-prop-3', 'created', at(-10, 9)),
    ev('demo-prop-3', 'sent', at(-10, 10), { channel: 'whatsapp' }),
    ev('demo-prop-3', 'viewed', at(-9, 12)),
    ev('demo-prop-3', 'downloaded', at(-9, 12)),
    ev('demo-prop-3', 'accepted', at(-6, 16)),
    ev('demo-prop-4', 'created', at(-1, 15)),
    ev('demo-prop-5', 'created', at(-30, 9)),
    ev('demo-prop-5', 'sent', at(-30, 10), { channel: 'email' }),
    ev('demo-prop-5', 'rejected', at(-15, 10)),
  ];

  const qa = quote(qPremiumCrm);
  const qb = quote(qAutomation);
  const contracts: Contract[] = [
    { id: 'demo-contract-1', client_id: 'demo-client-1', proposal_id: null, status: 'active', title: 'Web Premium i CRM', start_date: day(-200), min_term_months: qa.minTermMonths, monthly_net_cents: qa.netCents, document_path: null, signed_at: at(-201), created_at: at(-202) },
    { id: 'demo-contract-2', client_id: 'demo-client-2', proposal_id: null, status: 'signed', title: 'Web Premium i automatitzacions', start_date: day(-40), min_term_months: qb.minTermMonths, monthly_net_cents: qb.netCents, document_path: null, signed_at: at(-41), created_at: at(-42) },
    { id: 'demo-contract-3', client_id: 'demo-client-3', proposal_id: 'demo-prop-3', status: 'pending_signature', title: 'Web Premium i CRM', start_date: null, min_term_months: qa.minTermMonths, monthly_net_cents: qa.netCents, document_path: null, signed_at: null, created_at: at(-5) },
  ];

  const subscriptions: Subscription[] = [
    { id: 'demo-sub-1', client_id: 'demo-client-1', contract_id: 'demo-contract-1', status: 'active', items: qa.lines.map((l) => ({ productId: l.productId })), monthly_net_cents: qa.netCents, current_period_end: at(12), cancel_at: null, livemode: false, created_at: at(-200) },
    { id: 'demo-sub-2', client_id: 'demo-client-2', contract_id: 'demo-contract-2', status: 'active', items: qb.lines.map((l) => ({ productId: l.productId })), monthly_net_cents: qb.netCents, current_period_end: at(20), cancel_at: null, livemode: false, created_at: at(-40) },
  ];

  const projects: Project[] = [
    { id: 'demo-project-1', client_id: 'demo-client-2', contract_id: 'demo-contract-2', name: 'Web Fusteria Exemple', service: 'Web Premium', status: 'development', progress: 55, start_date: day(-38), due_date: day(14), client_visible_notes: 'Estem maquetant les pàgines de serveis. La setmana vinent rebràs l’enllaç de revisió.', created_at: at(-38), updated_at: at(-2) },
    { id: 'demo-project-2', client_id: 'demo-client-1', contract_id: 'demo-contract-1', name: 'CRM Empresa Demo 1', service: 'CRM', status: 'live', progress: 100, start_date: day(-195), due_date: day(-150), client_visible_notes: 'Projecte publicat.', created_at: at(-195), updated_at: at(-150) },
    { id: 'demo-project-3', client_id: 'demo-client-3', contract_id: 'demo-contract-3', name: 'Web i CRM Clínica Fictícia', service: 'Web Premium + CRM', status: 'planning', progress: 5, start_date: null, due_date: day(45), client_visible_notes: null, created_at: at(-5), updated_at: at(-5) },
  ];

  const milestones: Milestone[] = [
    { id: 'demo-ms-1', project_id: 'demo-project-1', title: 'Briefing i continguts', due_date: day(-30), done_at: at(-31), sort: 1 },
    { id: 'demo-ms-2', project_id: 'demo-project-1', title: 'Disseny aprovat', due_date: day(-15), done_at: at(-14), sort: 2 },
    { id: 'demo-ms-3', project_id: 'demo-project-1', title: 'Maquetació', due_date: day(5), done_at: null, sort: 3 },
    { id: 'demo-ms-4', project_id: 'demo-project-1', title: 'Publicació', due_date: day(14), done_at: null, sort: 4 },
    { id: 'demo-ms-5', project_id: 'demo-project-3', title: 'Reunió d’inici', due_date: day(3), done_at: null, sort: 1 },
  ];

  const projectNotes: ProjectNote[] = [
    { id: 'demo-note-1', project_id: 'demo-project-1', author_id: 'demo-staff-1', body: 'Nota interna de demostració: falten les fotos del taller.', created_at: at(-4) },
  ];

  const tasks: Task[] = [
    { id: 'demo-task-1', title: 'Trucar a Persona Demo A', description: 'Ha demanat parlar amb una persona.', status: 'todo', priority: 'high', due_at: at(0, 16), assigned_to: 'demo-staff-2', lead_id: 'demo-lead-1', client_id: null, project_id: null, created_at: at(-0.2) },
    { id: 'demo-task-2', title: 'Respondre la pregunta sobre permanència', description: null, status: 'in_progress', priority: 'urgent', due_at: at(-1, 12), assigned_to: 'demo-staff-1', lead_id: 'demo-lead-5', client_id: null, project_id: null, created_at: at(-1) },
    { id: 'demo-task-3', title: 'Demanar fotos per a la web', description: null, status: 'todo', priority: 'normal', due_at: at(2), assigned_to: 'demo-staff-1', lead_id: null, client_id: 'demo-client-2', project_id: 'demo-project-1', created_at: at(-3) },
    { id: 'demo-task-4', title: 'Preparar contracte per signar', description: null, status: 'done', priority: 'normal', due_at: at(-5), assigned_to: 'demo-staff-2', lead_id: null, client_id: 'demo-client-3', project_id: null, created_at: at(-6) },
    { id: 'demo-task-5', title: 'Revisar proposta esborrany', description: null, status: 'todo', priority: 'low', due_at: null, assigned_to: null, lead_id: 'demo-lead-3', client_id: null, project_id: null, created_at: at(-1) },
  ];

  let commId = 1;
  const comm = (c: Partial<Communication> & Pick<Communication, 'channel' | 'direction' | 'created_at'>): Communication => ({
    id: `demo-comm-${commId++}`,
    lead_id: null,
    client_id: null,
    subject: null,
    body: null,
    status: 'logged',
    automation_key: null,
    created_by: null,
    ...c,
  });
  const communications: Communication[] = [
    comm({ lead_id: 'demo-lead-1', channel: 'web', direction: 'inbound', subject: 'Formulari de contacte', body: 'Volem vendre en línia i no sabem per on començar.', created_at: at(-0.2) }),
    comm({ lead_id: 'demo-lead-5', channel: 'email', direction: 'inbound', subject: 'Dubte sobre la proposta', body: 'Es pot reduir la permanència?', status: 'delivered', created_at: at(-1, 11) }),
    comm({ lead_id: 'demo-lead-5', channel: 'note', direction: 'internal', body: 'Nota de demostració: valorar una regla de descompte activa.', created_by: 'demo-staff-1', created_at: at(-1, 12) }),
    comm({ lead_id: 'demo-lead-4', channel: 'email', direction: 'outbound', subject: 'La teva proposta DEMO-0001', status: 'sent', automation_key: 'proposal_email', created_at: at(-3, 10) }),
    comm({ lead_id: 'demo-lead-3', channel: 'whatsapp', direction: 'outbound', body: 'Missatge de seguiment', status: 'blocked', automation_key: 'proposal_followup', created_at: at(-2, 9) }),
    comm({ client_id: 'demo-client-2', channel: 'meeting', direction: 'outbound', subject: 'Revisió del disseny', body: 'Disseny aprovat amb dos canvis menors.', created_by: 'demo-staff-1', created_at: at(-14, 11) }),
    comm({ client_id: 'demo-client-1', channel: 'phone', direction: 'inbound', subject: 'Consulta sobre usuaris del CRM', created_by: 'demo-staff-2', created_at: at(-9, 13) }),
  ];

  const tickets: Ticket[] = [
    { id: 'demo-ticket-1', client_id: 'demo-client-1', project_id: 'demo-project-2', type: 'change_request', title: 'Afegir un camp al formulari', status: 'open', priority: 'normal', created_at: at(-2) },
    { id: 'demo-ticket-2', client_id: 'demo-client-2', project_id: 'demo-project-1', type: 'question', title: 'Quin format han de tenir les fotos?', status: 'resolved', priority: 'low', created_at: at(-6) },
  ];

  const documents: ClientDocument[] = [
    { id: 'demo-doc-1', client_id: 'demo-client-1', kind: 'contract', name: 'Contracte de demostració.pdf', storage_path: 'demo-client-1/contracte.pdf', size_bytes: 182_000, created_at: at(-201) },
    { id: 'demo-doc-2', client_id: 'demo-client-2', kind: 'brief', name: 'Briefing de demostració.pdf', storage_path: 'demo-client-2/briefing.pdf', size_bytes: 94_000, created_at: at(-35) },
  ];

  return { staff, clients, leads, sessions, proposals, proposalEvents, contracts, subscriptions, projects, projectNotes, milestones, tasks, communications, tickets, documents };
}

/** Builds the demo dataset relative to the current date (so "today" always has something to show). */
export function getDemoCrm(): DemoCrm {
  return build(new Date());
}
