import { useId } from 'react';
import { symbolPaths, wordmark } from './logo-data';

/** The SkyTop symbol as inline SVG (crisp at any size, no request). */
export function SkySymbol({ className, title }: { className?: string; title?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="20 30 910 910" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id={`${id}p`} x1="620" y1="60" x2="200" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#3CD2FF" /><stop offset="1" stopColor="#0784F8" /></linearGradient>
        <linearGradient id={`${id}r`} x1="300" y1="520" x2="780" y2="770" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#F6FDFF" /><stop offset=".55" stopColor="#E3F7FF" /><stop offset="1" stopColor="#93DBFE" /></linearGradient>
        <linearGradient id={`${id}c`} x1="640" y1="400" x2="850" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#0A4FA3" /><stop offset="1" stopColor="#022A6E" /></linearGradient>
        <linearGradient id={`${id}b`} x1="40" y1="930" x2="860" y2="680" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#0B3A8F" /><stop offset="1" stopColor="#1150B0" /></linearGradient>
      </defs>
      <path fill={`url(#${id}p)`} d={symbolPaths.peak} />
      <path fill={`url(#${id}b)`} d={symbolPaths.base} />
      <path fill="#001A55" opacity=".45" d={symbolPaths.crease} />
      <path fill={`url(#${id}c)`} d={symbolPaths.core} />
      <path fill={`url(#${id}r)`} d={symbolPaths.ribbon} />
    </svg>
  );
}

/** Horizontal lockup for dark backgrounds: symbol + "SkyTop DIGITAL". */
export function SkyLogo({ className, label = 'SkyTopDigital' }: { className?: string; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ''}`} role="img" aria-label={label}>
      <SkySymbol className="h-8 w-8 shrink-0" />
      <svg viewBox={wordmark.viewBox} className="h-7 w-auto" aria-hidden>
        <path fill="#2E9BFF" d={wordmark.sky} />
        <path fill="#F2FAFF" d={wordmark.top} />
        <path fill="#A9B8D6" d={wordmark.digital} />
      </svg>
    </span>
  );
}
