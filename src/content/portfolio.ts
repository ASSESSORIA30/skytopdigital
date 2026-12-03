import type { Locale } from '@/i18n/routing';
import mediaManifest from './portfolio-media.json';

type L<T = string> = Record<Locale, T>;

/**
 * Portfolio, in the approved order. RULES: only real material provided by the owner (covers,
 * screenshots, videos). No generated interfaces, no invented results, no personal data.
 *
 * Media is produced by `npm run media:build` (scripts/process-media.mjs) from the originals in
 * `media-src/<slug>/` and recorded in `portfolio-media.json`. A project is shown publicly only
 * once it has at least a real cover.
 */
export interface MediaVideo { webm?: string; mp4?: string; poster: string; width: number; height: number }
export interface ProjectMedia {
  cover?: { src: string; width: number; height: number; blur?: string };
  desktop?: MediaVideo;
  mobile?: MediaVideo;
  gallery?: { src: string; width: number; height: number; alt: L }[];
}

export interface Project {
  slug: string;
  name: string;
  kind: L;
  /** Short commercial description. Describes the work, never results we cannot prove. */
  summary: L;
  /** What we did, for the case page. */
  scope: L<string[]>;
  url?: string;
  /** Full case study, when the project has one. Describes what can be seen; never unmeasured results. */
  caseStudy?: CaseStudy;
}

export interface CaseStudy {
  /** Date of the captures and recordings of the live site (ISO). */
  capturedAt?: string;
  /** 'app' for software shown from its own interface (not a public website); changes the page wording. */
  medium?: 'web' | 'app';
  /** What the project is and what we did, in two or three sentences. */
  intro: L;
  /** Parts of the live project the visitor can see; `gallery` points to a gallery image. */
  visible: { title: L; text: L; gallery?: number; video?: 'desktop' | 'mobile' }[];
  /** Honest notes about the material (e.g. conceptual images on the client's site). */
  notes: L<string[]>;
}

