import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/i18n/urls';
import { isLiveSite } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  // Previews and any non-production deployment are never crawled.
  if (!isLiveSite) return { rules: [{ userAgent: '*', disallow: '/' }] };
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/area-client', '/es/area-cliente', '/proposta/', '/es/propuesta/', '/acces', '/es/acceso'] },
      // Search and answer engines may read the public site; model-training crawlers are opted out.
      { userAgent: ['GPTBot', 'CCBot', 'Google-Extended', 'Applebot-Extended', 'anthropic-ai', 'ClaudeBot', 'Bytespider', 'meta-externalagent'], disallow: '/' },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
