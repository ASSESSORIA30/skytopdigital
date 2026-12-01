/**
 * Pure HTML audit for a prospect's homepage. Regex-based on purpose (no DOM dependency): it only
 * needs coarse signals to start a sales conversation, never to grade a site definitively.
 */

export type FindingSeverity = 'good' | 'improve' | 'issue';
export interface Finding {
  key: string;
  severity: FindingSeverity;
  message: { ca: string; es: string };
}

export interface HtmlAudit {
  url: string;
  finalUrl: string;
  https: boolean;
  status: number;
  bytes: number;
  truncated: boolean;
  title: string | null;
  metaDescription: string | null;
  lang: string | null;
  hreflang: string[];
  viewport: boolean;
  h1Count: number;
  images: number;
  imagesWithAlt: number;
  altCoverage: number | null;
  schemaOrg: boolean;
  findings: Finding[];
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  if (!m) return null;
  return decode(m[1] ?? m[2] ?? m[3] ?? '');
}

function metaContent(html: string, key: string, value: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if ((attr(tag, key) ?? '').toLowerCase() === value) return attr(tag, 'content');
  }
  return null;
}

export function auditHtml(html: string, meta: { url: string; finalUrl: string; status: number; bytes: number; truncated: boolean }): HtmlAudit {
  const head = html.slice(0, 400_000);
  const https = meta.finalUrl.startsWith('https://');
  const titleMatch = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1] ? decode(titleMatch[1]).slice(0, 300) || null : null;
  const metaDescription = metaContent(head, 'name', 'description')?.slice(0, 500) || null;
  const htmlTag = head.match(/<html\b[^>]*>/i)?.[0];
  const lang = htmlTag ? attr(htmlTag, 'lang') : null;
  const hreflang = [...new Set((head.match(/<link\b[^>]*>/gi) ?? []).flatMap((t) => {
    const h = attr(t, 'hreflang');
    return h && (attr(t, 'rel') ?? '').toLowerCase().includes('alternate') ? [h.toLowerCase()] : [];
  }))].slice(0, 20);
  const viewport = Boolean(metaContent(head, 'name', 'viewport'));
  const h1Count = (html.match(/<h1\b/gi) ?? []).length;
  const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
  const imagesWithAlt = imgs.filter((t) => {
    const a = attr(t, 'alt');
    // alt="" is valid for decorative images; count it as covered.
    return a !== null;
  }).length;
  const altCoverage = imgs.length ? Math.round((imagesWithAlt / imgs.length) * 100) : null;
  const schemaOrg = /application\/ld\+json/i.test(html) || /itemtype\s*=\s*["']https?:\/\/schema\.org/i.test(html);

  const f: Finding[] = [];
  const add = (key: string, severity: FindingSeverity, ca: string, es: string) => f.push({ key, severity, message: { ca, es } });

  if (!https) add('https', 'issue', 'La web no es serveix amb HTTPS. Els navegadors la marquen com a no segura.', 'La web no se sirve con HTTPS. Los navegadores la marcan como no segura.');
  else add('https', 'good', 'La web es serveix amb HTTPS.', 'La web se sirve con HTTPS.');
  if (!title) add('title', 'issue', 'No té etiqueta <title>: Google no sap com titular la pàgina.', 'No tiene etiqueta <title>: Google no sabe cómo titular la página.');
  else if (title.length > 65) add('title', 'improve', `El títol fa ${title.length} caràcters; probablement es tallarà als resultats de cerca.`, `El título tiene ${title.length} caracteres; probablemente se cortará en los resultados de búsqueda.`);
  else if (title.length < 15) add('title', 'improve', 'El títol és molt curt i aprofita poc l’espai als resultats de cerca.', 'El título es muy corto y aprovecha poco el espacio en los resultados de búsqueda.');
  else add('title', 'good', 'El títol té una longitud adequada.', 'El título tiene una longitud adecuada.');
  if (!metaDescription) add('meta_description', 'improve', 'No té meta descripció: el text que surt a Google l’escull el cercador.', 'No tiene meta descripción: el texto que aparece en Google lo elige el buscador.');
  if (!lang) add('lang', 'improve', 'No declara l’idioma de la pàgina (atribut lang), important per a accessibilitat i SEO.', 'No declara el idioma de la página (atributo lang), importante para accesibilidad y SEO.');
  if (hreflang.length === 0) add('hreflang', 'improve', 'No té versions d’idioma declarades (hreflang). Si es vol captar clients en català i castellà, cal.', 'No tiene versiones de idioma declaradas (hreflang). Si se quiere captar clientes en catalán y castellano, es necesario.');
  if (!viewport) add('viewport', 'issue', 'No té meta viewport: és probable que no es vegi bé al mòbil.', 'No tiene meta viewport: es probable que no se vea bien en el móvil.');
  if (h1Count === 0) add('h1', 'improve', 'No té cap encapçalament principal (H1).', 'No tiene ningún encabezado principal (H1).');
  else if (h1Count > 1) add('h1', 'improve', `Té ${h1Count} encapçalaments H1; el recomanable és un de sol.`, `Tiene ${h1Count} encabezados H1; lo recomendable es uno solo.`);
  if (altCoverage !== null && altCoverage < 80) add('alt', 'improve', `Només el ${altCoverage}% de les imatges tenen text alternatiu.`, `Solo el ${altCoverage}% de las imágenes tienen texto alternativo.`);
  if (!schemaOrg) add('schema', 'improve', 'No té dades estructurades (schema.org) que ajudin cercadors i assistents d’IA a entendre el negoci.', 'No tiene datos estructurados (schema.org) que ayuden a buscadores y asistentes de IA a entender el negocio.');
  if (meta.bytes > 600_000) add('weight', 'improve', `L’HTML de la portada pesa uns ${Math.round(meta.bytes / 1024)} KB, força per a una sola pàgina.`, `El HTML de la portada pesa unos ${Math.round(meta.bytes / 1024)} KB, bastante para una sola página.`);

  return {
    url: meta.url,
    finalUrl: meta.finalUrl,
    https,
    status: meta.status,
    bytes: meta.bytes,
    truncated: meta.truncated,
    title,
    metaDescription,
    lang,
    hreflang,
    viewport,
    h1Count,
    images: imgs.length,
    imagesWithAlt,
    altCoverage,
    schemaOrg,
    findings: f,
  };
}
