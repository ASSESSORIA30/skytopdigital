import type { Locale } from '@/i18n/routing';

type L<T = string> = Record<Locale, T>;

/**
 * Commercial catalog of SOLUTIONS (what the visitor wants) mapped to PRODUCTS (what we bill, in the
 * pricing catalog). Prices never live here: they always come from the catalog + pricing engine.
 *
 * `preselect` is what the configurator receives from "Vull una solució com aquesta" (?s=<id>).
 * `demo` is the SkyTop Lab demo that showcases the solution (if any).
 */
export type SolutionGroup = 'web' | 'software' | 'ai' | 'growth';

export interface Solution {
  id: string;
  group: SolutionGroup;
  /** Main service page (services.ts key) this solution belongs to. */
  service: 'web' | 'crm' | 'automation' | 'ai';
  name: L;
  pitch: L;
  /** Catalog products added to the configurator when this solution is chosen. */
  preselect: { productId: string; units?: Record<string, number> }[];
  demo?: string;
  featured?: boolean;
}

export const solutionGroups: Record<SolutionGroup, L> = {
  web: { ca: 'Webs i comerç', es: 'Webs y comercio' },
  software: { ca: 'Software a mida', es: 'Software a medida' },
  ai: { ca: 'Intel·ligència artificial', es: 'Inteligencia artificial' },
  growth: { ca: 'Creixement', es: 'Crecimiento' },
};

export const solutions: Solution[] = [
  {
    id: 'premium-web', group: 'web', service: 'web', featured: true, demo: 'web-studio',
    name: { ca: 'Webs premium i experiències 3D', es: 'Webs premium y experiencias 3D' },
    pitch: { ca: 'Direcció d’art, moviment i 3D amb rendiment de primer nivell.', es: 'Dirección de arte, movimiento y 3D con rendimiento de primer nivel.' },
    preselect: [{ productId: 'web-signature' }],
  },
  {
    id: 'online-store', group: 'web', service: 'web', demo: 'shop',
    name: { ca: 'Botigues online', es: 'Tiendas online' },
    pitch: { ca: 'Catàleg, cistella i pagament segur, integrats amb la teva gestió.', es: 'Catálogo, carrito y pago seguro, integrados con tu gestión.' },
    preselect: [{ productId: 'web-premium' }, { productId: 'addon-shop' }],
  },
  {
    id: 'crm', group: 'software', service: 'crm', featured: true, demo: 'crm',
    name: { ca: 'CRM personalitzats', es: 'CRM personalizados' },
    pitch: { ca: 'Clients, oportunitats i pressupostos adaptats al teu procés.', es: 'Clientes, oportunidades y presupuestos adaptados a tu proceso.' },
    preselect: [{ productId: 'crm' }],
  },
  {
    id: 'business-software', group: 'software', service: 'crm',
    name: { ca: 'Software i aplicacions empresarials', es: 'Software y aplicaciones empresariales' },
    pitch: { ca: 'Eines internes fetes per a com treballa el teu equip.', es: 'Herramientas internas hechas para cómo trabaja tu equipo.' },
    preselect: [{ productId: 'software' }],
  },
  {
    id: 'dashboards', group: 'software', service: 'crm', demo: 'dashboard',
    name: { ca: 'Dashboards interactius', es: 'Dashboards interactivos' },
    pitch: { ca: 'Les dades del negoci, clares i a temps real.', es: 'Los datos del negocio, claros y en tiempo real.' },
    preselect: [{ productId: 'software' }],
  },
  {
    id: 'client-portals', group: 'software', service: 'crm', demo: 'portal',
    name: { ca: 'Portals privats', es: 'Portales privados' },
    pitch: { ca: 'Un espai segur on els teus clients consulten, pugen i signen.', es: 'Un espacio seguro donde tus clientes consultan, suben y firman.' },
    preselect: [{ productId: 'software' }],
  },
  {
    id: 'automations', group: 'software', service: 'automation', featured: true, demo: 'automation',
    name: { ca: 'Automatitzacions empresarials', es: 'Automatizaciones empresariales' },
    pitch: { ca: 'Fluxos que connecten eines i eliminen feina repetitiva.', es: 'Flujos que conectan herramientas y eliminan trabajo repetitivo.' },
    preselect: [{ productId: 'automation', units: { workflows: 2 } }],
  },
  {
    id: 'ai-agents', group: 'ai', service: 'ai', featured: true, demo: 'ai-agent',
    name: { ca: 'Agents d’intel·ligència artificial', es: 'Agentes de inteligencia artificial' },
    pitch: { ca: 'Responen, qualifiquen i agenden a qualsevol hora.', es: 'Responden, cualifican y agendan a cualquier hora.' },
    preselect: [{ productId: 'ai-web-agent' }],
  },
  {
    id: 'whatsapp-ai', group: 'ai', service: 'ai', demo: 'whatsapp',
    name: { ca: 'WhatsApp IA', es: 'WhatsApp IA' },
    pitch: { ca: 'Atenció automàtica per WhatsApp Business, amb traspàs humà.', es: 'Atención automática por WhatsApp Business, con traspaso humano.' },
    preselect: [{ productId: 'ai-whatsapp-agent' }],
  },
  {
    id: 'virtual-receptionist', group: 'ai', service: 'ai', demo: 'receptionist',
    name: { ca: 'Recepcionistes virtuals', es: 'Recepcionistas virtuales' },
    pitch: { ca: 'Atén trucades i missatges, filtra i proposa cita.', es: 'Atiende llamadas y mensajes, filtra y propone cita.' },
    preselect: [{ productId: 'addon-receptionist' }],
  },
  {
    id: 'bookings', group: 'web', service: 'automation', demo: 'bookings',
    name: { ca: 'Sistemes de reserves', es: 'Sistemas de reservas' },
    pitch: { ca: 'Reserves online amb confirmació i recordatoris automàtics.', es: 'Reservas online con confirmación y recordatorios automáticos.' },
    preselect: [{ productId: 'web-essential' }, { productId: 'addon-booking' }],
  },
  {
    id: 'smart-quotes', group: 'software', service: 'crm', demo: 'quote-builder',
    name: { ca: 'Configuradors i pressupostos intel·ligents', es: 'Configuradores y presupuestos inteligentes' },
    pitch: { ca: 'Els teus clients es fan el pressupost i tu reps el contacte qualificat.', es: 'Tus clientes se hacen el presupuesto y tú recibes el contacto cualificado.' },
    preselect: [{ productId: 'software' }],
  },
  {
    id: 'document-ai', group: 'ai', service: 'ai', demo: 'document-ai',
    name: { ca: 'Lectura IA de documents', es: 'Lectura IA de documentos' },
    pitch: { ca: 'Factures, contractes i albarans llegits i classificats automàticament.', es: 'Facturas, contratos y albaranes leídos y clasificados automáticamente.' },
    preselect: [{ productId: 'addon-doc-ai' }],
  },
  {
    id: 'seo-growth', group: 'growth', service: 'web',
    name: { ca: 'SEO i captació comercial', es: 'SEO y captación comercial' },
    pitch: { ca: 'Posicionament, contingut i embuts que porten contactes.', es: 'Posicionamiento, contenido y embudos que traen contactos.' },
    preselect: [{ productId: 'web-premium' }, { productId: 'addon-local-seo' }],
  },
];

export const solutionById = (id: string) => solutions.find((s) => s.id === id);
