import type {
  Channel,
  CommStatus,
  ContractStatus,
  Direction,
  Interest,
  LeadStage,
  Priority,
  ProjectStatus,
  ProposalStatus,
  SubscriptionStatus,
  TaskStatus,
  TicketStatus,
  TicketType,
} from './types';

/** Catalan labels and badge tones for every enum shown in the admin. Labels always carry the meaning; tone is secondary. */
export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';

export const stageLabel: Record<LeadStage, string> = {
  new_contact: 'Contacte nou',
  qualified: 'Qualificat',
  proposal_sent: 'Proposta enviada',
  negotiation: 'Negociació',
  accepted: 'Acceptat',
  contracted: 'Contractat',
  in_development: 'En desenvolupament',
  active: 'Actiu',
  lost: 'Perdut',
};
export const stageTone: Record<LeadStage, Tone> = {
  new_contact: 'info',
  qualified: 'accent',
  proposal_sent: 'accent',
  negotiation: 'warning',
  accepted: 'success',
  contracted: 'success',
  in_development: 'success',
  active: 'success',
  lost: 'danger',
};

export const proposalStatusLabel: Record<ProposalStatus, string> = {
  draft: 'Esborrany',
  sent: 'Enviada',
  viewed: 'Vista pel client',
  accepted: 'Acceptada',
  rejected: 'Rebutjada',
  expired: 'Caducada',
};
export const proposalStatusTone: Record<ProposalStatus, Tone> = {
  draft: 'neutral',
  sent: 'info',
  viewed: 'accent',
  accepted: 'success',
  rejected: 'danger',
  expired: 'warning',
};

export const proposalEventLabel: Record<string, string> = {
  created: 'Creada',
  sent: 'Enviada',
  viewed: 'Vista',
  downloaded: 'PDF descarregat',
  accepted: 'Acceptada',
  rejected: 'Rebutjada',
  followup_sent: 'Seguiment enviat',
  question: 'Pregunta del client',
};

export const contractStatusLabel: Record<ContractStatus, string> = {
  draft: 'Esborrany',
  pending_signature: 'Pendent de signatura',
  signed: 'Signat',
  active: 'Actiu',
  ended: 'Finalitzat',
  cancelled: 'Cancel·lat',
};
export const contractStatusTone: Record<ContractStatus, Tone> = {
  draft: 'neutral',
  pending_signature: 'warning',
  signed: 'info',
  active: 'success',
  ended: 'neutral',
  cancelled: 'danger',
};

export const subscriptionStatusLabel: Record<SubscriptionStatus, string> = {
  incomplete: 'Incompleta',
  trialing: 'En prova',
  active: 'Activa',
  past_due: 'Pagament endarrerit',
  unpaid: 'Impagada',
  paused: 'En pausa',
  canceled: 'Cancel·lada',
};
export const subscriptionStatusTone: Record<SubscriptionStatus, Tone> = {
  incomplete: 'warning',
  trialing: 'info',
  active: 'success',
  past_due: 'danger',
  unpaid: 'danger',
  paused: 'neutral',
  canceled: 'neutral',
};

export const projectStatusLabel: Record<ProjectStatus, string> = {
  planning: 'Planificació',
  design: 'Disseny',
  development: 'Desenvolupament',
  review: 'Revisió',
  live: 'Publicat',
  paused: 'En pausa',
};
export const projectStatusTone: Record<ProjectStatus, Tone> = {
  planning: 'neutral',
  design: 'accent',
  development: 'info',
  review: 'warning',
  live: 'success',
  paused: 'neutral',
};

export const taskStatusLabel: Record<TaskStatus, string> = {
  todo: 'Pendent',
  in_progress: 'En curs',
  done: 'Feta',
  cancelled: 'Cancel·lada',
};
export const taskStatusTone: Record<TaskStatus, Tone> = {
  todo: 'neutral',
  in_progress: 'info',
  done: 'success',
  cancelled: 'neutral',
};

export const priorityLabel: Record<Priority, string> = {
  low: 'Baixa',
  normal: 'Normal',
  high: 'Alta',
  urgent: 'Urgent',
};
export const priorityTone: Record<Priority, Tone> = {
  low: 'neutral',
  normal: 'neutral',
  high: 'warning',
  urgent: 'danger',
};

export const channelLabel: Record<Channel, string> = {
  email: 'Correu',
  whatsapp: 'WhatsApp',
  web: 'Web',
  phone: 'Telèfon',
  meeting: 'Reunió',
  note: 'Nota interna',
};
export const directionLabel: Record<Direction, string> = {
  inbound: 'Entrant',
  outbound: 'Sortint',
  internal: 'Intern',
};
export const commStatusLabel: Record<CommStatus, string> = {
  logged: 'Registrada',
  queued: 'A la cua',
  sent: 'Enviada',
  delivered: 'Lliurada',
  failed: 'Error',
  blocked: 'Bloquejada',
};
export const commStatusTone: Record<CommStatus, Tone> = {
  logged: 'neutral',
  queued: 'info',
  sent: 'info',
  delivered: 'success',
  failed: 'danger',
  blocked: 'warning',
};

export const interestLabel: Record<Interest, string> = {
  cold: 'Fred',
  warm: 'Tebi',
  hot: 'Calent',
  unknown: 'Desconegut',
};
export const interestTone: Record<Interest, Tone> = {
  cold: 'neutral',
  warm: 'warning',
  hot: 'danger',
  unknown: 'neutral',
};

export const ticketTypeLabel: Record<TicketType, string> = {
  change_request: 'Petició de canvi',
  incident: 'Incidència',
  question: 'Consulta',
  addon_request: 'Ampliació',
};
export const ticketStatusLabel: Record<TicketStatus, string> = {
  open: 'Oberta',
  in_progress: 'En curs',
  waiting_client: 'Esperant el client',
  resolved: 'Resolta',
  closed: 'Tancada',
};

export const documentKindLabel: Record<string, string> = {
  contract: 'Contracte',
  invoice: 'Factura',
  proposal: 'Proposta',
  brief: 'Briefing',
  asset: 'Material',
  other: 'Altres',
};

export const sourceLabel = (s: string) =>
  ({ web: 'Web', configurator: 'Configurador', referral: 'Recomanació', whatsapp: 'WhatsApp', phone: 'Telèfon', email: 'Correu', event: 'Esdeveniment', manual: 'Alta manual' })[s] ?? s;
