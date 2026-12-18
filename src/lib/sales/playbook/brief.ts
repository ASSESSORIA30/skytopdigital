import { contactPolicy, OPT_OUT_FOOTER, type ContactDecision, type ContactPolicyInput } from './compliance';
import { lintMessage, type LintResult } from './lint';
import { objectionById, type Objection } from './objections';
import { sectorProfile, type SectorProfile } from './sectors';
import { STAGE_GUIDES, type StageGuide } from './stages';
import type { Channel, PlaybookLocale, Signal, Stage } from './types';

export interface BriefInput {
  /** Our brand (skytopdigital, sellbird, modulardom, assessoria-3-0): selects tone and context file. */
  brand: string;
  locale: PlaybookLocale;
  stage: Stage;
  channel: Channel;
  sector?: string | null;
  company: string;
  contactFirstName?: string | null;
  role?: string | null;
  signals: Signal[];
  compliance: Omit<ContactPolicyInput, 'channel'>;
}

export interface ContactBrief {
  brand: string;
  locale: PlaybookLocale;
  stage: StageGuide;
  sector: SectorProfile;
  policy: ContactDecision;
  /** Only signals with a source are usable. */
  usableSignals: Signal[];
  questions: string[];
  objections: Objection[];
  /** Opening skeleton for a person to finish. null when there is nothing honest to say yet. */
  draft: string | null;
  blockers: string[];
  /** Path of the brand context read by the marketing skills. */
  contextFile: string;
}

const T = {
  hi: { ca: (n?: string | null) => (n ? `Hola ${n},` : 'Hola,'), es: (n?: string | null) => (n ? `Hola ${n}:` : 'Hola:') },
  saw: { ca: 'He vist que', es: 'He visto que' },
  link: { ca: 'De vegades això va lligat a', es: 'A veces eso va ligado a' },
  ask: {
    ca: 'Us aniria bé una trucada de 15 minuts per veure si és un tema per a vosaltres ara?',
    es: '¿Os iría bien una llamada de 15 minutos para ver si es un tema para vosotros ahora?',
  },
  sign: { ca: '[signatura de la persona que envia]', es: '[firma de la persona que envía]' },
} as const;

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * Prepares a contact brief: guidance for the stage and sector, the compliance decision and, for a
 * first contact, an opening skeleton built only from observed signals. Never sends anything.
 */
export function buildContactBrief(input: BriefInput): ContactBrief {
  const { locale } = input;
  const stage = STAGE_GUIDES[input.stage];
  const sector = sectorProfile(input.sector);
  const policy = contactPolicy({ ...input.compliance, channel: input.channel });
  const usableSignals = input.signals.filter((s) => s.fact.trim() && s.source.trim());
  const blockers: string[] = [];

  if (!policy.allowed) blockers.push(`policy:${policy.reason}`);
  if (input.stage === 'first_contact' && usableSignals.length === 0) blockers.push('no_signals');

  let draft: string | null = null;
  const s = usableSignals[0];
  if (blockers.length === 0 && input.stage === 'first_contact' && s) {
    const pain = sector.painHypotheses[locale][0];
    const hypothesis = pain ? `${T.link[locale]} ${lowerFirst(pain)}.` : '';
    const lines = [
      T.hi[locale](input.contactFirstName),
      '',
      `${T.saw[locale]} ${lowerFirst(s.fact.replace(/\.$/, ''))}.`,
      ...(hypothesis ? [hypothesis] : []),
      '',
      T.ask[locale],
      '',
      T.sign[locale],
    ];
    if (policy.allowed && policy.mustIncludeOptOut) lines.push('', OPT_OUT_FOOTER[locale]);
    draft = lines.join('\n');
  }

  return {
    brand: input.brand,
    locale,
    stage,
    sector,
    policy,
    usableSignals,
    questions: sector.diagnosisQuestions[locale],
    objections: sector.likelyObjections.map(objectionById).filter((o): o is Objection => Boolean(o)),
    draft,
    blockers,
    contextFile: `.agents/brands/${input.brand}/product-marketing.md`,
  };
}

/** Lints a draft with the options implied by the brief (opt-out, signals, stage). */
export function reviewDraft(brief: ContactBrief, text: string, channel: Channel, subject?: string): LintResult {
  return lintMessage(text, {
    locale: brief.locale,
    channel,
    stage: brief.stage.stage,
    subject,
    signalFacts: brief.usableSignals.map((s) => s.fact),
    requireOptOut: brief.policy.allowed && brief.policy.mustIncludeOptOut,
    allowPrice: brief.stage.stage === 'proposal' || brief.stage.stage === 'close',
  });
}
