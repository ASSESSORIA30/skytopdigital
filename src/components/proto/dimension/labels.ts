import type { Locale } from '@/i18n/routing';

/** Interface micro-labels of this prototype (controls and alt texts). Commercial copy comes from ../copy. */
export const labels: Record<Locale, {
  pause: string;
  resume: string;
  rail: string;
  start: string;
  manifesto: string;
  plans: string;
  cover: (name: string) => string;
  newTab: string;
}> = {
  ca: {
    pause: 'Pausa el moviment',
    resume: 'Reprèn el moviment',
    rail: 'Recorregut de la pàgina',
    start: 'Inici',
    manifesto: 'Manifest',
    plans: 'Plans i preu',
    cover: (name) => `Portada del projecte ${name}`,
    newTab: 'S’obre en una pestanya nova',
  },
  es: {
    pause: 'Pausar el movimiento',
    resume: 'Reanudar el movimiento',
    rail: 'Recorrido de la página',
    start: 'Inicio',
    manifesto: 'Manifiesto',
    plans: 'Planes y precio',
    cover: (name) => `Portada del proyecto ${name}`,
    newTab: 'Se abre en una pestaña nueva',
  },
};
