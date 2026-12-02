import localFont from 'next/font/local';

/** Archivo variable (weight axis), self-hosted with metric-matched fallback to avoid layout shift. SIL OFL. */
export const archivo = localFont({
  src: './archivo-wght.woff2',
  weight: '100 900',
  style: 'normal',
  // 'optional': the text is never re-painted late (LCP stays at first paint); the font is cached for later visits.
  display: 'optional',
  variable: '--font-archivo',
  preload: true,
  adjustFontFallback: 'Arial',
});
