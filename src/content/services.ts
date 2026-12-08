import type { Locale } from '@/i18n/routing';

type L<T = string> = Record<Locale, T>;

export interface Service {
  key: 'web' | 'crm' | 'automation' | 'ai';
  slug: L;
  /** Catalog product ids shown on the service page, in order. */
  productIds: string[];
  name: L;
  /** Very short name used in the giant type of the home ascent. */
  short: L;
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
    productIds: ['web-essential', 'web-premium', 'web-signature', 'business-360'],
    name: { ca: 'Webs premium i experiències digitals', es: 'Webs premium y experiencias digitales' },
    short: { ca: 'Webs', es: 'Webs' },
    headline: { ca: 'Webs que la gent recorda i que porten clients.', es: 'Webs que la gente recuerda y que traen clientes.' },
    intro: {
      ca: 'Dissenyem i programem webs a mida amb direcció d’art, moviment i 3D quan té sentit, i amb la base tècnica que necessita Google: velocitat, accessibilitat i SEO des del primer dia. Ho pagues amb una quota mensual que inclou l’allotjament, el manteniment i hores de canvis.',
      es: 'Diseñamos y programamos webs a medida con dirección de arte, movimiento y 3D cuando tiene sentido, y con la base técnica que necesita Google: velocidad, accesibilidad y SEO desde el primer día. Lo pagas con una cuota mensual que incluye el alojamiento, el mantenimiento y horas de cambios.',
    },
    seoTitle: { ca: 'Disseny web premium per subscripció mensual', es: 'Diseño web premium por suscripción mensual' },
    seoDescription: {
      ca: 'Webs a mida, ràpides i optimitzades per a SEO des de 39 €/mes sense IVA, sense quota d’alta. Allotjament, manteniment i canvis inclosos.',
      es: 'Webs a medida, rápidas y optimizadas para SEO desde 39 €/mes sin IVA, sin cuota de alta. Alojamiento, mantenimiento y cambios incluidos.',
    },
    builds: {
      ca: [
        { title: 'Webs corporatives i de serveis', text: 'Estructura pensada per explicar què fas i convertir visites en contactes.' },
        { title: 'Experiències immersives', text: 'Scroll narratiu, animació i 3D en temps real per a marques que volen destacar.' },
        { title: 'Webs multiidioma', text: 'Rutes, metadades i SEO independents per a cada idioma.' },
        { title: 'Blog i continguts', text: 'Un gestor de continguts senzill perquè publiquis sense dependre de nosaltres.' },
      ],
      es: [
        { title: 'Webs corporativas y de servicios', text: 'Estructura pensada para explicar qué haces y convertir visitas en contactos.' },
        { title: 'Experiencias inmersivas', text: 'Scroll narrativo, animación y 3D en tiempo real para marcas que quieren destacar.' },
        { title: 'Webs multiidioma', text: 'Rutas, metadatos y SEO independientes para cada idioma.' },
        { title: 'Blog y contenidos', text: 'Un gestor de contenidos sencillo para que publiques sin depender de nosotros.' },
      ],
    },
    process: {
      ca: [
        { title: 'Diagnosi', text: 'Analitzem la teva web actual, els teus clients i els teus competidors.' },
        { title: 'Direcció d’art', text: 'Proposem l’estructura i un concepte visual, i el validem amb tu.' },
        { title: 'Construcció', text: 'Programem, escrivim i optimitzem. Revises la web en un enllaç privat.' },
        { title: 'Llançament i evolució', text: 'Publiquem i cada mes fem els canvis inclosos al teu pla.' },
      ],
      es: [
        { title: 'Diagnóstico', text: 'Analizamos tu web actual, tus clientes y tus competidores.' },
        { title: 'Dirección de arte', text: 'Proponemos la estructura y un concepto visual, y lo validamos contigo.' },
        { title: 'Construcción', text: 'Programamos, escribimos y optimizamos. Revisas la web en un enlace privado.' },
        { title: 'Lanzamiento y evolución', text: 'Publicamos y cada mes hacemos los cambios incluidos en tu plan.' },
      ],
    },
    faqs: {
      ca: [
        { q: 'Per què una quota mensual i no un pagament únic?', a: 'Perquè una web necessita allotjament, seguretat, actualitzacions i canvis. Amb la quota ho tens tot inclòs i no has de fer una inversió inicial gran. Els plans web tenen una permanència de 24 mesos i no tenen quota d’alta.' },
        { q: 'Què passa si necessito més canvis dels inclosos?', a: 'Pots afegir el complement d’hores d’evolució o contractar hores puntuals. Sempre t’avisem abans de fer qualsevol feina que no estigui inclosa.' },
        { q: 'La web és meva?', a: 'El contingut, els textos i les imatges que ens facilites són teus. Les condicions sobre el codi i el domini es detallen al contracte de subscripció.' },
        { q: 'Quant es triga a publicar?', a: 'Depèn del pla i de l’abast. A la proposta personalitzada t’indiquem un calendari concret.' },
      ],
      es: [
        { q: '¿Por qué una cuota mensual y no un pago único?', a: 'Porque una web necesita alojamiento, seguridad, actualizaciones y cambios. Con la cuota lo tienes todo incluido y no tienes que hacer una inversión inicial grande. Los planes web tienen una permanencia de 24 meses y no tienen cuota de alta.' },
        { q: '¿Qué pasa si necesito más cambios de los incluidos?', a: 'Puedes añadir el complemento de horas de evolución o contratar horas puntuales. Siempre te avisamos antes de hacer cualquier trabajo que no esté incluido.' },
        { q: '¿La web es mía?', a: 'El contenido, los textos y las imágenes que nos facilitas son tuyos. Las condiciones sobre el código y el dominio se detallan en el contrato de suscripción.' },
        { q: '¿Cuánto se tarda en publicar?', a: 'Depende del plan y del alcance. En la propuesta personalizada te indicamos un calendario concreto.' },
      ],
    },
  },
  {
    key: 'crm',
    slug: { ca: 'crm-i-software-a-mida', es: 'crm-y-software-a-medida' },
    productIds: ['crm', 'software'],
    name: { ca: 'CRM i software a mida', es: 'CRM y software a medida' },
    short: { ca: 'CRM', es: 'CRM' },
    headline: { ca: 'El teu procés comercial, en una eina feta per a tu.', es: 'Tu proceso comercial, en una herramienta hecha para ti.' },
    intro: {
      ca: 'Construïm CRM i aplicacions internes adaptades a com treballa la teva empresa: clients, oportunitats, pressupostos, tasques i informes, sense pagar per funcions que no fas servir.',
      es: 'Construimos CRM y aplicaciones internas adaptadas a cómo trabaja tu empresa: clientes, oportunidades, presupuestos, tareas e informes, sin pagar por funciones que no usas.',
    },
    seoTitle: { ca: 'CRM i software a mida per a empreses', es: 'CRM y software a medida para empresas' },
    seoDescription: {
      ca: 'CRM adaptat al teu procés des de 99 €/mes sense IVA i software a mida des de 149 €/mes. Usuaris, dades i permisos sota control.',
      es: 'CRM adaptado a tu proceso desde 99 €/mes sin IVA y software a medida desde 149 €/mes. Usuarios, datos y permisos bajo control.',
    },
    builds: {
      ca: [
        { title: 'CRM comercial', text: 'Contactes, embut de vendes, pressupostos i seguiment en un sol lloc.' },
        { title: 'Portals de clients', text: 'Un espai privat on els teus clients consulten documents, estats i factures.' },
        { title: 'Eines internes', text: 'Gestió de comandes, estocs, reserves o expedients, segons el teu negoci.' },
        { title: 'Integracions', text: 'Connexió amb facturació, correu, calendari i les eines que ja fas servir.' },
      ],
      es: [
        { title: 'CRM comercial', text: 'Contactos, embudo de ventas, presupuestos y seguimiento en un solo lugar.' },
        { title: 'Portales de clientes', text: 'Un espacio privado donde tus clientes consultan documentos, estados y facturas.' },
        { title: 'Herramientas internas', text: 'Gestión de pedidos, stocks, reservas o expedientes, según tu negocio.' },
        { title: 'Integraciones', text: 'Conexión con facturación, correo, calendario y las herramientas que ya usas.' },
      ],
    },
    process: {
      ca: [
        { title: 'Mapa del procés', text: 'Dibuixem com treballa avui el teu equip i on es perd temps.' },
        { title: 'Prototip', text: 'Et mostrem les pantalles clau abans de programar.' },
        { title: 'Desenvolupament per fases', text: 'Primer el que més valor aporta. Cada fase es pot fer servir.' },
        { title: 'Formació i suport', text: 'Formem l’equip i mantenim l’eina dins de la quota.' },
      ],
      es: [
        { title: 'Mapa del proceso', text: 'Dibujamos cómo trabaja hoy tu equipo y dónde se pierde tiempo.' },
        { title: 'Prototipo', text: 'Te mostramos las pantallas clave antes de programar.' },
        { title: 'Desarrollo por fases', text: 'Primero lo que más valor aporta. Cada fase se puede usar.' },
        { title: 'Formación y soporte', text: 'Formamos al equipo y mantenemos la herramienta dentro de la cuota.' },
      ],
    },
    faqs: {
      ca: [
        { q: 'Quants usuaris inclou el CRM?', a: 'El pla de CRM inclou 3 usuaris. Cada usuari addicional té un cost mensual fix indicat a la pàgina de plans.' },
        { q: 'Les meves dades estan separades de les d’altres clients?', a: 'Sí. Cada projecte té els seus permisos per rols i polítiques d’accés a nivell de base de dades.' },
        { q: 'Com es calcula el preu del software a mida?', a: 'Partim de 149 €/mes sense IVA. El preu final depèn de l’abast i es concreta en una proposta personalitzada.' },
      ],
      es: [
        { q: '¿Cuántos usuarios incluye el CRM?', a: 'El plan de CRM incluye 3 usuarios. Cada usuario adicional tiene un coste mensual fijo indicado en la página de planes.' },
        { q: '¿Mis datos están separados de los de otros clientes?', a: 'Sí. Cada proyecto tiene sus permisos por roles y políticas de acceso a nivel de base de datos.' },
        { q: '¿Cómo se calcula el precio del software a medida?', a: 'Partimos de 149 €/mes sin IVA. El precio final depende del alcance y se concreta en una propuesta personalizada.' },
      ],
    },
  },
  {
    key: 'automation',
    slug: { ca: 'automatitzacions', es: 'automatizaciones' },
    productIds: ['automation'],
    name: { ca: 'Automatitzacions empresarials', es: 'Automatizaciones empresariales' },
    short: { ca: 'Automatització', es: 'Automatización' },
    headline: { ca: 'La feina repetitiva, que la faci el sistema.', es: 'El trabajo repetitivo, que lo haga el sistema.' },
    intro: {
      ca: 'Connectem formularis, correu, CRM, facturació i fulls de càlcul perquè les dades es moguin soles. Cada automatització té límits clars, monitoratge i alertes si alguna cosa falla.',
      es: 'Conectamos formularios, correo, CRM, facturación y hojas de cálculo para que los datos se muevan solos. Cada automatización tiene límites claros, monitorización y alertas si algo falla.',
    },
    seoTitle: { ca: 'Automatització de processos per a empreses', es: 'Automatización de procesos para empresas' },
    seoDescription: {
      ca: 'Fluxos d’automatització des de 29 €/mes sense IVA, amb fins a 2.000 execucions mensuals per flux, monitoratge i alertes.',
      es: 'Flujos de automatización desde 29 €/mes sin IVA, con hasta 2.000 ejecuciones mensuales por flujo, monitorización y alertas.',
    },
    builds: {
      ca: [
        { title: 'Captació de contactes', text: 'Cada formulari arriba al CRM, classificat i amb una resposta immediata.' },
        { title: 'Documents i pressupostos', text: 'Generació automàtica de PDF a partir de les dades del client.' },
        { title: 'Facturació i cobraments', text: 'Avisos de pagaments pendents i conciliació amb el teu sistema.' },
        { title: 'Informes', text: 'Resums setmanals al teu correu amb les dades que importen.' },
      ],
      es: [
        { title: 'Captación de contactos', text: 'Cada formulario llega al CRM, clasificado y con una respuesta inmediata.' },
        { title: 'Documentos y presupuestos', text: 'Generación automática de PDF a partir de los datos del cliente.' },
        { title: 'Facturación y cobros', text: 'Avisos de pagos pendientes y conciliación con tu sistema.' },
        { title: 'Informes', text: 'Resúmenes semanales en tu correo con los datos que importan.' },
      ],
    },
    process: {
      ca: [
        { title: 'Detecció', text: 'Identifiquem les tasques que es repeteixen i quant temps costen.' },
        { title: 'Disseny del flux', text: 'Definim disparadors, passos i què passa si alguna cosa falla.' },
        { title: 'Proves', text: 'L’executem amb dades de prova abans d’activar-lo.' },
        { title: 'Monitoratge', text: 'Revisem execucions i errors cada mes.' },
      ],
      es: [
        { title: 'Detección', text: 'Identificamos las tareas que se repiten y cuánto tiempo cuestan.' },
        { title: 'Diseño del flujo', text: 'Definimos disparadores, pasos y qué pasa si algo falla.' },
        { title: 'Pruebas', text: 'Lo ejecutamos con datos de prueba antes de activarlo.' },
        { title: 'Monitorización', text: 'Revisamos ejecuciones y errores cada mes.' },
      ],
    },
    faqs: {
      ca: [
        { q: 'Què és una execució?', a: 'Cada vegada que el flux s’activa i completa els seus passos. Cada flux inclou fins a 2.000 execucions al mes.' },
        { q: 'Què passa si supero el límit?', a: 'T’avisem abans i et proposem ampliar-lo. No hi ha càrrecs sorpresa.' },
      ],
      es: [
        { q: '¿Qué es una ejecución?', a: 'Cada vez que el flujo se activa y completa sus pasos. Cada flujo incluye hasta 2.000 ejecuciones al mes.' },
        { q: '¿Qué pasa si supero el límite?', a: 'Te avisamos antes y te proponemos ampliarlo. No hay cargos sorpresa.' },
      ],
    },
  },
  {
    key: 'ai',
    slug: { ca: 'agents-ia', es: 'agentes-ia' },
    productIds: ['ai-web-agent', 'ai-whatsapp-agent'],
    name: { ca: 'Agents d’intel·ligència artificial', es: 'Agentes de inteligencia artificial' },
    short: { ca: 'Agents IA', es: 'Agentes IA' },
    headline: { ca: 'Respondre, qualificar i agendar, també a les tres de la matinada.', es: 'Responder, cualificar y agendar, también a las tres de la madrugada.' },
    intro: {
      ca: 'Des de Lleida, per a empreses de Catalunya i de la resta d’Espanya: agents d’IA per a la teva web i WhatsApp IA per a empreses, entrenats amb la informació del teu negoci. Saben quan han de passar la conversa a una persona, i cada pla té un límit mensual de converses perquè el cost sigui previsible.',
      es: 'Desde Lleida, para empresas de Cataluña y del resto de España: agentes de IA para tu web y WhatsApp IA para empresas, entrenados con la información de tu negocio. Saben cuándo deben pasar la conversación a una persona, y cada plan tiene un límite mensual de conversaciones para que el coste sea previsible.',
    },
    seoTitle: { ca: 'Agència d’IA a Lleida: agents i WhatsApp IA', es: 'Agencia de IA en Lleida: agentes y WhatsApp IA' },
    seoDescription: {
      ca: 'Agència d’IA a Lleida: agent IA web des de 39 €/mes i WhatsApp IA per a empreses des de 59 €/mes, sense IVA. Converses limitades, traspàs humà i dades protegides.',
      es: 'Agencia de IA en Lleida: agente IA web desde 39 €/mes y WhatsApp IA para empresas desde 59 €/mes, sin IVA. Conversaciones limitadas, traspaso humano y datos protegidos.',
    },
    builds: {
      ca: [
        { title: 'Assistent comercial web', text: 'Respon dubtes, recomana serveis i registra el contacte al CRM.' },
        { title: 'Atenció per WhatsApp', text: 'Amb l’API oficial de WhatsApp Business i plantilles aprovades.' },
        { title: 'Recepcionista virtual', text: 'Filtra consultes, demana dades i proposa una cita.' },
        { title: 'Assistents interns', text: 'Respostes sobre els teus procediments i documents, només per al teu equip.' },
      ],
      es: [
        { title: 'Asistente comercial web', text: 'Responde dudas, recomienda servicios y registra el contacto en el CRM.' },
        { title: 'Atención por WhatsApp', text: 'Con la API oficial de WhatsApp Business y plantillas aprobadas.' },
        { title: 'Recepcionista virtual', text: 'Filtra consultas, pide datos y propone una cita.' },
        { title: 'Asistentes internos', text: 'Respuestas sobre tus procedimientos y documentos, solo para tu equipo.' },
      ],
    },
    process: {
      ca: [
        { title: 'Base de coneixement', text: 'Recollim la informació que l’agent pot fer servir i la que no.' },
        { title: 'Regles i límits', text: 'Definim què pot respondre, quan ha de derivar i quines dades demana.' },
        { title: 'Proves', text: 'El provem amb preguntes reals abans d’obrir-lo al públic.' },
        { title: 'Revisió mensual', text: 'Revisem converses i millorem les respostes.' },
      ],
      es: [
        { title: 'Base de conocimiento', text: 'Recogemos la información que el agente puede usar y la que no.' },
        { title: 'Reglas y límites', text: 'Definimos qué puede responder, cuándo debe derivar y qué datos pide.' },
        { title: 'Pruebas', text: 'Lo probamos con preguntas reales antes de abrirlo al público.' },
        { title: 'Revisión mensual', text: 'Revisamos conversaciones y mejoramos las respuestas.' },
      ],
    },
    faqs: {
      ca: [
        { q: 'Què és WhatsApp IA per a empreses?', a: 'És un agent d’intel·ligència artificial connectat a l’API oficial de WhatsApp Business que respon preguntes freqüents, recull les dades del client i proposa cita a qualsevol hora. Per iniciar converses fa servir plantilles aprovades per Meta i necessita el consentiment del client. Quan un cas ho demana, traspassa la conversa a una persona amb tot el context.' },
        { q: 'On sou?', a: 'L’estudi és a Lleida (Av. de les Garrigues, 21, local 1). Treballem amb empreses de Lleida i de la resta de Catalunya i Espanya.' },
        { q: 'L’agent pot inventar respostes?', a: 'Limitem l’agent a la informació que tu aproves i li indiquem que derivi a una persona quan no sap la resposta. Tot i això, revisem les converses cada mes.' },
        { q: 'Les tarifes de WhatsApp estan incloses?', a: 'No. Meta cobra les seves pròpies tarifes per conversa, que es facturen a part al cost.' },
        { q: 'Què passa amb la privadesa?', a: 'L’agent informa l’usuari, demana el consentiment quan cal i no fa servir les converses per a altres finalitats.' },
      ],
      es: [
        { q: '¿Qué es WhatsApp IA para empresas?', a: 'Es un agente de inteligencia artificial conectado a la API oficial de WhatsApp Business que responde preguntas frecuentes, recoge los datos del cliente y propone cita a cualquier hora. Para iniciar conversaciones usa plantillas aprobadas por Meta y necesita el consentimiento del cliente. Cuando un caso lo requiere, traspasa la conversación a una persona con todo el contexto.' },
        { q: '¿Dónde estáis?', a: 'El estudio está en Lleida (Av. de les Garrigues, 21, local 1). Trabajamos con empresas de Lleida y del resto de Cataluña y España.' },
        { q: '¿El agente puede inventar respuestas?', a: 'Limitamos al agente a la información que tú apruebas y le indicamos que derive a una persona cuando no sabe la respuesta. Aun así, revisamos las conversaciones cada mes.' },
        { q: '¿Las tarifas de WhatsApp están incluidas?', a: 'No. Meta cobra sus propias tarifas por conversación, que se facturan aparte al coste.' },
        { q: '¿Qué pasa con la privacidad?', a: 'El agente informa al usuario, pide el consentimiento cuando hace falta y no usa las conversaciones para otros fines.' },
      ],
    },
  },
];

export function serviceBySlug(slug: string, locale: Locale) {
  return services.find((s) => s.slug[locale] === slug);
}
