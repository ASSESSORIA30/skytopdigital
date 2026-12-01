export interface ProposalRef { id: string; number: string; token: string }
export type SendResult = { status: 'sent' | 'blocked' | 'dry_run'; reason?: string };
