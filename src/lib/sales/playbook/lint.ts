import type { Channel, PlaybookLocale, Stage } from './types';

/**
 * Message linter: flags generic, spammy or unverifiable copy before a person sends it.
 * Rules come from the cold-email, copy-editing and copywriting skills, adapted to ca/es.
 */
export type LintSeverity = 'block' | 'warn';
export interface LintIssue {
  code:
    | 'empty'
    | 'placeholder_left'
    | 'too_long'
    | 'generic_opener'
    | 'ai_tell'
    | 'spam_words'
    | 'fake_reply_subject'
    | 'shouting'
    | 'unverified_claim'
    | 'price_in_text'
    | 'multiple_asks'
    | 'missing_opt_out'
    | 'wrong_language'
    | 'no_personal_hook';
  severity: LintSeverity;
  detail: string;
}

export interface LintOptions {
  locale: PlaybookLocale;
  channel: Channel;
  stage: Stage;
  subject?: string;
  /** Facts from `Signal.fact`. First contact must reference at least one. */
  signalFacts?: string[];
  /** Electronic commercial messages must carry an opt-out (LSSI). */
  requireOptOut?: boolean;
  /** Proposal/close messages may quote the server-computed amount. */
  allowPrice?: boolean;
}

export interface LintResult {
  ok: boolean;
  /** 100 = clean; each warn −10, each block −30. */
  score: number;
  words: number;
  issues: LintIssue[];
}

const MAX_WORDS: Record<Channel, number> = { email: 120, linkedin: 80, whatsapp: 60, phone: 160, in_person: 200 };

const GENERIC_OPENERS = [
  /espero que (et|us|le|les|te|os) trobi(s|u)? bé/i,
  /espero que (est[eé]s|est[eé]is|se encuentre) bien/i,
  /em (presento|permeto presentar-me)/i,
  /me (presento|permito presentarme)/i,
  /som una (empresa|agència) (líder|capdavantera)/i,
  /somos una (empresa|agencia) l[ií]der/i,
  /^(estimat|estimada|estimado|estimada)s? (senyor|señor|cliente|client)/im,
  /(he|hem) vist (el vostre|la vostra) (perfil|empresa) i/i,
  /(he|hemos) visto (vuestro|su|tu) (perfil|empresa) y/i,
  /unlock the power/i,
  /desbloque(ja|a) (el|tot el) (poder|potencial)/i,
];

