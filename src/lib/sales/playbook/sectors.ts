import type { L } from './types';

/**
 * Sector profiles. Pains are hypotheses to *ask about* in the diagnosis, never claims to assert in a
 * first message. No statistics, no invented results: add proof only when the owner provides it.
 */
export interface SectorProfile {
  id: SectorId;
  label: L;
  /** Who usually decides and who usually feels the pain. */
  buyers: L;
  /** Hypotheses to validate with questions. */
  painHypotheses: L<string[]>;
  /** Diagnosis questions, open and specific. */
  diagnosisQuestions: L<string[]>;
  /** Words this sector uses (prefer them over agency jargon). */
  vocabulary: L<string[]>;
  /** Objection ids most likely in this sector (see objections.ts). */
  likelyObjections: string[];
}

export const SECTOR_IDS = [
  'construction_industrialized',
  'professional_services',
  'local_retail',
  'hospitality_tourism',
  'industry_b2b',
  'health_wellness',
  'ecommerce',
  'generic',
] as const;
export type SectorId = (typeof SECTOR_IDS)[number];

export const SECTORS: Record<SectorId, SectorProfile> = {
  construction_industrialized: {
    id: 'construction_industrialized',
    label: { ca: 'Construcció i habitatge industrialitzat', es: 'Construcción y vivienda industrializada' },
    buyers: { ca: 'Gerència i direcció comercial; l’oficina tècnica pateix la feina repetitiva.', es: 'Gerencia y dirección comercial; la oficina técnica sufre el trabajo repetitivo.' },
    painHypotheses: {
      ca: ['Moltes consultes poc qualificades que demanen pressupost sense parcel·la ni finançament', 'Seguiment de pressupostos en fulls de càlcul o correu', 'Cicle de venda llarg amb poca visibilitat de l’estat de cada client'],
      es: ['Muchas consultas poco cualificadas que piden presupuesto sin parcela ni financiación', 'Seguimiento de presupuestos en hojas de cálculo o correo', 'Ciclo de venta largo con poca visibilidad del estado de cada cliente'],
    },
    diagnosisQuestions: {
      ca: ['Quantes consultes rebeu al mes i quantes acaben en visita?', 'Què necessiteu saber d’un client abans de fer-li un pressupost?', 'On queda registrat avui l’estat de cada pressupost?'],
      es: ['¿Cuántas consultas recibís al mes y cuántas acaban en visita?', '¿Qué necesitáis saber de un cliente antes de hacerle un presupuesto?', '¿Dónde queda registrado hoy el estado de cada presupuesto?'],
    },
    vocabulary: { ca: ['parcel·la', 'pressupost', 'visita', 'obra', 'terminis', 'llicència'], es: ['parcela', 'presupuesto', 'visita', 'obra', 'plazos', 'licencia'] },
    likelyObjections: ['price', 'timing', 'already_have'],
  },
  professional_services: {
    id: 'professional_services',
    label: { ca: 'Assessories i serveis professionals', es: 'Asesorías y servicios profesionales' },
    buyers: { ca: 'Socis o gerència; l’equip administratiu fa la feina manual.', es: 'Socios o gerencia; el equipo administrativo hace el trabajo manual.' },
    painHypotheses: {
      ca: ['Recollida de documentació de clients per correu i WhatsApp', 'Tasques recurrents (venciments, recordatoris) controlades a mà', 'Web que no explica bé els serveis ni capta clients nous'],
      es: ['Recogida de documentación de clientes por correo y WhatsApp', 'Tareas recurrentes (vencimientos, recordatorios) controladas a mano', 'Web que no explica bien los servicios ni capta clientes nuevos'],
    },
    diagnosisQuestions: {
      ca: ['Com us arriba avui la documentació dels clients cada trimestre?', 'Quina tasca repetitiva us agradaria no tornar a fer a mà?', 'D’on venen els clients nous: recomanació, web o altres?'],
      es: ['¿Cómo os llega hoy la documentación de los clientes cada trimestre?', '¿Qué tarea repetitiva os gustaría no volver a hacer a mano?', '¿De dónde vienen los clientes nuevos: recomendación, web u otros?'],
    },
    vocabulary: { ca: ['venciments', 'trimestre', 'documentació', 'clients', 'expedient'], es: ['vencimientos', 'trimestre', 'documentación', 'clientes', 'expediente'] },
    likelyObjections: ['no_time', 'already_have', 'data_privacy'],
  },
  local_retail: {
    id: 'local_retail',
    label: { ca: 'Comerç local', es: 'Comercio local' },
    buyers: { ca: 'La persona propietària, que decideix i executa.', es: 'La persona propietaria, que decide y ejecuta.' },
    painHypotheses: {
      ca: ['Poca visibilitat a Google per a cerques de proximitat', 'Comandes o reserves per telèfon que es perden', 'Sense temps per mantenir la web o les xarxes'],
      es: ['Poca visibilidad en Google para búsquedas de proximidad', 'Pedidos o reservas por teléfono que se pierden', 'Sin tiempo para mantener la web o las redes'],
    },
    diagnosisQuestions: {
      ca: ['Com et troben els clients nous avui?', 'Quantes hores a la setmana pots dedicar a la part digital?', 'Què et pregunten més sovint per telèfon?'],
      es: ['¿Cómo te encuentran los clientes nuevos hoy?', '¿Cuántas horas a la semana puedes dedicar a la parte digital?', '¿Qué te preguntan más a menudo por teléfono?'],
    },
    vocabulary: { ca: ['botiga', 'clients del barri', 'comandes', 'horaris'], es: ['tienda', 'clientes del barrio', 'pedidos', 'horarios'] },
    likelyObjections: ['price', 'diy', 'no_time'],
  },
  hospitality_tourism: {
    id: 'hospitality_tourism',
    label: { ca: 'Hostaleria i turisme', es: 'Hostelería y turismo' },
    buyers: { ca: 'Propietat o direcció; recepció i sala responen consultes.', es: 'Propiedad o dirección; recepción y sala responden consultas.' },
    painHypotheses: {
      ca: ['Dependència de plataformes amb comissió per a les reserves', 'Consultes repetides (horaris, preus, disponibilitat) per telèfon i missatges', 'Web sense versió en tots els idiomes dels visitants'],
      es: ['Dependencia de plataformas con comisión para las reservas', 'Consultas repetidas (horarios, precios, disponibilidad) por teléfono y mensajes', 'Web sin versión en todos los idiomas de los visitantes'],
    },
    diagnosisQuestions: {
      ca: ['Quina part de les reserves us arriba directament?', 'Quines preguntes responeu més cops cada dia?', 'En quins idiomes us escriuen els clients?'],
      es: ['¿Qué parte de las reservas os llega directamente?', '¿Qué preguntas respondéis más veces cada día?', '¿En qué idiomas os escriben los clientes?'],
    },
    vocabulary: { ca: ['reserves', 'temporada', 'ocupació', 'carta', 'visitants'], es: ['reservas', 'temporada', 'ocupación', 'carta', 'visitantes'] },
    likelyObjections: ['timing', 'price', 'already_have'],
  },
  industry_b2b: {
    id: 'industry_b2b',
    label: { ca: 'Indústria i distribució B2B', es: 'Industria y distribución B2B' },
    buyers: { ca: 'Direcció general o comercial; sovint hi intervé IT o administració.', es: 'Dirección general o comercial; a menudo interviene IT o administración.' },
    painHypotheses: {
      ca: ['Catàleg o fitxes tècniques difícils de trobar a la web', 'Ofertes i comandes que passen per moltes mans', 'Dades de clients repartides entre ERP, correu i fulls'],
      es: ['Catálogo o fichas técnicas difíciles de encontrar en la web', 'Ofertas y pedidos que pasan por muchas manos', 'Datos de clientes repartidos entre ERP, correo y hojas'],
    },
    diagnosisQuestions: {
      ca: ['Com arriba avui una sol·licitud d’oferta fins que surt el pressupost?', 'Quines eines ha de respectar qualsevol solució (ERP, correu)?', 'Qui més ha de donar el vistiplau a un projecte així?'],
      es: ['¿Cómo llega hoy una solicitud de oferta hasta que sale el presupuesto?', '¿Qué herramientas debe respetar cualquier solución (ERP, correo)?', '¿Quién más tiene que dar el visto bueno a un proyecto así?'],
    },
    vocabulary: { ca: ['oferta', 'comanda', 'fitxa tècnica', 'distribuïdors', 'ERP'], es: ['oferta', 'pedido', 'ficha técnica', 'distribuidores', 'ERP'] },
    likelyObjections: ['already_have', 'committee', 'data_privacy'],
  },
  health_wellness: {
    id: 'health_wellness',
    label: { ca: 'Salut i benestar', es: 'Salud y bienestar' },
    buyers: { ca: 'Titular del centre o professional sanitari.', es: 'Titular del centro o profesional sanitario.' },
    painHypotheses: {
      ca: ['Cites gestionades per telèfon que interrompen la consulta', 'Recordatoris de cita fets a mà', 'Dubtes sobre com tractar dades de salut en eines digitals'],
      es: ['Citas gestionadas por teléfono que interrumpen la consulta', 'Recordatorios de cita hechos a mano', 'Dudas sobre cómo tratar datos de salud en herramientas digitales'],
    },
    diagnosisQuestions: {
      ca: ['Com demanen cita avui els pacients?', 'Quantes trucades atens entre sessions?', 'Quines dades de pacients cal protegir especialment?'],
      es: ['¿Cómo piden cita hoy los pacientes?', '¿Cuántas llamadas atiendes entre sesiones?', '¿Qué datos de pacientes hay que proteger especialmente?'],
    },
    vocabulary: { ca: ['cites', 'pacients', 'consulta', 'agenda'], es: ['citas', 'pacientes', 'consulta', 'agenda'] },
    likelyObjections: ['data_privacy', 'no_time', 'price'],
  },
  ecommerce: {
    id: 'ecommerce',
    label: { ca: 'Comerç electrònic', es: 'Comercio electrónico' },
    buyers: { ca: 'Fundadors o responsable de màrqueting.', es: 'Fundadores o responsable de marketing.' },
    painHypotheses: {
      ca: ['Cistelles abandonades sense seguiment', 'Atenció al client repetitiva', 'Botiga lenta en mòbil'],
      es: ['Carritos abandonados sin seguimiento', 'Atención al cliente repetitiva', 'Tienda lenta en móvil'],
    },
    diagnosisQuestions: {
      ca: ['Quina plataforma feu servir i què us limita?', 'Quines preguntes repeteix més l’atenció al client?', 'Com mesureu avui les vendes per canal?'],
      es: ['¿Qué plataforma usáis y qué os limita?', '¿Qué preguntas repite más la atención al cliente?', '¿Cómo medís hoy las ventas por canal?'],
    },
    vocabulary: { ca: ['botiga en línia', 'comandes', 'cistella', 'catàleg'], es: ['tienda online', 'pedidos', 'carritos', 'catálogo'] },
    likelyObjections: ['already_have', 'price', 'timing'],
  },
  generic: {
    id: 'generic',
    label: { ca: 'Altres sectors', es: 'Otros sectores' },
    buyers: { ca: 'Gerència o persona responsable de l’àrea afectada.', es: 'Gerencia o persona responsable del área afectada.' },
    painHypotheses: {
      ca: ['Feina repetitiva que es fa a mà', 'Web que no genera contactes', 'Informació de clients dispersa'],
      es: ['Trabajo repetitivo que se hace a mano', 'Web que no genera contactos', 'Información de clientes dispersa'],
    },
    diagnosisQuestions: {
      ca: ['Quina tasca us treu més temps cada setmana?', 'Com arriben avui els clients nous?', 'Què hauria de canviar perquè aquest any fos bo?'],
      es: ['¿Qué tarea os quita más tiempo cada semana?', '¿Cómo llegan hoy los clientes nuevos?', '¿Qué tendría que cambiar para que este año fuera bueno?'],
    },
    vocabulary: { ca: [], es: [] },
    likelyObjections: ['price', 'timing', 'send_info'],
  },
};

export function sectorProfile(id: string | null | undefined): SectorProfile {
  return (SECTOR_IDS as readonly string[]).includes(id ?? '') ? SECTORS[id as SectorId] : SECTORS.generic;
}
