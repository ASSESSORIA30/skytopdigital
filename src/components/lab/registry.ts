import type { ComponentType } from 'react';
import type { Locale } from '@/i18n/routing';
import type { SolutionGroup } from '@/content/solutions';
import {
  AiAgentPreview,
  AutomationPreview,
  BookingsPreview,
  CrmPreview,
  DashboardPreview,
  DocumentAiPreview,
  PortalPreview,
  QuotePreview,
  ReceptionistPreview,
  ShopPreview,
  WebStudioPreview,
  WhatsappPreview,
  type PreviewProps,
} from './previews';

type L<T = string> = Record<Locale, T>;

export type DemoId =
  | 'web-studio' | 'crm' | 'dashboard' | 'ai-agent' | 'whatsapp' | 'receptionist'
  | 'automation' | 'shop' | 'bookings' | 'quote-builder' | 'portal' | 'document-ai';

export interface LabDemo {
  id: DemoId;
  /** Solution id in src/content/solutions.ts (sent to the configurator as ?s=). */
  solutionId: string;
  group: SolutionGroup;
  featured?: boolean;
  name: L;
  pitch: L;
  /** What the real solution does (3–4 bullets). */
  bullets: L<string[]>;
  Preview: ComponentType<PreviewProps>;
  /** Lazy import of the interactive demo (code-split per demo). */
  load: () => Promise<{ default: ComponentType }>;
}

