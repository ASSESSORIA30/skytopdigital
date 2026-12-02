import localFont from 'next/font/local';

/**
 * Archivo variable with BOTH axes (width 62–125, weight 100–900). The site font only ships the
 * weight axis; this prototype plays the width axis as its main instrument. SIL OFL.
 */
export const archivoFlight = localFont({
  src: './archivo-wdth.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-flight',
  preload: true,
  adjustFontFallback: 'Arial',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
});
