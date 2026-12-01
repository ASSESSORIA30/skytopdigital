import type { Locale } from '@/i18n/routing';

export const insightCategories = ['web-design', 'ai', 'automation', 'crm-software', 'seo', 'digital-transformation'] as const;
export type InsightCategory = (typeof insightCategories)[number];

export const categoryLabels: Record<InsightCategory, Record<Locale, string>> = {
  'web-design': { ca: 'Disseny web', es: 'Diseño web' },
  ai: { ca: 'Intel·ligència artificial', es: 'Inteligencia artificial' },
  automation: { ca: 'Automatització empresarial', es: 'Automatización empresarial' },
  'crm-software': { ca: 'CRM i software', es: 'CRM y software' },
  seo: { ca: 'SEO i posicionament', es: 'SEO y posicionamiento' },
  'digital-transformation': { ca: 'Transformació digital', es: 'Transformación digital' },
};

export interface InsightPost {
  translationGroup: string;
  locale: Locale;
  slug: string;
  category: InsightCategory;
  title: string;
  excerpt: string;
  /** Markdown subset: paragraphs, ## headings, - lists, **bold**. */
  body: string;
  publishedAt: string;
  updatedAt?: string;
  seoTitle?: string;
  seoDescription?: string;
}

/** Starter articles written by the team. Posts published from the CMS (Supabase) are merged in. */
export const staticPosts: InsightPost[] = [
  {
    translationGroup: 'web-subscription',
    locale: 'ca',
    slug: 'web-per-subscripcio-o-pagament-unic',
    category: 'web-design',
    title: 'Web per subscripció o pagament únic: què et convé?',
    excerpt: 'Una comparació honesta dels dos models perquè decideixis amb números i no amb intuïcions.',
    publishedAt: '2026-12-01',
    body: `Quan una empresa encarrega una web, normalment rep dues propostes: pagar el projecte d’entrada o pagar una quota mensual. Totes dues opcions poden ser bones. La diferència és qui assumeix el manteniment i com es reparteix el cost en el temps.

## Què inclou realment una web

Una web no s’acaba el dia que es publica. Necessita allotjament, certificat SSL, còpies de seguretat, actualitzacions de seguretat, petits canvis de contingut i, de tant en tant, una millora més gran. Amb el pagament únic, aquestes feines acostumen a anar a part. Amb una subscripció, s’inclouen a la quota amb uns límits definits.

## Quan té sentit el pagament únic

- Tens un equip intern que pot mantenir la web.
- Vols ser propietari de tot el codi des del primer dia i gestionar-ne l’allotjament.
- Preveus pocs canvis durant anys.

## Quan té sentit la subscripció

- Prefereixes no fer una inversió inicial gran.
- Vols que algú s’encarregui de la seguretat, les actualitzacions i els canvis cada mes.
- La web és una eina comercial viva: campanyes, nous serveis, nous continguts.

## Què has de mirar en qualsevol proposta

- **Permanència**: quants mesos et comprometes i què passa en acabar.
- **Límits**: quantes hores de canvis inclou cada mes i si s’acumulen.
- **Propietat**: de qui és el contingut, el domini i el codi.
- **Sortida**: com es fa el traspàs si un dia vols canviar de proveïdor.

A SkyTopDigital els plans web tenen una permanència de 24 mesos, no tenen quota d’alta i inclouen d’1 a 4 hores de canvis al mes segons el pla. Tot ho detallem a les condicions de subscripció abans de signar.`,
  },
  {
    translationGroup: 'web-subscription',
    locale: 'es',
    slug: 'web-por-suscripcion-o-pago-unico',
    category: 'web-design',
    title: 'Web por suscripción o pago único: ¿qué te conviene?',
    excerpt: 'Una comparación honesta de los dos modelos para que decidas con números y no con intuiciones.',
    publishedAt: '2026-12-01',
    body: `Cuando una empresa encarga una web, normalmente recibe dos propuestas: pagar el proyecto de entrada o pagar una cuota mensual. Las dos opciones pueden ser buenas. La diferencia es quién asume el mantenimiento y cómo se reparte el coste en el tiempo.

## Qué incluye realmente una web

Una web no se acaba el día que se publica. Necesita alojamiento, certificado SSL, copias de seguridad, actualizaciones de seguridad, pequeños cambios de contenido y, de vez en cuando, una mejora más grande. Con el pago único, estas tareas suelen ir aparte. Con una suscripción, se incluyen en la cuota con unos límites definidos.

## Cuándo tiene sentido el pago único

- Tienes un equipo interno que puede mantener la web.
- Quieres ser propietario de todo el código desde el primer día y gestionar su alojamiento.
- Prevés pocos cambios durante años.

## Cuándo tiene sentido la suscripción

- Prefieres no hacer una inversión inicial grande.
- Quieres que alguien se encargue de la seguridad, las actualizaciones y los cambios cada mes.
- La web es una herramienta comercial viva: campañas, nuevos servicios, nuevos contenidos.

## Qué debes mirar en cualquier propuesta

- **Permanencia**: cuántos meses te comprometes y qué pasa al terminar.
- **Límites**: cuántas horas de cambios incluye cada mes y si se acumulan.
- **Propiedad**: de quién es el contenido, el dominio y el código.
- **Salida**: cómo se hace el traspaso si un día quieres cambiar de proveedor.

En SkyTopDigital los planes web tienen una permanencia de 24 meses, no tienen cuota de alta e incluyen de 1 a 4 horas de cambios al mes según el plan. Todo lo detallamos en las condiciones de suscripción antes de firmar.`,
  },
  {
    translationGroup: 'ai-agents-limits',
    locale: 'ca',
    slug: 'agents-ia-whatsapp-que-poden-fer',
    category: 'ai',
    title: 'Agents d’IA per WhatsApp: què poden fer i què no',
    excerpt: 'Abans de posar un agent a atendre clients, convé saber on aporta valor i on cal una persona.',
    publishedAt: '2026-12-01',
    body: `Un agent d’intel·ligència artificial pot respondre preguntes freqüents, demanar dades a un client potencial i proposar una cita a qualsevol hora. Però no és màgia, i configurar-lo bé és la diferència entre una bona atenció i una mala experiència.

## On aporta valor

- Respondre preguntes que es repeteixen: horaris, serveis, preus públics, documentació necessària.
- Recollir les dades d’un client potencial abans de passar-lo a l’equip comercial.
- Fer el primer filtre fora d’horari i deixar la conversa preparada per a l’endemà.

## On cal una persona

- Negociar condicions o preus no publicats.
- Gestionar queixes o situacions delicades.
- Qualsevol decisió amb conseqüències legals o econòmiques.

Un bon agent sap reconèixer aquests casos i **traspassa la conversa** a una persona amb tot el context.

## Requisits de WhatsApp Business

Per fer-ho bé cal l’API oficial de WhatsApp Business, plantilles de missatge aprovades per Meta per iniciar converses i el consentiment del client per comunicar-se per aquest canal. Meta cobra les seves pròpies tarifes per conversa, a part del servei.

## Com controlar el cost

Fixa un límit mensual de converses i revisa cada mes les converses en què l’agent no ha sabut respondre. Aquesta revisió és la que fa que l’agent millori de veritat.`,
  },
  {
    translationGroup: 'ai-agents-limits',
    locale: 'es',
    slug: 'agentes-ia-whatsapp-que-pueden-hacer',
    category: 'ai',
    title: 'Agentes de IA para WhatsApp: qué pueden hacer y qué no',
    excerpt: 'Antes de poner un agente a atender clientes, conviene saber dónde aporta valor y dónde hace falta una persona.',
    publishedAt: '2026-12-01',
    body: `Un agente de inteligencia artificial puede responder preguntas frecuentes, pedir datos a un cliente potencial y proponer una cita a cualquier hora. Pero no es magia, y configurarlo bien es la diferencia entre una buena atención y una mala experiencia.

## Dónde aporta valor

- Responder preguntas que se repiten: horarios, servicios, precios públicos, documentación necesaria.
- Recoger los datos de un cliente potencial antes de pasarlo al equipo comercial.
- Hacer el primer filtro fuera de horario y dejar la conversación preparada para el día siguiente.

## Dónde hace falta una persona

- Negociar condiciones o precios no publicados.
- Gestionar quejas o situaciones delicadas.
- Cualquier decisión con consecuencias legales o económicas.

Un buen agente sabe reconocer estos casos y **traspasa la conversación** a una persona con todo el contexto.

## Requisitos de WhatsApp Business

Para hacerlo bien hace falta la API oficial de WhatsApp Business, plantillas de mensaje aprobadas por Meta para iniciar conversaciones y el consentimiento del cliente para comunicarse por este canal. Meta cobra sus propias tarifas por conversación, aparte del servicio.

## Cómo controlar el coste

Fija un límite mensual de conversaciones y revisa cada mes las conversaciones en las que el agente no ha sabido responder. Esta revisión es la que hace que el agente mejore de verdad.`,
  },
];
