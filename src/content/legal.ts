import type { Locale } from '@/i18n/routing';

/**
 * Legal texts — DRAFTS. They must be reviewed by a lawyer and completed with the company's
 * registered details before the site goes live. Placeholders in [brackets] are rendered highlighted.
 */
export const company = {
  legalName: process.env.LEGAL_OWNER_NAME || '[Raó social]',
  taxId: process.env.LEGAL_OWNER_NIF || '[NIF]',
  address: 'Av. de les Garrigues, 21, local 1, 25001 Lleida',
  /** Structured parts of `address`, for schema.org and the footer NAP. */
  street: 'Av. de les Garrigues, 21, local 1',
  postalCode: '25001',
  city: 'Lleida',
  region: 'Catalunya',
  email: 'hola@skytopdigital.com',
  registry: '',
};

type Section = { h: string; p: string[] };
export type LegalKind = 'legalNotice' | 'privacy' | 'cookies' | 'terms';

export const legalUpdated = '2026-12-06';

export const legal: Record<LegalKind, Record<Locale, Section[]>> = {
  legalNotice: {
    ca: [
      { h: 'Titular del lloc web', p: [`En compliment de la Llei 34/2002, de serveis de la societat de la informació i de comerç electrònic (LSSI-CE), s’informa que aquest lloc web és titularitat de ${company.legalName}, amb NIF ${company.taxId} i domicili a ${company.address}. Contacte: ${company.email}.`] },
      { h: 'Objecte', p: ['Aquest lloc web informa sobre els serveis de disseny web, desenvolupament de CRM i software, automatitzacions i agents d’intel·ligència artificial de SkyTopDigital, i permet sol·licitar propostes i contractar-los.'] },
      { h: 'Propietat intel·lectual', p: ['Els continguts, el disseny, el logotip i el codi d’aquest lloc web són propietat del titular o s’utilitzen amb llicència. No es poden reproduir sense autorització.'] },
      { h: 'Responsabilitat', p: ['Els preus i les condicions publicats són orientatius fins que es confirmen en una proposta acceptada. El titular no es fa responsable de l’ús indegut dels continguts.'] },
      { h: 'Legislació aplicable', p: ['Aquest avís legal es regeix per la legislació espanyola.'] },
    ],
    es: [
      { h: 'Titular del sitio web', p: [`En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE), se informa de que este sitio web es titularidad de ${company.legalName}, con NIF ${company.taxId} y domicilio en ${company.address}. Contacto: ${company.email}.`] },
      { h: 'Objeto', p: ['Este sitio web informa sobre los servicios de diseño web, desarrollo de CRM y software, automatizaciones y agentes de inteligencia artificial de SkyTopDigital, y permite solicitar propuestas y contratarlos.'] },
      { h: 'Propiedad intelectual', p: ['Los contenidos, el diseño, el logotipo y el código de este sitio web son propiedad del titular o se utilizan con licencia. No se pueden reproducir sin autorización.'] },
      { h: 'Responsabilidad', p: ['Los precios y las condiciones publicados son orientativos hasta que se confirman en una propuesta aceptada. El titular no se hace responsable del uso indebido de los contenidos.'] },
      { h: 'Legislación aplicable', p: ['Este aviso legal se rige por la legislación española.'] },
    ],
  },
  privacy: {
    ca: [
      { h: 'Responsable del tractament', p: [`${company.legalName} (NIF ${company.taxId}), ${company.address}. Contacte per a qüestions de privadesa: ${company.email}.`] },
      { h: 'Quines dades tractem i per què', p: ['Dades de contacte i del projecte que ens facilites al configurador o al formulari, per preparar i enviar-te una proposta i respondre la teva sol·licitud (base jurídica: mesures precontractuals a petició teva).', 'Comunicacions comercials per correu electrònic o WhatsApp, només si hi has donat el consentiment explícit (base jurídica: consentiment, que pots retirar en qualsevol moment).', 'Si ens demanes analitzar la teva web, consultem automàticament la pàgina pública que indiques.', 'Dades dels clients per a la gestió del contracte, la facturació i el suport (base jurídica: execució del contracte i obligacions legals).'] },
      { h: 'Intel·ligència artificial', p: ['L’assessor del configurador i la qualificació de sol·licituds utilitzen models d’intel·ligència artificial. No prenem decisions amb efectes jurídics només de manera automatitzada: una persona revisa cada proposta abans de formalitzar-la.'] },
      { h: 'Conservació', p: ['Conservem les sol·licituds que no es converteixen en client durant el temps necessari per resoldre i fer el seguiment de la sol·licitud, i després només mentre calgui per atendre obligacions legals o responsabilitats i les dades de clients durant la relació contractual i els terminis legals aplicables.'] },
      { h: 'Destinataris i encarregats', p: ['Segons la funció utilitzada, poden intervenir Vercel (allotjament i accés als models d’IA), Supabase (base de dades), Resend (correu) i Stripe (pagaments, quan estiguin habilitats). L’accés a dades fora de l’Espai Econòmic Europeu s’ha de subjectar a un mecanisme de transferència vàlid; es pot sol·licitar informació sobre les garanties al correu del responsable.'] },
      { h: 'Els teus drets', p: [`Pots exercir els drets d’accés, rectificació, supressió, oposició, limitació i portabilitat escrivint a ${company.email}. També pots retirar el consentiment en qualsevol moment i presentar una reclamació davant l’Agència Espanyola de Protecció de Dades (www.aepd.es).`] },
    ],
    es: [
      { h: 'Responsable del tratamiento', p: [`${company.legalName} (NIF ${company.taxId}), ${company.address}. Contacto para cuestiones de privacidad: ${company.email}.`] },
      { h: 'Qué datos tratamos y por qué', p: ['Datos de contacto y del proyecto que nos facilitas en el configurador o en el formulario, para preparar y enviarte una propuesta y responder a tu solicitud (base jurídica: medidas precontractuales a petición tuya).', 'Comunicaciones comerciales por correo electrónico o WhatsApp, solo si has dado tu consentimiento explícito (base jurídica: consentimiento, que puedes retirar en cualquier momento).', 'Si nos pides analizar tu web, consultamos automáticamente la página pública que indicas.', 'Datos de los clientes para la gestión del contrato, la facturación y el soporte (base jurídica: ejecución del contrato y obligaciones legales).'] },
      { h: 'Inteligencia artificial', p: ['El asesor del configurador y la cualificación de solicitudes utilizan modelos de inteligencia artificial. No tomamos decisiones con efectos jurídicos solo de forma automatizada: una persona revisa cada propuesta antes de formalizarla.'] },
      { h: 'Conservación', p: ['Conservamos las solicitudes que no se convierten en cliente durante el tiempo necesario para resolver y hacer seguimiento de la solicitud, y después solo mientras sea necesario para atender obligaciones legales o responsabilidades y los datos de clientes durante la relación contractual y los plazos legales aplicables.'] },
      { h: 'Destinatarios y encargados', p: ['Según la función utilizada, pueden intervenir Vercel (alojamiento y acceso a los modelos de IA), Supabase (base de datos), Resend (correo) y Stripe (pagos, cuando estén habilitados). El acceso a datos fuera del Espacio Económico Europeo debe sujetarse a un mecanismo de transferencia válido; puede solicitarse información sobre las garantías al correo del responsable.'] },
      { h: 'Tus derechos', p: [`Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a ${company.email}. También puedes retirar el consentimiento en cualquier momento y presentar una reclamación ante la Agencia Española de Protección de Datos (www.aepd.es).`] },
    ],
  },
  cookies: {
    ca: [
      { h: 'Quines cookies fem servir', p: ['Aquest lloc web només utilitza cookies tècniques necessàries: la sessió de l’àrea privada i la seguretat dels formularis. El configurador desa les teves respostes al teu propi navegador (emmagatzematge local), no en una cookie.', 'No utilitzem cookies publicitàries ni d’analítica de tercers. Si en el futur n’incorporem, et demanarem el consentiment abans d’activar-les.'] },
      { h: 'Com desactivar-les', p: ['Pots eliminar les cookies des de la configuració del teu navegador. Si desactives les cookies tècniques, l’àrea privada no funcionarà.'] },
    ],
    es: [
      { h: 'Qué cookies usamos', p: ['Este sitio web solo utiliza cookies técnicas necesarias: la sesión del área privada y la seguridad de los formularios. El configurador guarda tus respuestas en tu propio navegador (almacenamiento local), no en una cookie.', 'No utilizamos cookies publicitarias ni de analítica de terceros. Si en el futuro las incorporamos, te pediremos el consentimiento antes de activarlas.'] },
      { h: 'Cómo desactivarlas', p: ['Puedes eliminar las cookies desde la configuración de tu navegador. Si desactivas las cookies técnicas, el área privada no funcionará.'] },
    ],
  },
  terms: {
    ca: [
      { h: 'Objecte', p: ['Aquestes condicions regulen les subscripcions mensuals als serveis de SkyTopDigital. La proposta acceptada pel client concreta els serveis, els límits i la quota.'] },
      { h: 'Quota i pagament', p: ['Les quotes són mensuals i s’indiquen sense IVA. Es cobren per avançat mitjançant domiciliació o targeta a través de la passarel·la de pagament.'] },
      { h: 'Permanència', p: ['Els plans web estàndard (Essential, Premium i Signature) tenen una permanència de 24 mesos i no tenen quota d’alta. Els altres serveis tenen la permanència indicada a cada pla. Els projectes complexos tenen condicions personalitzades.', 'En cas de baixa anticipada, [condicions de baixa anticipada pendents de definir].'] },
      { h: 'Límits dels plans', p: ['Cada pla inclou un nombre màxim de pàgines, hores de canvis mensuals no acumulables, rondes de revisió i, si escau, converses d’IA o execucions d’automatització. Cap pla inclou desenvolupament, modificacions ni consum d’IA il·limitats.', 'Les feines que superin els límits es pressuposten abans de fer-les.'] },
      { h: 'Canvis de pla i serveis addicionals', p: ['Pots canviar de pla o afegir serveis des de l’àrea de clients. Els canvis s’apliquen de manera proporcional al període de facturació.'] },
      { h: 'Propietat i finalització', p: ['[Condicions sobre la propietat del codi, el domini i el traspàs en finalitzar la subscripció, pendents de definir].'] },
    ],
    es: [
      { h: 'Objeto', p: ['Estas condiciones regulan las suscripciones mensuales a los servicios de SkyTopDigital. La propuesta aceptada por el cliente concreta los servicios, los límites y la cuota.'] },
      { h: 'Cuota y pago', p: ['Las cuotas son mensuales y se indican sin IVA. Se cobran por adelantado mediante domiciliación o tarjeta a través de la pasarela de pago.'] },
      { h: 'Permanencia', p: ['Los planes web estándar (Essential, Premium y Signature) tienen una permanencia de 24 meses y no tienen cuota de alta. Los demás servicios tienen la permanencia indicada en cada plan. Los proyectos complejos tienen condiciones personalizadas.', 'En caso de baja anticipada, [condiciones de baja anticipada pendientes de definir].'] },
      { h: 'Límites de los planes', p: ['Cada plan incluye un número máximo de páginas, horas de cambios mensuales no acumulables, rondas de revisión y, en su caso, conversaciones de IA o ejecuciones de automatización. Ningún plan incluye desarrollo, modificaciones ni consumo de IA ilimitados.', 'Los trabajos que superen los límites se presupuestan antes de hacerlos.'] },
      { h: 'Cambios de plan y servicios adicionales', p: ['Puedes cambiar de plan o añadir servicios desde el área de clientes. Los cambios se aplican de forma proporcional al periodo de facturación.'] },
      { h: 'Propiedad y finalización', p: ['[Condiciones sobre la propiedad del código, el dominio y el traspaso al finalizar la suscripción, pendientes de definir].'] },
    ],
  },
};

