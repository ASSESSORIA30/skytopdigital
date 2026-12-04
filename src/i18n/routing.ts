import { defineRouting } from 'next-intl/routing';

export const locales = ['ca', 'es'] as const;
export type Locale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: 'ca',
  localePrefix: 'as-needed',
  localeDetection: false,
  pathnames: {
    '/': '/',
    '/serveis': { ca: '/serveis', es: '/servicios' },
    '/serveis/[slug]': { ca: '/serveis/[slug]', es: '/servicios/[slug]' },
    '/projectes': { ca: '/projectes', es: '/proyectos' },
    '/projectes/[slug]': { ca: '/projectes/[slug]', es: '/proyectos/[slug]' },
    '/plans': { ca: '/tarifes', es: '/tarifas' },
    '/configurador': { ca: '/parlem', es: '/hablemos' },
    '/insights': '/blog',
    '/insights/[slug]': '/blog/[slug]',
    '/prototips/so': { ca: '/prototips/so', es: '/prototipos/sonido' },
    '/carta': '/carta',
    '/prototips': { ca: '/prototips', es: '/prototipos' },
    '/prototips/[concept]': { ca: '/prototips/[concept]', es: '/prototipos/[concept]' },
    '/nosaltres': { ca: '/nosaltres', es: '/nosotros' },
    '/avis-legal': { ca: '/avis-legal', es: '/aviso-legal' },
    '/privadesa': { ca: '/privadesa', es: '/privacidad' },
    '/cookies': '/cookies',
    '/condicions': { ca: '/condicions-subscripcio', es: '/condiciones-suscripcion' },
    '/proposta/[token]': { ca: '/proposta/[token]', es: '/propuesta/[token]' },
    '/area-client': { ca: '/area-client', es: '/area-cliente' },
    '/area-client/[section]': { ca: '/area-client/[section]', es: '/area-cliente/[section]' },
    '/acces': { ca: '/acces', es: '/acceso' },
  },
});

export type AppPathname = keyof typeof routing.pathnames;
