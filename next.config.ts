import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { formats: ['image/avif', 'image/webp'] },
  serverExternalPackages: ['@react-pdf/renderer'],
  // Old URLs from previous iterations keep working (SEO and shared links).
  async redirects() {
    const r = (source: string, destination: string) => ({ source, destination, permanent: true });
    return [
      r('/configurador', '/parlem'), r('/es/configurador', '/es/hablemos'),
      r('/contacte', '/parlem'), r('/es/contacto', '/es/hablemos'),
      r('/plans', '/tarifes'), r('/es/planes', '/es/tarifas'),
      r('/insights', '/blog'), r('/insights/:slug', '/blog/:slug'), r('/es/insights', '/es/blog'), r('/es/insights/:slug', '/es/blog/:slug'),
      r('/lab', '/'), r('/lab/:path*', '/'), r('/es/lab', '/es'), r('/es/lab/:path*', '/es'),
      r('/serveis/crm-i-software-a-mida', '/serveis/software-i-automatitzacio'), r('/serveis/automatitzacions', '/serveis/software-i-automatitzacio'),
      r('/serveis/agents-ia', '/serveis/intelligencia-artificial'),
      r('/es/servicios/crm-y-software-a-medida', '/es/servicios/software-y-automatizacion'), r('/es/servicios/automatizaciones', '/es/servicios/software-y-automatizacion'),
      r('/es/servicios/agentes-ia', '/es/servicios/inteligencia-artificial'),
    ];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
