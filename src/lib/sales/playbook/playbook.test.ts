import { describe, expect, it } from 'vitest';
import {
  buildContactBrief,
  contactPolicy,
  detectObjections,
  detectOptOut,
  lintMessage,
  OBJECTIONS,
  reviewDraft,
  SECTORS,
  sectorProfile,
  STAGE_GUIDES,
  STAGES,
  type BriefInput,
} from './index';

// All companies, people and URLs below are fictitious (.test domains).
const fusteria: BriefInput = {
  brand: 'skytopdigital',
  locale: 'ca',
  stage: 'first_contact',
  channel: 'email',
  sector: 'construction_industrialized',
  company: 'Cases Exemple SL',
  contactFirstName: 'Marta',
  role: 'Gerent',
  signals: [{ kind: 'website', fact: 'El formulari de pressupost de la vostra web no demana la ubicació de la parcel·la', source: 'https://cases-exemple.test/pressupost' }],
  compliance: { hasConsent: true, optedOut: false, humanReviewed: true },
};

const sign = (draft: string, locale: 'ca' | 'es') => draft.replace(locale === 'ca' ? '[signatura de la persona que envia]' : '[firma de la persona que envía]', 'Jordi · SkyTopDigital');

describe('catàleg del playbook', () => {
  it('cobreix totes les etapes i sectors en català i castellà', () => {
    for (const s of STAGES) {
      const g = STAGE_GUIDES[s];
      expect(g.do.ca.length).toBe(g.do.es.length);
      expect(g.avoid.ca.length).toBe(g.avoid.es.length);
      expect(g.skills.length).toBeGreaterThan(0);
    }
    for (const sec of Object.values(SECTORS)) {
      expect(sec.painHypotheses.ca.length).toBe(sec.painHypotheses.es.length);
      expect(sec.diagnosisQuestions.ca.length).toBe(sec.diagnosisQuestions.es.length);
      for (const id of sec.likelyObjections) expect(OBJECTIONS.some((o) => o.id === id)).toBe(true);
    }
  });
  it('fa servir el perfil genèric per a sectors desconeguts', () => {
    expect(sectorProfile('astronautica').id).toBe('generic');
    expect(sectorProfile(null).id).toBe('generic');
  });
  it('les respostes a objeccions no contenen xifres ni preus inventats', () => {
    for (const o of OBJECTIONS)
      for (const l of ['ca', 'es'] as const) {
        const r = lintMessage(o.answer[l], { locale: l, channel: 'email', stage: 'objection' });
        expect(r.issues.filter((i) => i.code === 'unverified_claim' || i.code === 'price_in_text')).toEqual([]);
      }
  });
});

describe('contactPolicy (privadesa i baixes)', () => {
  it('la baixa mana sobre qualsevol altra cosa', () => {
    expect(contactPolicy({ channel: 'email', hasConsent: true, optedOut: true, humanReviewed: true })).toEqual({ allowed: false, reason: 'opted_out' });
  });
  it('correu i WhatsApp sense consentiment: bloquejat', () => {
    expect(contactPolicy({ channel: 'email', hasConsent: false, optedOut: false, humanReviewed: true })).toMatchObject({ allowed: false, reason: 'no_consent_electronic' });
    expect(contactPolicy({ channel: 'whatsapp', hasConsent: false, optedOut: false, humanReviewed: true })).toMatchObject({ allowed: false });
  });
  it('client actual i servei similar: permès amb baixa obligatòria', () => {
    expect(contactPolicy({ channel: 'email', hasConsent: false, optedOut: false, existingCustomerSimilarService: true, humanReviewed: false })).toMatchObject({ allowed: true, basis: 'existing_customer', mustIncludeOptOut: true });
  });
  it('telèfon sense consentiment només amb revisió humana i fora de Robinson', () => {
    expect(contactPolicy({ channel: 'phone', hasConsent: false, optedOut: false, humanReviewed: false })).toMatchObject({ allowed: false, reason: 'no_human_review' });
    expect(contactPolicy({ channel: 'phone', hasConsent: false, optedOut: false, humanReviewed: true })).toMatchObject({ allowed: true, requiresHuman: true });
    expect(contactPolicy({ channel: 'phone', hasConsent: false, optedOut: false, robinsonListed: true, humanReviewed: true })).toMatchObject({ allowed: false, reason: 'robinson_listed' });
  });
});

describe('detectOptOut', () => {
  it.each([
    'Baixa, si us plau',
    'Doneu-me de baixa',
    'No em torneu a escriure',
    'Por favor, dadme de baja',
    'No me volváis a llamar',
    'Borrad mis datos',
    'STOP',
  ])('detecta «%s»', (t) => expect(detectOptOut(t)).toBe(true));
  it.each(['Gràcies, ho mirem dimarts', 'Me interesa, ¿hablamos el jueves?'])('no confon «%s»', (t) => expect(detectOptOut(t)).toBe(false));
});

