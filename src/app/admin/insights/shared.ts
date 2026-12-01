export const CATEGORIES = ['web-design', 'ai', 'automation', 'crm-software', 'seo', 'digital-transformation'] as const;
export const CATEGORY_LABEL: Record<(typeof CATEGORIES)[number], string> = {
  'web-design': 'Disseny web',
  ai: 'Intel·ligència artificial',
  automation: 'Automatització',
  'crm-software': 'CRM i software',
  seo: 'SEO',
  'digital-transformation': 'Transformació digital',
};

/** Checklist a human reviewer must confirm before publishing (shared by the editor and the server action). */
export const PUBLISH_CHECKLIST = [
  { key: 'facts', label: 'He verificat les dades i no queda cap [DADA PENDENT], xifra inventada, client o testimoni sense font.' },
  { key: 'read', label: 'He llegit el text sencer (també les parts redactades amb IA) i el to és el de SkyTopDigital.' },
  { key: 'links', label: 'Els enllaços funcionen i apunten a pàgines correctes.' },
  { key: 'seo', label: 'El títol SEO i la meta descripció són correctes.' },
  { key: 'translation', label: 'La versió en l’altre idioma existeix i està revisada, o està planificada.' },
] as const;
