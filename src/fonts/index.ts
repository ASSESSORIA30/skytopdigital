import localFont from 'next/font/local';

/** Archivo variable (weight + width axes), self-hosted with metric-matched fallback to avoid layout shift. SIL OFL. */
export const archivo = localFont({
  src: './archivo-wdth.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-archivo',
  preload: true,
  adjustFontFallback: 'Arial',
});