describe('detectObjections', () => {
  it('reconeix objeccions en català i castellà', () => {
    expect(detectObjections('Ara no, potser després de l’estiu').map((o) => o.id)).toContain('timing');
    expect(detectObjections('Ya tenemos web y nos parece caro').map((o) => o.id)).toEqual(expect.arrayContaining(['already_have', 'price']));
    expect(detectObjections("Envia'm informació i ja ho mirarem").map((o) => o.id)).toContain('send_info');
  });
});

describe('lintMessage', () => {
  const base = { locale: 'ca' as const, channel: 'email' as const, stage: 'first_contact' as const, signalFacts: ['La web no té versió en castellà'], requireOptOut: true };

  it('bloqueja un missatge genèric i d’spam', () => {
    const r = lintMessage(
      'Espero que et trobis bé! Som una agència líder amb més de 500 clients i augmentem les vendes un 300%. Oferta exclusiva GRATIS!! Clica aquí.',
      { ...base, subject: 'Re: la teva web' },
    );
    expect(r.ok).toBe(false);
    expect(r.issues.map((i) => i.code)).toEqual(expect.arrayContaining(['generic_opener', 'spam_words', 'fake_reply_subject', 'shouting', 'unverified_claim', 'missing_opt_out', 'no_personal_hook']));
    expect(r.score).toBe(0);
  });
  it('detecta camps sense substituir, preus i idioma equivocat', () => {
    expect(lintMessage('Hola {{nom}}, la versió castellà', base).issues.map((i) => i.code)).toContain('placeholder_left');
    expect(lintMessage('Hola, la web en castellà costaria 39 € al mes. Respon baixa si no vols més correus.', base).issues.map((i) => i.code)).toContain('price_in_text');
    const es = lintMessage('Hola, he visto que la web no tiene versión en castellano y quería saber si os interesa porque también lo hacemos con vosotros. Responde baja si no quieres más.', base);
    expect(es.issues.map((i) => i.code)).toContain('wrong_language');
  });
  it('permet l’import a la proposta', () => {
    const r = lintMessage('Hola, t’envio la proposta: 99 € al mes + IVA, calculat amb el catàleg. Respon baixa si no vols més correus.', { ...base, stage: 'proposal', signalFacts: [], allowPrice: true });
    expect(r.issues.map((i) => i.code)).not.toContain('price_in_text');
  });
});

describe('buildContactBrief (exemples ficticis)', () => {
  it('primer contacte en català: esborrany natural que supera el linter un cop signat', () => {
    const b = buildContactBrief(fusteria);
    expect(b.blockers).toEqual([]);
    expect(b.contextFile).toBe('.agents/brands/skytopdigital/product-marketing.md');
    expect(b.draft).toContain('Hola Marta,');
    expect(b.draft).toContain('parcel·la');
    expect(b.draft).toContain('respon «baixa»');
    // Unsigned draft must not go out as is.
    expect(reviewDraft(b, b.draft!, 'email').issues.map((i) => i.code)).toContain('placeholder_left');
    const r = reviewDraft(b, sign(b.draft!, 'ca'), 'email', 'Formulari de pressupost de Cases Exemple');
    expect(r.issues).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it('primer contacte en castellà per a una assessoria', () => {
    const b = buildContactBrief({
      ...fusteria,
      brand: 'assessoria-3-0',
      locale: 'es',
      sector: 'professional_services',
      company: 'Gestoría Ejemplo SL',
      contactFirstName: 'Luis',
      signals: [{ kind: 'job_post', fact: 'Buscáis un administrativo para gestionar la documentación trimestral de clientes', source: 'https://empleo.test/oferta/123' }],
    });
    expect(b.draft).toContain('Hola Luis:');
    expect(b.draft).toContain('responde «baja»');
    expect(b.objections.map((o) => o.id)).toContain('data_privacy');
    const r = reviewDraft(b, sign(b.draft!, 'es'), 'email');
    expect(r.ok).toBe(true);
    expect(r.issues).toEqual([]);
  });

  it('sense senyals no genera cap esborrany (evita textos genèrics)', () => {
    const b = buildContactBrief({ ...fusteria, signals: [{ kind: 'website', fact: 'Té web', source: '' }] });
    expect(b.draft).toBeNull();
    expect(b.blockers).toContain('no_signals');
  });

  it('correu sense consentiment: bloquejat, sense esborrany', () => {
    const b = buildContactBrief({ ...fusteria, compliance: { hasConsent: false, optedOut: false, humanReviewed: true } });
    expect(b.draft).toBeNull();
    expect(b.blockers).toContain('policy:no_consent_electronic');
  });

  it('LinkedIn manual sense consentiment: permès amb revisió i baixa', () => {
    const b = buildContactBrief({ ...fusteria, channel: 'linkedin', compliance: { hasConsent: false, optedOut: false, humanReviewed: true } });
    expect(b.policy).toMatchObject({ allowed: true, basis: 'legitimate_interest_human', requiresHuman: true });
    expect(reviewDraft(b, sign(b.draft!, 'ca'), 'linkedin').ok).toBe(true);
  });
});