// Commercial pilot notice. The page retains the legal-review warning.
legal.privacy.ca.push({
  "h": "Prospecció professional (fase pilot)",
  "p": [
    "El pilot identifica activitats empresarials i possibles necessitats de serveis mitjançant Geoapify i OpenStreetMap, informació de webs públiques i dades facilitades directament. Pot incloure nom comercial, ubicació, sector, web, indicis sobre l'activitat i, quan correspongui i estigui justificat, dades de contacte professional. La finalitat és valorar oportunitats i preparar propostes internes; una puntuació o un esborrany no equival a consentiment ni a una decisió amb efectes jurídics.",
    "El tractament de dades personals requereix una base jurídica documentada. Quan es valori l'interès legítim per a una finalitat professional, cal justificar-ne la necessitat i la ponderació de drets. No autoritza per si sol l'enviament de publicitat electrònica. Els correus comercials només es podran enviar si s'han sol·licitat o autoritzat expressament, o en el supòsit de relació contractual prèvia i serveis propis similars de l'article 21 de la LSSI. Els enviaments comercials del pilot estan bloquejats fins a completar les validacions.",
    "El sistema de prospecció utilitza serveis d'allotjament (Vercel), base de dades (Supabase), geolocalització (Geoapify), anàlisi i redacció amb IA (Anthropic, quan està configurada) i correu (IONOS). Els accessos s'han de limitar a la finalitat i, quan correspongui, s'han de formalitzar els contractes d'encàrrec i verificar les garanties de les transferències internacionals abans de tractar les dades amb el proveïdor.",
    "El criteri de conservació és la necessitat de mantenir la informació per a la finalitat acreditada, la relació comercial i les obligacions legals. Quan escaigui la supressió, només s'ha de mantenir la informació mínima necessària per respectar una oposició o baixa i atendre obligacions legals. Es pot demanar l'origen concret de les dades, l'accés, la rectificació, la supressió, la limitació, l'oposició i la portabilitat quan correspongui, retirar el consentiment i reclamar davant l'AEPD (www.aepd.es). La informació individual de l'article 14 del RGPD es facilitarà en els terminis aplicables. Es pot contactar gratuïtament amb el responsable a l'adreça indicada en aquesta política."
  ]
});
legal.privacy.es.push({
  "h": "Prospección profesional (fase piloto)",
  "p": [
    "El piloto identifica actividades empresariales y posibles necesidades de servicios mediante Geoapify y OpenStreetMap, información de webs públicas y datos facilitados directamente. Puede incluir nombre comercial, ubicación, sector, web, indicios sobre la actividad y, cuando corresponda y esté justificado, datos de contacto profesional. Su finalidad es valorar oportunidades y preparar propuestas internas; una puntuación o borrador no equivale a consentimiento ni a una decisión con efectos jurídicos.",
    "El tratamiento de datos personales requiere una base jurídica documentada. Cuando se valore el interés legítimo para una finalidad profesional, debe justificarse su necesidad y ponderarse los derechos. No autoriza por sí solo el envío de publicidad electrónica. Los correos comerciales solo podrán enviarse si se han solicitado o autorizado expresamente, o en el supuesto de relación contractual previa y servicios propios similares del artículo 21 de la LSSI. Los envíos comerciales del piloto están bloqueados hasta completar las validaciones.",
    "El sistema de prospección utiliza servicios de alojamiento (Vercel), base de datos (Supabase), geolocalización (Geoapify), análisis y redacción con IA (Anthropic, cuando está configurada) y correo (IONOS). Los accesos deben limitarse a su finalidad y, cuando proceda, deben formalizarse los contratos de encargo y verificarse las garantías de las transferencias internacionales antes de tratar los datos con el proveedor.",
    "El criterio de conservación es la necesidad de mantener la información para la finalidad acreditada, la relación comercial y las obligaciones legales. Cuando proceda la supresión, solo debe mantenerse la información mínima necesaria para respetar una oposición o baja y atender obligaciones legales. Se puede solicitar el origen concreto de los datos, el acceso, la rectificación, la supresión, la limitación, la oposición y la portabilidad cuando proceda, retirar el consentimiento y reclamar ante la AEPD (www.aepd.es). La información individual del artículo 14 del RGPD se facilitará en los plazos aplicables. Se puede contactar gratuitamente con el responsable en la dirección indicada en esta política."
  ]
});