const AI_TELLS = [
  /\bno (és|es) (nom[eé]s|solo|sólo) [^.,;]{1,40}, (és|es)\b/i, // «no és només X, és Y»
  /\bno (és|es) [^.,;]{1,30}[,;] (és|es) [^.,;]{1,30}/i, // «no és X, és Y»
  /\bsense [^.,;]{1,25}, sense [^.,;]{1,25}, sense\b/i,
  /\bsin [^.,;]{1,25}, sin [^.,;]{1,25}, sin\b/i,
  /\b(en el món|en el mundo) (actual|digital) (d'avui|de hoy)?/i,
  /\b(revolucion(ar|a)|transform(ar|a) (radicalment|radicalmente)|sinergi(a|es))\b/i,
  /—.*—.*—/, // em-dash chains
];

const SPAM_WORDS = [
  /\bgratis\b/i,
  /\bgratu[iï]t\b/i,
  /\b100 ?%/,
  /\b(garantit|garantizado)\b/i,
  /\boferta (única|exclusiva|limitada)/i,
  /(última|darrera) oportunitat|última oportunidad/i,
  /\burgent(e)?\b/i,
  /\bactua ara\b|actúa ahora/i,
  /clica aquí|haz clic aquí|click here/i,
  /€€|\$\$|!!/,
];

const CLAIM_PATTERNS = [
  /\b\d{1,3}(?:[.,]\d+)? ?%/, // percentages
  /\bx ?\d+\b|\b\d+ ?x\b/i, // «x3», «3x»
  /\b(més de|más de|\+) ?\d+ (clients|clientes|empreses|empresas|projectes|proyectos)\b/i,
  /\b(els millors|los mejores|número u|número uno|líders|líderes)\b/i,
];

const PRICE = /\d[\d.,]*\s?(€|eur(os)?\b)|€\s?\d/i;

const LANG_HINTS: Record<PlaybookLocale, RegExp> = {
  ca: /\b(amb|però|perquè|també|això|aquest|vostre|nosaltres|seu|feu|teniu)\b/i,
  es: /\b(con|pero|porque|también|esto|este|vuestro|nosotros|tenéis|hacéis|usted)\b/i,
};

const OPT_OUT = /«?\b(baixa|baja|unsubscribe)\b»?/i;

export function lintMessage(text: string, opts: LintOptions): LintResult {
  const issues: LintIssue[] = [];
  const body = text.trim();
  const words = body ? body.split(/\s+/).length : 0;
  const add = (code: LintIssue['code'], severity: LintSeverity, detail: string) => issues.push({ code, severity, detail });

  if (!body) add('empty', 'block', 'El missatge és buit.');
  if (/\{\{[^}]*\}\}|\[(nom|nombre|empresa|company|name|signatura|firma)[^\]]*\]|<(nom|nombre|empresa)>/i.test(body + (opts.subject ?? '')))
    add('placeholder_left', 'block', 'Queda un camp sense substituir.');
  if (words > MAX_WORDS[opts.channel]) add('too_long', 'warn', `${words} paraules (màxim recomanat ${MAX_WORDS[opts.channel]} per ${opts.channel}).`);
  for (const r of GENERIC_OPENERS) if (r.test(body)) add('generic_opener', 'block', `Fórmula genèrica: «${body.match(r)?.[0]}».`);
  for (const r of AI_TELLS) if (r.test(body)) add('ai_tell', 'warn', `Construcció típica de text generat: «${body.match(r)?.[0]}».`);
  const spam = SPAM_WORDS.filter((r) => r.test(body) || (opts.subject ? r.test(opts.subject) : false));
  if (spam.length) add('spam_words', spam.length > 1 ? 'block' : 'warn', `Paraules d’spam: ${spam.map((r) => (body + ' ' + (opts.subject ?? '')).match(r)?.[0]).join(', ')}.`);
  if (opts.subject && /^\s*(re|fw|fwd|rv)\s*:/i.test(opts.subject)) add('fake_reply_subject', 'block', 'Assumpte «Re:/Fwd:» fals.');
  if (/[A-ZÀ-Ý]{6,}/.test(body.replace(/\b(LSSI|RGPD|GDPR|CRM|ERP|SEO|NIF|IVA|WCAG|HTTPS|URL)\b/g, '')) || /!{2,}/.test(body) || (body.match(/!/g)?.length ?? 0) > 1)
    add('shouting', 'warn', 'Majúscules o exclamacions excessives.');
  for (const r of CLAIM_PATTERNS) if (r.test(body)) add('unverified_claim', 'block', `Afirmació no verificable sense font: «${body.match(r)?.[0]}».`);
  if (!opts.allowPrice && PRICE.test(body)) add('price_in_text', 'block', 'Import al text: els preus només surten del pressupost calculat al servidor.');
  const asks = (body.match(/\?/g) ?? []).length;
  if (opts.stage === 'first_contact' && asks > 1) add('multiple_asks', 'warn', `${asks} preguntes: en el primer contacte, una sola petició.`);
  if (opts.requireOptOut && !OPT_OUT.test(body)) add('missing_opt_out', 'block', 'Falta la manera de donar-se de baixa.');
  const other: PlaybookLocale = opts.locale === 'ca' ? 'es' : 'ca';
  if (words >= 12 && LANG_HINTS[other].test(body) && !LANG_HINTS[opts.locale].test(body))
    add('wrong_language', 'block', `Sembla escrit en ${other}, però el client és ${opts.locale}.`);
  if (opts.stage === 'first_contact') {
    const facts = (opts.signalFacts ?? []).map((f) => f.toLowerCase());
    const hooked = facts.some((f) => {
      const keys = f.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 5);
      return keys.some((k) => body.toLowerCase().includes(k));
    });
    if (!hooked) add('no_personal_hook', 'block', 'El primer contacte no fa referència a cap senyal observat del client.');
  }

  const score = Math.max(0, 100 - issues.reduce((s, i) => s + (i.severity === 'block' ? 30 : 10), 0));
  return { ok: !issues.some((i) => i.severity === 'block'), score, words, issues };
}
