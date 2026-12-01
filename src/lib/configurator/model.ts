import { z } from 'zod';

/** Configurator answers. Shared by the client UI, the API and the AI advisor context. */
export const goals = ['leads', 'sell_online', 'brand', 'organise', 'save_time', 'support_24h'] as const;
export const processes = ['contacts', 'quotes', 'invoicing', 'bookings', 'support', 'reports', 'documents', 'internal_comms'] as const;
export const sectors = ['professional_services', 'retail', 'hospitality', 'construction', 'health', 'industry', 'education', 'energy', 'other'] as const;
export const teamSizes = ['1', '2-5', '6-20', '21-50', '50+'] as const;
export const budgets = ['lt50', '50-100', '100-200', '200-400', 'gt400', 'unknown'] as const;
export const timelines = ['asap', '1-3m', '3-6m', 'exploring'] as const;

export const answersSchema = z.object({
  sector: z.enum(sectors).optional(),
  teamSize: z.enum(teamSizes).optional(),
  hasWebsite: z.boolean().optional(),
  website: z.string().max(300).optional(),
  goals: z.array(z.enum(goals)).max(goals.length).default([]),
  processes: z.array(z.enum(processes)).max(processes.length).default([]),
  otherProcesses: z.string().max(1000).optional(),
  budget: z.enum(budgets).optional(),
  timeline: z.enum(timelines).optional(),
  notes: z.string().max(2000).optional(),
});
export type Answers = z.infer<typeof answersSchema>;

/** Upper bound (cents/month) for each budget band; used to warn when the selection exceeds it. */
export const budgetCeilingCents: Record<(typeof budgets)[number], number | null> = {
  lt50: 5000,
  '50-100': 10000,
  '100-200': 20000,
  '200-400': 40000,
  gt400: null,
  unknown: null,
};
