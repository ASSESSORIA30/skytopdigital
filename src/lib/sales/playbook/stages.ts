import type { L, Stage } from './types';

/**
 * What each stage is for. Condensed from the cold-email, sales-enablement, revops, offers and
 * marketing-psychology skills, rewritten for small and mid-sized companies in Catalonia and Spain.
 */
export interface StageGuide {
  stage: Stage;
  goal: L;
  do: L<string[]>;
  avoid: L<string[]>;
  /** The only outcome this stage should ask for. */
  exitCriteria: L;
  /** Skills to load for this stage (Claude Code). */
  skills: string[];
}

export const STAGE_GUIDES: Record<Stage, StageGuide> = {
  first_contact: {
    stage: 'first_contact',
    goal: { ca: 'Obtenir una resposta, no vendre.', es: 'Conseguir una respuesta, no vender.' },
    do: {
      ca: ['Començar pel senyal observat (què has vist i on)', 'Una hipòtesi del problema, formulada com a pregunta', 'Una sola petició, fàcil de respondre', 'Màxim 80-120 paraules; to de persona a persona', 'Si és correu o WhatsApp: consentiment previ i línia de baixa'],
      es: ['Empezar por la señal observada (qué has visto y dónde)', 'Una hipótesis del problema, formulada como pregunta', 'Una sola petición, fácil de responder', 'Máximo 80-120 palabras; tono de persona a persona', 'Si es correo o WhatsApp: consentimiento previo y línea de baja'],
    },
    avoid: {
      ca: ['Presentacions de l’empresa i llistes de serveis', 'Xifres, casos o clients que no es puguin demostrar', 'Preus, descomptes o urgència artificial', 'Enviar en massa el mateix text'],
      es: ['Presentaciones de la empresa y listas de servicios', 'Cifras, casos o clientes que no se puedan demostrar', 'Precios, descuentos o urgencia artificial', 'Enviar en masa el mismo texto'],
    },
    exitCriteria: { ca: 'Resposta amb interès o acord per a una trucada curta.', es: 'Respuesta con interés o acuerdo para una llamada corta.' },
    skills: ['prospecting', 'cold-email', 'copy-editing'],
  },
  diagnosis: {
    stage: 'diagnosis',
    goal: { ca: 'Entendre el problema, l’impacte i qui decideix abans de proposar res.', es: 'Entender el problema, el impacto y quién decide antes de proponer nada.' },
    do: {
      ca: ['Preguntes obertes del perfil del sector', 'Escoltar el 70 % del temps i anotar frases literals', 'Validar: problema, impacte, urgència, pressupost orientatiu, decisor', 'Resumir en veu alta i demanar confirmació'],
      es: ['Preguntas abiertas del perfil del sector', 'Escuchar el 70 % del tiempo y anotar frases literales', 'Validar: problema, impacto, urgencia, presupuesto orientativo, decisor', 'Resumir en voz alta y pedir confirmación'],
    },
    avoid: { ca: ['Fer una demo abans d’entendre el cas', 'Suposar el pressupost'], es: ['Hacer una demo antes de entender el caso', 'Suponer el presupuesto'] },
    exitCriteria: { ca: 'Problema confirmat pel client amb les seves paraules i data per a la proposta.', es: 'Problema confirmado por el cliente con sus palabras y fecha para la propuesta.' },
    skills: ['customer-research', 'revops', 'sales-enablement'],
  },
  proposal: {
    stage: 'proposal',
    goal: { ca: 'Una proposta que el client pugui defensar internament.', es: 'Una propuesta que el cliente pueda defender internamente.' },
    do: {
      ca: ['Obrir amb el problema en paraules del client', 'Abast en fases; la primera, petita i útil', 'Preu del pressupost del servidor (computeQuote), mai a mà', 'Què passa si no es fa res', 'Un sol pas següent amb data'],
      es: ['Abrir con el problema en palabras del cliente', 'Alcance en fases; la primera, pequeña y útil', 'Precio del presupuesto del servidor (computeQuote), nunca a mano', 'Qué pasa si no se hace nada', 'Un solo paso siguiente con fecha'],
    },
    avoid: { ca: ['Dossiers genèrics', 'Opcions infinites', 'Garanties que no podem complir'], es: ['Dosieres genéricos', 'Opciones infinitas', 'Garantías que no podemos cumplir'] },
    exitCriteria: { ca: 'Proposta oberta i reunió de revisió acordada.', es: 'Propuesta abierta y reunión de revisión acordada.' },
    skills: ['offers', 'sales-enablement', 'pricing', 'copywriting'],
  },
  objection: {
    stage: 'objection',
    goal: { ca: 'Entendre l’objecció real i respondre-la amb honestedat.', es: 'Entender la objeción real y responderla con honestidad.' },
    do: { ca: ['Reconèixer', 'Preguntar per entendre', 'Respondre amb fets verificables', 'Proposar un pas petit'], es: ['Reconocer', 'Preguntar para entender', 'Responder con hechos verificables', 'Proponer un paso pequeño'] },
    avoid: { ca: ['Discutir', 'Baixar el preu sense reduir abast', 'Insistir després d’un no clar'], es: ['Discutir', 'Bajar el precio sin reducir alcance', 'Insistir después de un no claro'] },
    exitCriteria: { ca: 'Objecció resolta, abast ajustat o oportunitat tancada amb respecte.', es: 'Objeción resuelta, alcance ajustado u oportunidad cerrada con respeto.' },
    skills: ['sales-enablement', 'marketing-psychology'],
  },
  meeting: {
    stage: 'meeting',
    goal: { ca: 'Una reunió curta amb agenda i decisió clara.', es: 'Una reunión corta con agenda y decisión clara.' },
    do: {
      ca: ['Proposar dues franges concretes o l’enllaç de reserva', 'Agenda de tres punts enviada abans', 'Convidar qui decideix', 'Tancar amb el següent pas i data'],
      es: ['Proponer dos franjas concretas o el enlace de reserva', 'Agenda de tres puntos enviada antes', 'Invitar a quien decide', 'Cerrar con el siguiente paso y fecha'],
    },
    avoid: { ca: ['Reunions sense objectiu', 'Més de 30 minuts la primera vegada'], es: ['Reuniones sin objetivo', 'Más de 30 minutos la primera vez'] },
    exitCriteria: { ca: 'Reunió feta i acord escrit del pas següent.', es: 'Reunión hecha y acuerdo escrito del paso siguiente.' },
    skills: ['sales-enablement', 'revops'],
  },
  close: {
    stage: 'close',
    goal: { ca: 'Facilitar la decisió (sí o no), sense pressió.', es: 'Facilitar la decisión (sí o no), sin presión.' },
    do: {
      ca: ['Recapitular problema, abast, preu i inici', 'Acceptació digital de la proposta (acceptProposal)', 'Dates d’inici reals', 'Acceptar un no i preguntar per què'],
      es: ['Recapitular problema, alcance, precio e inicio', 'Aceptación digital de la propuesta (acceptProposal)', 'Fechas de inicio reales', 'Aceptar un no y preguntar por qué'],
    },
    avoid: { ca: ['Escassetat inventada', 'Descomptes d’última hora'], es: ['Escasez inventada', 'Descuentos de última hora'] },
    exitCriteria: { ca: 'Proposta acceptada o perduda amb motiu registrat (win-loss).', es: 'Propuesta aceptada o perdida con motivo registrado (win-loss).' },
    skills: ['offers', 'sales-enablement', 'marketing-psychology'],
  },
  followup: {
    stage: 'followup',
    goal: { ca: 'Aportar alguna cosa nova a cada missatge o deixar-ho estar.', es: 'Aportar algo nuevo en cada mensaje o dejarlo estar.' },
    do: {
      ca: ['Màxim dos recordatoris (+3 i +7 dies, com followup-schedule)', 'Cada recordatori amb un angle nou o una pregunta concreta', 'Missatge de tancament amable si no hi ha resposta', 'Aturar tots els canals quan respon'],
      es: ['Máximo dos recordatorios (+3 y +7 días, como followup-schedule)', 'Cada recordatorio con un ángulo nuevo o una pregunta concreta', 'Mensaje de cierre amable si no hay respuesta', 'Parar todos los canales cuando responde'],
    },
    avoid: { ca: ['«Només volia saber si…»', 'Seguiments infinits', 'Canviar de canal sense consentiment'], es: ['«Solo quería saber si…»', 'Seguimientos infinitos', 'Cambiar de canal sin consentimiento'] },
    exitCriteria: { ca: 'Resposta, baixa o tancament registrat.', es: 'Respuesta, baja o cierre registrado.' },
    skills: ['emails', 'cold-email', 'revops'],
  },
};