/** Order matters: it drives the asymmetric gallery rhythm on /lab. */
export const labDemos: LabDemo[] = [
  {
    id: 'web-studio', solutionId: 'premium-web', group: 'web', featured: true,
    name: { ca: 'Estudi web en directe', es: 'Estudio web en directo' },
    pitch: { ca: 'Tria composició, paleta, tipografia i moviment, i mira com canvia una landing premium.', es: 'Elige composición, paleta, tipografía y movimiento, y mira cómo cambia una landing premium.' },
    bullets: {
      ca: ['Direcció d’art pròpia: cap plantilla, cada web es dissenya per a la teva marca.', 'Animacions i 3D que respecten el rendiment i el moviment reduït.', 'Català i castellà amb SEO tècnic i hreflang des del primer dia.', 'Editable per tu: textos, imatges i pàgines sense dependre de ningú.'],
      es: ['Dirección de arte propia: sin plantillas, cada web se diseña para tu marca.', 'Animaciones y 3D que respetan el rendimiento y el movimiento reducido.', 'Catalán y castellano con SEO técnico y hreflang desde el primer día.', 'Editable por ti: textos, imágenes y páginas sin depender de nadie.'],
    },
    Preview: WebStudioPreview,
    load: () => import('./demos/web-studio'),
  },
  {
    id: 'ai-agent', solutionId: 'ai-agents', group: 'ai', featured: true,
    name: { ca: 'Assistent web amb IA', es: 'Asistente web con IA' },
    pitch: { ca: 'Respon dubtes, proposa hora i passa la conversa a una persona quan cal.', es: 'Responde dudas, propone hora y pasa la conversación a una persona cuando hace falta.' },
    bullets: {
      ca: ['Entrenat amb la informació del teu negoci: serveis, horaris, preus i normes.', 'Qualifica el contacte i el desa al CRM amb un resum de la conversa.', 'Reserva cites al teu calendari real.', 'Traspàs a una persona de l’equip quan la consulta ho demana.'],
      es: ['Entrenado con la información de tu negocio: servicios, horarios, precios y normas.', 'Cualifica el contacto y lo guarda en el CRM con un resumen de la conversación.', 'Reserva citas en tu calendario real.', 'Traspaso a una persona del equipo cuando la consulta lo pide.'],
    },
    Preview: AiAgentPreview,
    load: () => import('./demos/ai-agent'),
  },
  {
    id: 'crm', solutionId: 'crm', group: 'software', featured: true,
    name: { ca: 'CRM amb pipeline', es: 'CRM con pipeline' },
    pitch: { ca: 'Arrossega oportunitats entre fases i mira com es recalculen els totals.', es: 'Arrastra oportunidades entre fases y mira cómo se recalculan los totales.' },
    bullets: {
      ca: ['Fases, camps i permisos adaptats a com ven el teu equip.', 'Historial de cada client: trucades, correus, pressupostos i tasques.', 'Pressupostos i factures generats des de l’oportunitat.', 'Connectat amb la web, WhatsApp i les automatitzacions.'],
      es: ['Fases, campos y permisos adaptados a cómo vende tu equipo.', 'Historial de cada cliente: llamadas, correos, presupuestos y tareas.', 'Presupuestos y facturas generados desde la oportunidad.', 'Conectado con la web, WhatsApp y las automatizaciones.'],
    },
    Preview: CrmPreview,
    load: () => import('./demos/crm'),
  },
  {
    id: 'whatsapp', solutionId: 'whatsapp-ai', group: 'ai',
    name: { ca: 'WhatsApp amb IA', es: 'WhatsApp con IA' },
    pitch: { ca: 'Condueix una conversa de WhatsApp Business atesa per un agent.', es: 'Conduce una conversación de WhatsApp Business atendida por un agente.' },
    bullets: {
      ca: ['Funciona amb l’API oficial de WhatsApp Business.', 'Envia catàleg, preus i enllaços de pagament o reserva.', 'Etiqueta i desa cada conversa al CRM.', 'Una persona de l’equip pot prendre el control en qualsevol moment.'],
      es: ['Funciona con la API oficial de WhatsApp Business.', 'Envía catálogo, precios y enlaces de pago o reserva.', 'Etiqueta y guarda cada conversación en el CRM.', 'Una persona del equipo puede tomar el control en cualquier momento.'],
    },
    Preview: WhatsappPreview,
    load: () => import('./demos/whatsapp'),
  },
  {
    id: 'bookings', solutionId: 'bookings', group: 'web',
    name: { ca: 'Reserves online', es: 'Reservas online' },
    pitch: { ca: 'Tria servei, dia i hora, i rep la confirmació al moment.', es: 'Elige servicio, día y hora, y recibe la confirmación al momento.' },
    bullets: {
      ca: ['Disponibilitat real sincronitzada amb el teu calendari.', 'Confirmació i recordatoris automàtics per correu o WhatsApp.', 'Pagament o paga i senyal opcional.', 'Panell per gestionar agenda, equip i serveis.'],
      es: ['Disponibilidad real sincronizada con tu calendario.', 'Confirmación y recordatorios automáticos por correo o WhatsApp.', 'Pago o señal opcional.', 'Panel para gestionar agenda, equipo y servicios.'],
    },
    Preview: BookingsPreview,
    load: () => import('./demos/bookings'),
  },
  {
    id: 'quote-builder', solutionId: 'smart-quotes', group: 'software',
    name: { ca: 'Pressupost intel·ligent', es: 'Presupuesto inteligente' },
    pitch: { ca: 'Un configurador per a una empresa de reformes fictícia, amb total en directe.', es: 'Un configurador para una empresa de reformas ficticia, con total en directo.' },
    bullets: {
      ca: ['Les teves tarifes i regles de càlcul, sempre calculades al servidor.', 'El client rep un pressupost orientatiu al moment.', 'Tu reps el contacte qualificat amb totes les opcions triades.', 'Exporta a PDF i connecta amb el CRM.'],
      es: ['Tus tarifas y reglas de cálculo, siempre calculadas en el servidor.', 'El cliente recibe un presupuesto orientativo al momento.', 'Tú recibes el contacto cualificado con todas las opciones elegidas.', 'Exporta a PDF y conecta con el CRM.'],
    },
    Preview: QuotePreview,
    load: () => import('./demos/quote-builder'),
  },
  {
    id: 'automation', solutionId: 'automations', group: 'software', featured: true,
    name: { ca: 'Flux d’automatització', es: 'Flujo de automatización' },
    pitch: { ca: 'Activa o desactiva passos, prem Executa i segueix les dades node a node.', es: 'Activa o desactiva pasos, pulsa Ejecutar y sigue los datos nodo a nodo.' },
    bullets: {
      ca: ['Connecta formularis, CRM, correu, WhatsApp, facturació i fulls de càlcul.', 'Regles i IA per classificar, resumir i decidir el següent pas.', 'Registre de cada execució i avisos si alguna cosa falla.', 'Menys feina repetitiva i cap contacte oblidat.'],
      es: ['Conecta formularios, CRM, correo, WhatsApp, facturación y hojas de cálculo.', 'Reglas e IA para clasificar, resumir y decidir el siguiente paso.', 'Registro de cada ejecución y avisos si algo falla.', 'Menos trabajo repetitivo y ningún contacto olvidado.'],
    },
    Preview: AutomationPreview,
    load: () => import('./demos/automation'),
  },
  {
    id: 'receptionist', solutionId: 'virtual-receptionist', group: 'ai',
    name: { ca: 'Recepcionista virtual', es: 'Recepcionista virtual' },
    pitch: { ca: 'Simula una trucada: transcripció en directe, intenció detectada i cita proposada.', es: 'Simula una llamada: transcripción en directo, intención detectada y cita propuesta.' },
    bullets: {
      ca: ['Atén trucades a qualsevol hora amb veu natural.', 'Entén què vol el client i consulta la teva agenda.', 'Proposa, canvia o anul·la cites i ho confirma per SMS o WhatsApp.', 'Deriva a l’equip les trucades que ho necessiten, amb resum.'],
      es: ['Atiende llamadas a cualquier hora con voz natural.', 'Entiende qué quiere el cliente y consulta tu agenda.', 'Propone, cambia o anula citas y lo confirma por SMS o WhatsApp.', 'Deriva al equipo las llamadas que lo necesitan, con resumen.'],
    },
    Preview: ReceptionistPreview,
    load: () => import('./demos/receptionist'),
  },
  {
    id: 'dashboard', solutionId: 'dashboards', group: 'software',
    name: { ca: 'Dashboard de negoci', es: 'Dashboard de negocio' },
    pitch: { ca: 'Filtra per període i canal i mira com responen gràfics i indicadors.', es: 'Filtra por período y canal y mira cómo responden gráficos e indicadores.' },
    bullets: {
      ca: ['Uneix web, CRM, vendes i campanyes en un sol lloc.', 'Indicadors pensats per a les decisions del teu negoci.', 'Actualització automàtica i accés per rols.', 'Alertes quan una xifra surt del normal.'],
      es: ['Une web, CRM, ventas y campañas en un solo lugar.', 'Indicadores pensados para las decisiones de tu negocio.', 'Actualización automática y acceso por roles.', 'Alertas cuando una cifra sale de lo normal.'],
    },
    Preview: DashboardPreview,
    load: () => import('./demos/dashboard'),
  },
  {
    id: 'portal', solutionId: 'client-portals', group: 'software',
    name: { ca: 'Portal de clients', es: 'Portal de clientes' },
    pitch: { ca: 'Progrés del projecte, factures, tiquets i fitxers en un espai privat.', es: 'Progreso del proyecto, facturas, tickets y archivos en un espacio privado.' },
    bullets: {
      ca: ['Accés segur per a cada client, sense contrasenyes compartides.', 'Factures, documents i signatures en un sol lloc.', 'Tiquets de suport amb seguiment i avisos.', 'Integrat amb el teu CRM i la teva facturació.'],
      es: ['Acceso seguro para cada cliente, sin contraseñas compartidas.', 'Facturas, documentos y firmas en un solo lugar.', 'Tickets de soporte con seguimiento y avisos.', 'Integrado con tu CRM y tu facturación.'],
    },
    Preview: PortalPreview,
    load: () => import('./demos/portal'),
  },
  {
    id: 'shop', solutionId: 'online-store', group: 'web',
    name: { ca: 'Botiga online', es: 'Tienda online' },
    pitch: { ca: 'Catàleg, cistella i un checkout de demostració on no es cobra res.', es: 'Catálogo, carrito y un checkout de demostración donde no se cobra nada.' },
    bullets: {
      ca: ['Catàleg, variants i estoc gestionats des d’un panell senzill.', 'Pagament segur amb targeta, Bizum o transferència.', 'Enviaments, factures i correus automàtics.', 'Connectada amb la teva gestió i el CRM.'],
      es: ['Catálogo, variantes y stock gestionados desde un panel sencillo.', 'Pago seguro con tarjeta, Bizum o transferencia.', 'Envíos, facturas y correos automáticos.', 'Conectada con tu gestión y el CRM.'],
    },
    Preview: ShopPreview,
    load: () => import('./demos/shop'),
  },
  {
    id: 'document-ai', solutionId: 'document-ai', group: 'ai',
    name: { ca: 'Lectura de documents amb IA', es: 'Lectura de documentos con IA' },
    pitch: { ca: 'Tria una factura, un contracte o un albarà i mira com se n’extreuen les dades.', es: 'Elige una factura, un contrato o un albarán y mira cómo se extraen los datos.' },
    bullets: {
      ca: ['Llegeix PDF, fotos i correus amb documents adjunts.', 'Extreu camps clau i els valida abans de desar-los.', 'Classifica i envia cada document al lloc correcte.', 'Revisió humana per als casos dubtosos.'],
      es: ['Lee PDF, fotos y correos con documentos adjuntos.', 'Extrae campos clave y los valida antes de guardarlos.', 'Clasifica y envía cada documento al lugar correcto.', 'Revisión humana para los casos dudosos.'],
    },
    Preview: DocumentAiPreview,
    load: () => import('./demos/document-ai'),
  },
];

export const demoIds = labDemos.map((d) => d.id);
export const demoById = (id: string) => labDemos.find((d) => d.id === id);
