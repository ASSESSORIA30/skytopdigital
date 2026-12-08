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
    `> Agència digital i d’IA a Lleida (${company.address}; ${company.email}). Treballa amb empreses de Catalunya i de la resta d’Espanya, en català i castellà. Webs premium, CRM i software a mida, automatització amb IA, agents d’IA i WhatsApp IA, per subscripció mensual. Preus sense IVA. Webs: permanència de 24 mesos, sense quota d’alta.`,
    '',
    '## Serveis',
    ...services.map((s) => `- [${s.name.ca}](${absoluteUrl({ pathname: '/serveis/[slug]', params: { slug: s.slug.ca } }, 'ca')}): ${s.seoDescription.ca}`),
    '',
    '## Servicios (castellano)',
    ...services.map((s) => `- [${s.name.es}](${absoluteUrl({ pathname: '/serveis/[slug]', params: { slug: s.slug.es } }, 'es')}): ${s.seoDescription.es}`),
    '',
    '## Plans (preu mensual sense IVA)',
    ...catalog.products.map((p) => `- ${p.name.ca}: ${p.priceIsFrom ? 'des de ' : ''}${formatEuros(p.monthlyPriceCents, 'ca')}/mes — ${p.summary.ca}`),
    '',
    '## Pàgines clau',
    `- [Plans i preus](${absoluteUrl('/plans', 'ca')})`,
    `- [Configurador de projectes](${absoluteUrl('/configurador', 'ca')})`,
    `- [Condicions de subscripció](${absoluteUrl('/condicions', 'ca')})`,
    `- [Insights](${absoluteUrl('/insights', 'ca')})`,
    `- [Versión en castellano](${SITE_URL}/es)`,
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
