import type { L } from './types';

/**
 * Objection library. Method (sales-enablement skill): acknowledge → ask to understand → answer
 * with something verifiable → propose a small next step. Answers never invent proof, discounts or
 * prices: amounts always come from the server quote (`computeQuote`).
 */
export interface Objection {
  id: string;
  /** How the prospect usually says it. Used for matching replies. */
  phrasings: L<string[]>;
  /** What is usually behind it. */
  meaning: L;
  /** Question to understand before answering. */
  clarify: L;
  /** Honest answer. */
  answer: L;
  /** Smallest useful next step. */
  nextStep: L;
}

export const OBJECTIONS: Objection[] = [
  {
    id: 'price',
    phrasings: { ca: ['car', 'cara', 'no tenim pressupost', 'preu'], es: ['caro', 'cara', 'no tenemos presupuesto', 'precio'] },
    meaning: { ca: 'No veu prou valor per l’import, o compara amb una altra cosa.', es: 'No ve suficiente valor para el importe, o compara con otra cosa.' },
    clarify: { ca: 'Amb què ho compares: amb una altra proposta, amb fer-ho internament o amb no fer res?', es: '¿Con qué lo comparas: con otra propuesta, con hacerlo internamente o con no hacer nada?' },
    answer: {
      ca: 'Podem reduir l’abast i començar per la part que resol el problema principal; el pressupost es recalcula amb el catàleg, sense descomptes improvisats.',
      es: 'Podemos reducir el alcance y empezar por la parte que resuelve el problema principal; el presupuesto se recalcula con el catálogo, sin descuentos improvisados.',
    },
    nextStep: { ca: 'Revisar junts quines línies són imprescindibles ara.', es: 'Revisar juntos qué líneas son imprescindibles ahora.' },
  },
  {
    id: 'timing',
    phrasings: { ca: ['ara no', 'més endavant', 'després de l’estiu', 'no és el moment'], es: ['ahora no', 'más adelante', 'después del verano', 'no es el momento'] },
    meaning: { ca: 'Hi ha altres prioritats o no hi ha urgència percebuda.', es: 'Hay otras prioridades o no hay urgencia percibida.' },
    clarify: { ca: 'Què ha de passar perquè sigui el moment?', es: '¿Qué tiene que pasar para que sea el momento?' },
    answer: { ca: 'D’acord. Ho deixem anotat amb la data que diguis i no t’escrivim abans.', es: 'De acuerdo. Lo dejamos anotado con la fecha que digas y no te escribimos antes.' },
    nextStep: { ca: 'Acordar una data concreta de represa (o tancar-ho).', es: 'Acordar una fecha concreta para retomarlo (o cerrarlo).' },
  },
  {
    id: 'already_have',
    phrasings: { ca: ['ja tenim web', 'ja tenim crm', 'ja tenim proveïdor', 'ja ho tenim'], es: ['ya tenemos web', 'ya tenemos crm', 'ya tenemos proveedor', 'ya lo tenemos'] },
    meaning: { ca: 'Hi ha una solució actual; cal saber si funciona.', es: 'Hay una solución actual; hay que saber si funciona.' },
    clarify: { ca: 'Què és el que més us agrada de l’actual i què canviaríeu?', es: '¿Qué es lo que más os gusta de la actual y qué cambiaríais?' },
    answer: { ca: 'Si funciona bé, no té sentit canviar-la. Si hi ha una peça que falla, podem començar només per aquesta.', es: 'Si funciona bien, no tiene sentido cambiarla. Si hay una pieza que falla, podemos empezar solo por esa.' },
    nextStep: { ca: 'Diagnòstic curt de la peça que falla.', es: 'Diagnóstico corto de la pieza que falla.' },
  },
  {
    id: 'no_time',
    phrasings: { ca: ['no tinc temps', 'estem desbordats', 'molta feina'], es: ['no tengo tiempo', 'estamos desbordados', 'mucho trabajo'] },
    meaning: { ca: 'Té por que el projecte li tregui encara més temps.', es: 'Teme que el proyecto le quite aún más tiempo.' },
    clarify: { ca: 'Quant de temps podries dedicar-hi, de manera realista, al mes?', es: '¿Cuánto tiempo podrías dedicarle, de forma realista, al mes?' },
    answer: { ca: 'Treballem amb poques reunions curtes i nosaltres preparem el material; la teva part és validar.', es: 'Trabajamos con pocas reuniones cortas y nosotros preparamos el material; tu parte es validar.' },
    nextStep: { ca: 'Proposar una trucada de 20 minuts.', es: 'Proponer una llamada de 20 minutos.' },
  },
  {
    id: 'send_info',
    phrasings: { ca: ['envia’m informació', "envia'm informació", 'passa’m info', 'ja ho mirarem'], es: ['envíame información', 'mándame info', 'ya lo miraremos'] },
    meaning: { ca: 'Sovint és una manera educada de tancar la conversa.', es: 'A menudo es una forma educada de cerrar la conversación.' },
    clarify: { ca: 'És clar. Per no enviar-te res genèric: què t’interessaria mirar primer?', es: 'Claro. Para no enviarte nada genérico: ¿qué te interesaría mirar primero?' },
    answer: { ca: 'Enviem només el que respon a aquesta pregunta (una pàgina, no un dossier).', es: 'Enviamos solo lo que responde a esa pregunta (una página, no un dosier).' },
    nextStep: { ca: 'Enviar una pàgina i proposar data per comentar-la.', es: 'Enviar una página y proponer fecha para comentarla.' },
  },
  {
    id: 'diy',
    phrasings: { ca: ['ho farem nosaltres', 'ho fa un nebot', 'ho fem amb wix', 'ho faig jo'], es: ['lo haremos nosotros', 'lo hace un sobrino', 'lo hacemos con wix', 'lo hago yo'] },
    meaning: { ca: 'Vol controlar el cost; no sempre ha comptat el temps propi.', es: 'Quiere controlar el coste; no siempre ha contado el tiempo propio.' },
    clarify: { ca: 'Qui ho mantindrà d’aquí a un any i amb quantes hores?', es: '¿Quién lo mantendrá dentro de un año y con cuántas horas?' },
    answer: { ca: 'És una opció vàlida. Si voleu, us diem què revisar perquè funcioni bé encara que ho feu vosaltres.', es: 'Es una opción válida. Si queréis, os decimos qué revisar para que funcione bien aunque lo hagáis vosotros.' },
    nextStep: { ca: 'Oferir una llista de comprovació, sense compromís.', es: 'Ofrecer una lista de comprobación, sin compromiso.' },
  },
  {
    id: 'committee',
    phrasings: { ca: ['ho he de consultar', 'ho decideix el soci', 'ho ha de veure direcció'], es: ['lo tengo que consultar', 'lo decide el socio', 'lo tiene que ver dirección'] },
    meaning: { ca: 'Hi ha més persones a la decisió.', es: 'Hay más personas en la decisión.' },
    clarify: { ca: 'Què necessitarà veure aquesta persona per decidir?', es: '¿Qué necesitará ver esa persona para decidir?' },
    answer: { ca: 'Et preparem un resum d’una pàgina per compartir, amb l’abast, el preu i què passa si no es fa res.', es: 'Te preparamos un resumen de una página para compartir, con el alcance, el precio y qué pasa si no se hace nada.' },
    nextStep: { ca: 'Proposar una reunió curta amb qui decideix.', es: 'Proponer una reunión corta con quien decide.' },
  },
  {
    id: 'data_privacy',
    phrasings: { ca: ['protecció de dades', 'rgpd', 'on es guarden les dades', 'seguretat'], es: ['protección de datos', 'rgpd', 'dónde se guardan los datos', 'seguridad'] },
    meaning: { ca: 'Preocupació legítima per dades de clients o pacients.', es: 'Preocupación legítima por datos de clientes o pacientes.' },
    clarify: { ca: 'Quines dades us preocupen més i hi ha algun requisit del vostre DPO?', es: '¿Qué datos os preocupan más y hay algún requisito de vuestro DPO?' },
    answer: {
      ca: 'Ho responem per escrit amb la ubicació de les dades, qui hi té accés i el contracte d’encàrrec de tractament; si cal, ho revisa el vostre assessor.',
      es: 'Lo respondemos por escrito con la ubicación de los datos, quién tiene acceso y el contrato de encargo de tratamiento; si hace falta, lo revisa vuestro asesor.',
    },
    nextStep: { ca: 'Enviar la fitxa de tractament de dades.', es: 'Enviar la ficha de tratamiento de datos.' },
  },
];

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'·]+/g, ' ');

/** Finds objections mentioned in a prospect's reply (both languages are checked). */
export function detectObjections(text: string): Objection[] {
  // Whole-word match, so «car» does not fire on «carregar».
  const t = ` ${norm(text)} `;
  return OBJECTIONS.filter((o) => [...o.phrasings.ca, ...o.phrasings.es].some((p) => t.includes(` ${norm(p).trim()} `)));
}

export function objectionById(id: string): Objection | undefined {
  return OBJECTIONS.find((o) => o.id === id);
}
