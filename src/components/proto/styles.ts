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
    palette: ['#100922', '#311759', '#00efdf', '#ff43c4', '#fff4ff'],
    ca: 'Un recorregut cinematogràfic entre volums violetes, metall fúcsia i vidre turquesa.',
    es: 'Un recorrido cinematográfico entre volúmenes violetas, metal fucsia y vidrio turquesa.',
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
