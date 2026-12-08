import type { Locale } from '@/i18n/routing';

type L<T = string> = Record<Locale, T>;

/**
 * Three services. Premium websites are the main product (public monthly plans); software,
 * automation and AI are complementary and always quoted to measure.
 */
export interface Service {
  key: 'web' | 'software' | 'ai';
  slug: L;
  /** Public catalog products (only websites have public prices). */
  productIds: string[];
  /** Whether this service is sold with a custom quote instead of a public plan. */
  customQuote: boolean;
  name: L;
  headline: L;
  intro: L;
  seoTitle: L;
  seoDescription: L;
  /** What we build: concrete deliverables. */
  builds: L<{ title: string; text: string }[]>;
  /** How we work: an actual sequence, so it is numbered. */
  process: L<{ title: string; text: string }[]>;
  faqs: L<{ q: string; a: string }[]>;
}

export const services: Service[] = [
  {
    key: 'web',
    slug: { ca: 'webs-premium', es: 'webs-premium' },
    productIds: ['web-essential', 'web-premium', 'web-signature'],
    customQuote: false,
    name: { ca: 'Webs premium', es: 'Webs premium' },
    headline: { ca: 'Webs que impacten i que venen.', es: 'Webs que impactan y que venden.' },
    intro: {
      ca: 'Dissenyem i programem webs a mida amb direcció d’art, moviment i una base tècnica impecable: velocitat, SEO i accessibilitat des del primer dia. Per una quota mensual que inclou allotjament, manteniment i hores de canvis.',
      es: 'Diseñamos y programamos webs a medida con dirección de arte, movimiento y una base técnica impecable: velocidad, SEO y accesibilidad desde el primer día. Por una cuota mensual que incluye alojamiento, mantenimiento y horas de cambios.',
    },
    seoTitle: { ca: 'Disseny web premium per subscripció des de 39 €/mes', es: 'Diseño web premium por suscripción desde 39 €/mes' },
    seoDescription: {
      ca: 'Webs a mida, ràpides i optimitzades per vendre, des de 39 €/mes sense IVA i sense quota d’alta. Allotjament, manteniment i canvis inclosos.',
      es: 'Webs a medida, rápidas y optimizadas para vender, desde 39 €/mes sin IVA y sin cuota de alta. Alojamiento, mantenimiento y cambios incluidos.',
    },
    builds: {
      ca: [
        { title: 'Webs corporatives i de serveis', text: 'Explica què fas amb claredat i converteix visites en contactes.' },
        { title: 'Experiències immersives', text: 'Moviment, scroll narratiu i 3D per a marques que volen destacar.' },
        { title: 'Botigues online', text: 'Catàleg, cistella i pagament integrats amb la teva gestió.' },
        { title: 'Webs multiidioma', text: 'Contingut i SEO independents per a cada idioma.' },
      ],
      es: [
        { title: 'Webs corporativas y de servicios', text: 'Explica qué haces con claridad y convierte visitas en contactos.' },
        { title: 'Experiencias inmersivas', text: 'Movimiento, scroll narrativo y 3D para marcas que quieren destacar.' },
        { title: 'Tiendas online', text: 'Catálogo, carrito y pago integrados con tu gestión.' },
        { title: 'Webs multiidioma', text: 'Contenido y SEO independientes para cada idioma.' },
      ],
    },
    process: {
      ca: [
        { title: 'Diagnosi', text: 'Analitzem la teva web actual, els teus clients i la competència.' },
        { title: 'Direcció d’art', text: 'Proposem estructura i concepte visual, i el validem amb tu.' },
        { title: 'Construcció', text: 'Programem, escrivim i optimitzem. Ho revises en un enllaç privat.' },
        { title: 'Llançament i evolució', text: 'Publiquem i cada mes fem els canvis inclosos al pla.' },
      ],
      es: [
        { title: 'Diagnóstico', text: 'Analizamos tu web actual, tus clientes y la competencia.' },
        { title: 'Dirección de arte', text: 'Proponemos estructura y concepto visual, y lo validamos contigo.' },
        { title: 'Construcción', text: 'Programamos, escribimos y optimizamos. Lo revisas en un enlace privado.' },
        { title: 'Lanzamiento y evolución', text: 'Publicamos y cada mes hacemos los cambios incluidos en el plan.' },
      ],
    },
    faqs: {
      ca: [
        { q: 'Per què una quota mensual?', a: 'Perquè una web necessita allotjament, seguretat, actualitzacions i canvis. Amb la quota ho tens tot inclòs, sense una inversió inicial gran. Els plans tenen una permanència de 24 mesos i no tenen quota d’alta.' },
        { q: 'I si necessito més canvis dels inclosos?', a: 'Pots contractar hores addicionals. Sempre t’avisem abans de fer qualsevol feina que no estigui inclosa.' },
        { q: 'Quant es triga a publicar?', a: 'Depèn del pla i de l’abast. A la proposta t’indiquem un calendari concret.' },
      ],
      es: [
        { q: '¿Por qué una cuota mensual?', a: 'Porque una web necesita alojamiento, seguridad, actualizaciones y cambios. Con la cuota lo tienes todo incluido, sin una inversión inicial grande. Los planes tienen una permanencia de 24 meses y no tienen cuota de alta.' },
        { q: '¿Y si necesito más cambios de los incluidos?', a: 'Puedes contratar horas adicionales. Siempre te avisamos antes de hacer cualquier trabajo que no esté incluido.' },
        { q: '¿Cuánto se tarda en publicar?', a: 'Depende del plan y del alcance. En la propuesta te indicamos un calendario concreto.' },
      ],
    },
  },
  {
    key: 'software',
    slug: { ca: 'software-i-automatitzacio', es: 'software-y-automatizacion' },
    productIds: [],
    customQuote: true,
    name: { ca: 'Software i automatització a mida', es: 'Software y automatización a medida' },
    headline: { ca: 'Automatització amb IA i eines fetes per a com treballa el teu equip.', es: 'Automatización con IA y herramientas hechas para cómo trabaja tu equipo.' },
    intro: {
      ca: 'CRM, portals de clients, eines internes i automatitzacions que connecten el que ja fas servir. Cada projecte es pressuposta a mida, amb fases clares i manteniment inclòs.',
      es: 'CRM, portales de clientes, herramientas internas y automatizaciones que conectan lo que ya usas. Cada proyecto se presupuesta a medida, con fases claras y mantenimiento incluido.',
    },
    seoTitle: { ca: 'Automatització amb IA per a empreses', es: 'Automatización con IA para empresas' },
    seoDescription: {
      ca: 'Automatització amb IA per a empreses: CRM a mida, portals privats, eines internes i fluxos que llegeixen i classifiquen documents. Pressupost a mida.',
      es: 'Automatización con IA para empresas: CRM a medida, portales privados, herramientas internas y flujos que leen y clasifican documentos. Presupuesto a medida.',
    },
    builds: {
      ca: [
        { title: 'CRM a mida', text: 'Clients, oportunitats, pressupostos i seguiment adaptats al teu procés.' },
        { title: 'Portals privats', text: 'Un espai segur on els teus clients consulten documents i estats.' },
        { title: 'Automatitzacions amb IA', text: 'Formularis, correu, facturació i dades que es mouen sols, amb IA quan cal llegir, classificar o resumir.' },
        { title: 'Eines internes', text: 'Comandes, reserves, expedients o el que el teu negoci necessiti.' },
      ],
      es: [
        { title: 'CRM a medida', text: 'Clientes, oportunidades, presupuestos y seguimiento adaptados a tu proceso.' },
        { title: 'Portales privados', text: 'Un espacio seguro donde tus clientes consultan documentos y estados.' },
        { title: 'Automatizaciones con IA', text: 'Formularios, correo, facturación y datos que se mueven solos, con IA cuando hay que leer, clasificar o resumir.' },
        { title: 'Herramientas internas', text: 'Pedidos, reservas, expedientes o lo que tu negocio necesite.' },
      ],
    },
    process: {
      ca: [
        { title: 'Mapa del procés', text: 'Dibuixem com treballa avui el teu equip i on es perd temps.' },
        { title: 'Prototip', text: 'Et mostrem les pantalles clau abans de programar.' },
        { title: 'Desenvolupament per fases', text: 'Primer el que més valor aporta. Cada fase es pot fer servir.' },
        { title: 'Formació i suport', text: 'Formem l’equip i mantenim l’eina.' },
      ],
      es: [
        { title: 'Mapa del proceso', text: 'Dibujamos cómo trabaja hoy tu equipo y dónde se pierde tiempo.' },
        { title: 'Prototipo', text: 'Te mostramos las pantallas clave antes de programar.' },
        { title: 'Desarrollo por fases', text: 'Primero lo que más valor aporta. Cada fase se puede usar.' },
        { title: 'Formación y soporte', text: 'Formamos al equipo y mantenemos la herramienta.' },
      ],
    },
    faqs: {
      ca: [
        { q: 'Com es calcula el preu?', a: 'Segons l’abast del projecte. Després d’una primera conversa et preparem una proposta amb fases, terminis i quota mensual de manteniment.' },
        { q: 'Les meves dades estan protegides?', a: 'Sí. Treballem amb permisos per rols i separació estricta de dades entre clients.' },
        { q: 'Què és l’automatització amb IA per a empreses?', a: 'És connectar les eines que ja fas servir perquè les tasques repetitives es facin soles, i afegir IA als passos que demanen llegir o decidir: classificar correus, extreure dades de factures i contractes o preparar un esborrany de resposta. Sempre amb regles clares i una persona que revisa el que importa.' },
      ],
      es: [
        { q: '¿Cómo se calcula el precio?', a: 'Según el alcance del proyecto. Tras una primera conversación te preparamos una propuesta con fases, plazos y cuota mensual de mantenimiento.' },
        { q: '¿Mis datos están protegidos?', a: 'Sí. Trabajamos con permisos por roles y separación estricta de datos entre clientes.' },
        { q: '¿Qué es la automatización con IA para empresas?', a: 'Es conectar las herramientas que ya usas para que las tareas repetitivas se hagan solas, y añadir IA a los pasos que requieren leer o decidir: clasificar correos, extraer datos de facturas y contratos o preparar un borrador de respuesta. Siempre con reglas claras y una persona que revisa lo que importa.' },
      ],
    },
  },
  {
    key: 'ai',
    slug: { ca: 'intelligencia-artificial', es: 'inteligencia-artificial' },
    productIds: [],
    customQuote: true,
    name: { ca: 'Intel·ligència artificial aplicada', es: 'Inteligencia artificial aplicada' },
    headline: { ca: 'Agència d’IA a Lleida: IA que treballa per al teu negoci, amb control humà.', es: 'Agencia de IA en Lleida: IA que trabaja para tu negocio, con control humano.' },
    intro: {
      ca: 'Des de Lleida, per a empreses de Catalunya i de la resta d’Espanya: agents per a la web, WhatsApp IA per a empreses, recepcionistes virtuals i lectura automàtica de documents. Entrenats amb la teva informació, amb límits clars i traspàs a una persona quan cal.',
      es: 'Desde Lleida, para empresas de Cataluña y del resto de España: agentes para la web, WhatsApp IA para empresas, recepcionistas virtuales y lectura automática de documentos. Entrenados con tu información, con límites claros y traspaso a una persona cuando hace falta.',
    },
    seoTitle: { ca: 'Agència d’IA a Lleida: agents i WhatsApp IA', es: 'Agencia de IA en Lleida: agentes y WhatsApp IA' },
    seoDescription: {
      ca: 'Agència d’IA a Lleida: agents per a la web, WhatsApp IA per a empreses amb l’API oficial, recepcionistes virtuals i lectura de documents. Pressupost a mida.',
      es: 'Agencia de IA en Lleida: agentes para la web, WhatsApp IA para empresas con la API oficial, recepcionistas virtuales y lectura de documentos. Presupuesto a medida.',
    },
    builds: {
      ca: [
        { title: 'Agents per a la web', text: 'Responen dubtes, qualifiquen i registren el contacte.' },
        { title: 'WhatsApp IA', text: 'Atenció amb l’API oficial de WhatsApp Business i plantilles aprovades.' },
        { title: 'Recepcionistes virtuals', text: 'Atenen, filtren i proposen cita.' },
        { title: 'Lectura de documents', text: 'Factures i contractes llegits i classificats automàticament.' },
      ],
      es: [
        { title: 'Agentes para la web', text: 'Responden dudas, cualifican y registran el contacto.' },
        { title: 'WhatsApp IA', text: 'Atención con la API oficial de WhatsApp Business y plantillas aprobadas.' },
        { title: 'Recepcionistas virtuales', text: 'Atienden, filtran y proponen cita.' },
        { title: 'Lectura de documentos', text: 'Facturas y contratos leídos y clasificados automáticamente.' },
      ],
    },
    process: {
      ca: [
        { title: 'Base de coneixement', text: 'Recollim la informació que l’agent pot fer servir.' },
        { title: 'Regles i límits', text: 'Definim què pot respondre i quan ha de derivar.' },
        { title: 'Proves', text: 'El provem amb preguntes reals abans d’obrir-lo al públic.' },
        { title: 'Revisió mensual', text: 'Revisem converses i millorem les respostes.' },
      ],
      es: [
        { title: 'Base de conocimiento', text: 'Recogemos la información que el agente puede usar.' },
        { title: 'Reglas y límites', text: 'Definimos qué puede responder y cuándo debe derivar.' },
        { title: 'Pruebas', text: 'Lo probamos con preguntas reales antes de abrirlo al público.' },
        { title: 'Revisión mensual', text: 'Revisamos conversaciones y mejoramos las respuestas.' },
      ],
    },
    faqs: {
      ca: [
        { q: 'Què és WhatsApp IA per a empreses?', a: 'És un agent d’intel·ligència artificial connectat a l’API oficial de WhatsApp Business que respon preguntes freqüents, recull les dades del client i proposa cita a qualsevol hora. Per iniciar converses fa servir plantilles aprovades per Meta i necessita el consentiment del client. Quan un cas ho demana, traspassa la conversa a una persona amb tot el context.' },
        { q: 'On sou?', a: 'L’estudi és a Lleida (Av. de les Garrigues, 21, local 1). Treballem amb empreses de Lleida i de la resta de Catalunya i Espanya.' },
        { q: 'L’agent pot inventar respostes?', a: 'El limitem a la informació que tu aproves i deriva a una persona quan no sap la resposta. Revisem les converses cada mes.' },
        { q: 'Les tarifes de WhatsApp estan incloses?', a: 'No. Meta cobra les seves pròpies tarifes per conversa, que es facturen a part.' },
      ],
      es: [
        { q: '¿Qué es WhatsApp IA para empresas?', a: 'Es un agente de inteligencia artificial conectado a la API oficial de WhatsApp Business que responde preguntas frecuentes, recoge los datos del cliente y propone cita a cualquier hora. Para iniciar conversaciones usa plantillas aprobadas por Meta y necesita el consentimiento del cliente. Cuando un caso lo requiere, traspasa la conversación a una persona con todo el contexto.' },
        { q: '¿Dónde estáis?', a: 'El estudio está en Lleida (Av. de les Garrigues, 21, local 1). Trabajamos con empresas de Lleida y del resto de Cataluña y España.' },
        { q: '¿El agente puede inventar respuestas?', a: 'Lo limitamos a la información que tú apruebas y deriva a una persona cuando no sabe la respuesta. Revisamos las conversaciones cada mes.' },
        { q: '¿Las tarifas de WhatsApp están incluidas?', a: 'No. Meta cobra sus propias tarifas por conversación, que se facturan aparte.' },
      ],
    },
  },
];

export function serviceBySlug(slug: string, locale: Locale) {
  return services.find((s) => s.slug[locale] === slug);
}
