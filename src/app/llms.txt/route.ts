import { SITE_URL, absoluteUrl } from '@/i18n/urls';
import { services } from '@/content/services';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { company } from '@/content/legal';

/** llms.txt: a concise, factual map of the site for AI answer engines. */
export async function GET() {
  const catalog = await loadPublicCatalog();
  const lines = [
    '# SkyTopDigital',
    '',
    `> Agència digital i d’IA a Lleida (${company.address}; ${company.email}). Treballa amb empreses de Catalunya i de la resta d’Espanya, en català i castellà. Webs premium per subscripció des de 39 €/mes sense IVA, sense quota d’alta (permanència de 24 mesos). Software, CRM, automatització amb IA, agents d’IA i WhatsApp IA per a empreses es pressuposten a mida.`,
    '',
    '## Serveis',
    ...services.map((s) => `- [${s.name.ca}](${absoluteUrl({ pathname: '/serveis/[slug]', params: { slug: s.slug.ca } }, 'ca')}): ${s.seoDescription.ca}`),
    '',
    '## Servicios (castellano)',
    ...services.map((s) => `- [${s.name.es}](${absoluteUrl({ pathname: '/serveis/[slug]', params: { slug: s.slug.es } }, 'es')}): ${s.seoDescription.es}`),
    '',
    '## Plans de web (preu mensual sense IVA)',
    ...catalog.products.filter((p) => ['web-essential', 'web-premium', 'web-signature'].includes(p.id)).map((p) => `- ${p.name.ca}: ${formatEuros(p.monthlyPriceCents, 'ca')}/mes — ${p.summary.ca}`),
    '- Software, CRM, automatitzacions, IA i WhatsApp IA: pressupost a mida.',
    '',
    '## Pàgines clau',
    `- [Plans i preus](${absoluteUrl('/plans', 'ca')})`,
    `- [Parlem (sol·licitud de proposta)](${absoluteUrl('/configurador', 'ca')})`,
    `- [Condicions de subscripció](${absoluteUrl('/condicions', 'ca')})`,
    `- [Blog](${absoluteUrl('/insights', 'ca')})`,
    `- [Versión en castellano](${SITE_URL}/es)`,
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
