import type { Channel } from './types';

/**
 * Contact policy for commercial messages (Spain/EU). Conservative by design and NOT legal advice:
 * the final wording must be reviewed by the legal advisor before going live.
 *
 * - LSSI art. 21: commercial email / electronic messages (WhatsApp, SMS) need prior consent, except
 *   for existing customers about similar own products, with an easy opt-out in every message.
 * - RGPD art. 6.1.f / art. 21: phone or 1:1 LinkedIn contact to a business may rely on legitimate
 *   interest, always done by a person, honouring objections and the Robinson list when applicable.
 * - An opt-out ("baixa", "baja", "unsubscribe"...) always wins over everything else.
 */
export type ContactDecision =
  | { allowed: true; basis: 'consent' | 'existing_customer' | 'legitimate_interest_human'; requiresHuman: boolean; mustIncludeOptOut: boolean }
  | { allowed: false; reason: 'opted_out' | 'no_consent_electronic' | 'robinson_listed' | 'no_human_review' };

export interface ContactPolicyInput {
  channel: Channel;
  /** Explicit, non-withdrawn consent for this channel (see `latestConsent` in registry.ts). */
  hasConsent: boolean;
  /** The contact asked not to be contacted, on any channel. */
  optedOut: boolean;
  /** Existing contractual relationship and the message is about similar own services (LSSI 21.2). */
  existingCustomerSimilarService?: boolean;
  /** Listed in the Robinson advertising exclusion list for this channel. */
  robinsonListed?: boolean;
  /** A person writes or reviews the message before it goes out. */
  humanReviewed: boolean;
}

const ELECTRONIC: Channel[] = ['email', 'whatsapp'];

export function contactPolicy(i: ContactPolicyInput): ContactDecision {
  if (i.optedOut) return { allowed: false, reason: 'opted_out' };
  if (i.robinsonListed && !i.hasConsent) return { allowed: false, reason: 'robinson_listed' };
  if (ELECTRONIC.includes(i.channel)) {
    if (i.hasConsent) return { allowed: true, basis: 'consent', requiresHuman: false, mustIncludeOptOut: true };
    if (i.existingCustomerSimilarService) return { allowed: true, basis: 'existing_customer', requiresHuman: false, mustIncludeOptOut: true };
    return { allowed: false, reason: 'no_consent_electronic' };
  }
  // phone, linkedin (1:1, manual), in person
  if (i.hasConsent) return { allowed: true, basis: 'consent', requiresHuman: false, mustIncludeOptOut: i.channel === 'linkedin' };
  if (!i.humanReviewed) return { allowed: false, reason: 'no_human_review' };
  return { allowed: true, basis: 'legitimate_interest_human', requiresHuman: true, mustIncludeOptOut: i.channel === 'linkedin' };
}

const OPT_OUT_PATTERNS: RegExp[] = [
  /\bbaix(a|es)\b/i, // ca: «baixa», «doneu-me de baixa»
  /\bbaja\b/i, // es
  /\bunsubscribe\b/i,
  /\bstop\b/i,
  /no (m['’]|em )?(escrigueu|envieu|truqueu|contacteu)/i,
  /no (me )?(escribáis|escribais|escriban|enviéis|envieis|llaméis|llameis|contactéis|contacteis)/i,
  /no (me )?(volváis|volvais|vuelvan) a (escribir|llamar|contactar)/i,
  /no (em )?torneu a (escriure|trucar|contactar)/i,
  /(esborreu|elimineu) les meves dades/i,
  /(borrad|eliminad|borren|eliminen) mis datos/i,
];

/** True when a reply asks to stop commercial contact. Record it as `consents.granted = false`. */
export function detectOptOut(text: string): boolean {
  return OPT_OUT_PATTERNS.some((r) => r.test(text));
}

/** Footer to add to every commercial electronic message. */
export const OPT_OUT_FOOTER = {
  ca: 'Si no vols rebre més missatges nostres, respon «baixa» i no et tornarem a escriure.',
  es: 'Si no quieres recibir más mensajes nuestros, responde «baja» y no volveremos a escribirte.',
} as const;
