import { CONCEPTS, type Concept } from './types';

export const creativeStyles = {
  flow: {
    name: 'FLOW',
    palette: ['#F0F7FF', '#BCE9FF', '#00C8EE', '#0864D7', '#092C69'],
    ca: 'Vidre líquid, llum i transicions que flueixen amb el teu scroll.',
    es: 'Vidrio líquido, luz y transiciones que fluyen con tu scroll.',
  },
  dimension: {
    name: 'DIMENSION',
    palette: ['#171B1C', '#293638', '#8CA9A3', '#BF8058', '#F2EBE1'],
    ca: 'Un recorregut cinematogràfic entre volums de pissarra, coure i vidre mineral.',
    es: 'Un recorrido cinematográfico entre volúmenes de pizarra, cobre y vidrio mineral.',
  },
  motion: {
    name: 'MOTION',
    palette: ['#F7F7F2', '#161616', '#FF5122', '#FFCE42', '#B7B7B7'],
    ca: 'Tipografia que es mou, contrast gràfic i ritme editorial.',
    es: 'Tipografía en movimiento, contraste gráfico y ritmo editorial.',
  },
} satisfies Record<Concept, { name: string; palette: string[]; ca: string; es: string }>;

export function selectedStyles(value: string | string[] | undefined): Concept[] {
  const values = Array.isArray(value) ? value : [value];
  return CONCEPTS.filter((concept) => values.includes(concept));
}

export function styleConfigurator(concept: Concept) {
  return { pathname: '/configurador', query: { estil: concept } } as const;
}