export const projects: Project[] = [
  {
    slug: 'modulardom',
    name: 'ModularDom',
    kind: { ca: 'Web premium', es: 'Web premium' },
    summary: {
      ca: 'Una experiència digital que transforma la manera de descobrir, personalitzar i pressupostar habitatges industrialitzats.',
      es: 'Una experiencia digital que transforma la manera de descubrir, personalizar y presupuestar viviendas industrializadas.',
    },
    scope: { ca: ['Direcció d’art', 'Disseny i desenvolupament web', 'Configurador i pressupost'], es: ['Dirección de arte', 'Diseño y desarrollo web', 'Configurador y presupuesto'] },
    url: 'https://www.modulardom.com',
    caseStudy: {
      capturedAt: '2026-12-03',
      intro: {
        ca: 'ModularDom construeix cases industrialitzades a mida. Vam fer la direcció d’art, el disseny i el desenvolupament d’una web que funciona com una visita: entres a la casa amb el scroll, tries com la vols i en veus el pressupost orientatiu al moment, sense registrar-te.',
        es: 'ModularDom construye casas industrializadas a medida. Hicimos la dirección de arte, el diseño y el desarrollo de una web que funciona como una visita: entras en la casa con el scroll, eliges cómo la quieres y ves su presupuesto orientativo al momento, sin registrarte.',
      },
      visible: [
        {
          title: { ca: 'Entrar a la casa', es: 'Entrar en la casa' },
          text: {
            ca: 'La portada és un recorregut amb el scroll: de l’exterior a l’entrada, l’interior i la cuina. El text canvia a cada espai i una guia lateral indica on ets.',
            es: 'La portada es un recorrido con el scroll: del exterior a la entrada, el interior y la cocina. El texto cambia en cada espacio y una guía lateral indica dónde estás.',
          },
          video: 'desktop',
        },
        {
          title: { ca: 'Configurador amb pressupost', es: 'Configurador con presupuesto' },
          text: {
            ca: 'Superfície, plantes, volumetria, coberta, interior i equipament. El total orientatiu s’actualitza amb cada tria i es pot descarregar.',
            es: 'Superficie, plantas, volumetría, cubierta, interior y equipamiento. El total orientativo se actualiza con cada elección y se puede descargar.',
          },
          gallery: 0,
        },
        {
          title: { ca: 'Una casa, capa a capa', es: 'Una casa, capa a capa' },
          text: {
            ca: 'Els dos sistemes constructius es desmunten en 3D capa per capa: acabats, coberta, aïllaments, tancaments, instal·lacions, estructura i fonamentació.',
            es: 'Los dos sistemas constructivos se desmontan en 3D capa a capa: acabados, cubierta, aislamientos, cerramientos, instalaciones, estructura y cimentación.',
          },
          gallery: 1,
        },
        {
          title: { ca: 'Qualitats i acabats', es: 'Calidades y acabados' },
          text: {
            ca: 'Fustes, pedra, paviments, revestiments, fusteria i acabats interiors, presentats amb mostres.',
            es: 'Maderas, piedra, pavimentos, revestimientos, carpintería y acabados interiores, presentados con muestras.',
          },
          gallery: 2,
        },
        {
          title: { ca: 'El procés, pas a pas', es: 'El proceso, paso a paso' },
          text: {
            ca: 'Sis passos, de la primera conversa a les claus, explicats amb dibuix tècnic.',
            es: 'Seis pasos, de la primera conversación a las llaves, explicados con dibujo técnico.',
          },
          gallery: 3,
        },
        {
          title: { ca: 'En el mòbil', es: 'En el móvil' },
          text: {
            ca: 'El recorregut s’adapta a la pantalla vertical i les dues accions principals, «Configura la teva casa» i «Contacte», queden sempre a mà a la part inferior.',
            es: 'El recorrido se adapta a la pantalla vertical y las dos acciones principales, «Configura tu casa» y «Contacto», quedan siempre a mano en la parte inferior.',
          },
          video: 'mobile',
        },
      ],
      notes: {
        ca: ['Captures i gravacions de www.modulardom.com fetes el 3 de desembre de 2026.', 'Les cases que mostra la web són visualitzacions conceptuals, tal com indica el mateix lloc.'],
        es: ['Capturas y grabaciones de www.modulardom.com realizadas el 3 de diciembre de 2026.', 'Las casas que muestra la web son visualizaciones conceptuales, tal como indica el propio sitio.'],
      },
    },
  },
  {
    slug: 'crm-assessoria',
    name: 'CRM Assessoria',
    kind: { ca: 'Software a mida', es: 'Software a medida' },
    summary: {
      ca: 'Una plataforma empresarial a mida que centralitza clients, contractes, comissions, comparatives energètiques i renovacions automatitzades.',
      es: 'Una plataforma empresarial a medida que centraliza clientes, contratos, comisiones, comparativas energéticas y renovaciones automatizadas.',
    },
    scope: { ca: ['Mapa de processos', 'Disseny d’interfície', 'Desenvolupament a mida'], es: ['Mapa de procesos', 'Diseño de interfaz', 'Desarrollo a medida'] },
    caseStudy: {
      capturedAt: '2026-12-03',
      medium: 'app',
      intro: {
        ca: 'Centralitzem la gestió de clients, contractes i renovacions en un mateix espai. Cada equip pot seguir les seves tasques i consultar l’historial del client.',
        es: 'Centralizamos la gestión de clientes, contratos y renovaciones en un mismo espacio. Cada equipo puede seguir sus tareas y consultar el historial del cliente.',
      },
      visible: [
        {
          title: { ca: 'Contractes i renovacions', es: 'Contratos y renovaciones' },
          text: {
            ca: 'Seguiment de venciments, assignació de responsables i revisió de les propostes. A la gravació, un contracte passa a «Renovats» amb el nou venciment.',
            es: 'Seguimiento de vencimientos, asignación de responsables y revisión de las propuestas. En la grabación, un contrato pasa a «Renovados» con el nuevo vencimiento.',
          },
          video: 'desktop',
        },
        {
          title: { ca: 'Calendari de venciments', es: 'Calendario de vencimientos' },
          text: {
            ca: 'Els venciments del mes en un calendari, amb les renovacions previstes i els contractes vençuts.',
            es: 'Los vencimientos del mes en un calendario, con las renovaciones previstas y los contratos vencidos.',
          },
          gallery: 0,
        },
        {
          title: { ca: 'Pla del dia', es: 'Plan del día' },
          text: {
            ca: 'Les renovacions més properes ordenades per prioritat, amb accés directe per trucar o escriure al client.',
            es: 'Las renovaciones más próximas ordenadas por prioridad, con acceso directo para llamar o escribir al cliente.',
          },
          gallery: 1,
        },
        {
          title: { ca: 'Estadístiques de renovacions', es: 'Estadísticas de renovaciones' },
          text: {
            ca: 'Renovacions, pendents i perdudes per comercial, amb els motius de rebuig.',
            es: 'Renovaciones, pendientes y perdidas por comercial, con los motivos de rechazo.',
          },
          gallery: 2,
        },
      ],
      notes: {
        ca: [
          'Captures i gravació del 3 de desembre de 2026, fetes amb la interfície real del CRM en mode local i amb dades inventades.',
          'Les xifres que s’hi veuen surten d’aquestes dades de prova; no són resultats de l’assessoria.',
        ],
        es: [
          'Capturas y grabación del 3 de diciembre de 2026, hechas con la interfaz real del CRM en modo local y con datos inventados.',
          'Las cifras que se ven salen de estos datos de prueba; no son resultados de la asesoría.',
        ],
      },
    },
  },
  {
    slug: 'whatsapp-ia',
    name: 'WhatsApp IA',
    kind: { ca: 'Intel·ligència artificial', es: 'Inteligencia artificial' },
    summary: {
      ca: 'Un assessor energètic intel·ligent dissenyat per analitzar factures i oferir alternatives d’estalvi directament des de WhatsApp.',
      es: 'Un asesor energético inteligente diseñado para analizar facturas y ofrecer alternativas de ahorro directamente desde WhatsApp.',
    },
    scope: { ca: ['Agent conversacional', 'Lectura de factures', 'Integració amb WhatsApp Business'], es: ['Agente conversacional', 'Lectura de facturas', 'Integración con WhatsApp Business'] },
    caseStudy: {
      "intro": {
        "ca": "Hem integrat la lectura de factures amb WhatsApp Business perquè el client pugui iniciar una consulta energètica des del xat.",
        "es": "Hemos integrado la lectura de facturas con WhatsApp Business para que el cliente pueda iniciar una consulta energética desde el chat."
      },
      "visible": [
        {
          "title": {
            "ca": "Factura des del xat",
            "es": "Factura desde el chat"
          },
          "text": {
            "ca": "El client adjunta la factura a la conversa i l’assistent en recull les dades per a l’anàlisi.",
            "es": "El cliente adjunta la factura a la conversación y el asistente recoge sus datos para el análisis."
          }
        }
      ],
      "notes": {
        "ca": [],
        "es": []
      }
    },
  },
  {
    slug: 'savenergy-ia',
    name: 'SavEnergy IA',
    kind: { ca: 'Intel·ligència artificial', es: 'Inteligencia artificial' },
    summary: {
      ca: 'Intel·ligència artificial aplicada a l’energia. Analitza factures, compara tarifes i identifica oportunitats d’estalvi.',
      es: 'Inteligencia artificial aplicada a la energía. Analiza facturas, compara tarifas e identifica oportunidades de ahorro.',
    },
    scope: { ca: ['Disseny de producte', 'Integració d’IA', 'Comparador de tarifes'], es: ['Diseño de producto', 'Integración de IA', 'Comparador de tarifas'] },
    caseStudy: {
      "intro": {
        "ca": "SavEnergy IA extreu les dades d’una factura energètica i les utilitza per calcular una comparativa de tarifes.",
        "es": "SavEnergy IA extrae los datos de una factura energética y los utiliza para calcular una comparativa de tarifas."
      },
      "visible": [
        {
          "title": {
            "ca": "Comparar amb les dades de la factura",
            "es": "Comparar con los datos de la factura"
          },
          "text": {
            "ca": "La comparativa utilitza les dades de la factura i les tarifes disponibles per estimar la diferència de cost.",
            "es": "La comparativa utiliza los datos de la factura y las tarifas disponibles para estimar la diferencia de coste."
          }
        }
      ],
      "notes": {
        "ca": [],
        "es": []
      }
    },
  },
  {
    slug: 'assessoria-3-0',
    name: 'Web Assessoria 3.0',
    kind: { ca: 'Web premium', es: 'Web premium' },
    summary: {
      ca: 'Una plataforma comercial que combina assessorament energètic, captació de clients i eines intel·ligents.',
      es: 'Una plataforma comercial que combina asesoramiento energético, captación de clientes y herramientas inteligentes.',
    },
    scope: { ca: ['Disseny i desenvolupament web', 'Captació de clients', 'Eines intel·ligents'], es: ['Diseño y desarrollo web', 'Captación de clientes', 'Herramientas inteligentes'] },
    url: 'https://www.assessoria30.com',
    caseStudy: {
      "intro": {
        "ca": "Vam dissenyar i desenvolupar una web bilingüe que presenta els serveis d’Assessoria 3.0 i guia els visitants cap a l’anàlisi de la factura i el contacte amb l’equip.",
        "es": "Diseñamos y desarrollamos una web bilingüe que presenta los servicios de Assessoria 3.0 y guía a los visitantes hacia el análisis de la factura y el contacto con el equipo."
      },
      "visible": [
        {
          "title": {
            "ca": "De la portada a l’anàlisi",
            "es": "De la portada al análisis"
          },
          "text": {
            "ca": "La gravació mostra com el scroll presenta el missatge principal i introdueix el pas de presentar la factura.",
            "es": "La grabación muestra cómo el scroll presenta el mensaje principal e introduce el paso de presentar la factura."
          },
          "video": "desktop"
        }
      ],
      "notes": {
        "ca": [
          "La fitxa mostra captures reals i una gravació d’escriptori de la web."
        ],
        "es": [
          "La ficha muestra capturas reales y una grabación de escritorio de la web."
        ]
      }
    },
  },
];

const manifest = mediaManifest as Record<string, ProjectMedia>;

export const mediaFor = (slug: string): ProjectMedia => manifest[slug] ?? {};

/** Projects with real media, in the approved order. */
export const publishedProjects = () => projects.filter((p) => Boolean(mediaFor(p.slug).cover));
export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);
