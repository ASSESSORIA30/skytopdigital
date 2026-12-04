import { useId } from 'react';
import { symbolPaths } from '@/components/brand/logo-data';

/**
 * Static, art-directed composition for devices without real-time graphics (and the first paint
 * everywhere): the symbol as four slabs with drawn thickness, resting above a dark mineral floor with a soft
 * shadow and a faint reflection. Pure SVG, no request, no motion.
 */
const PIECES = [
  { d: symbolPaths.peak, fill: 'p', side: '#56706c', dx: 0, dy: 0 },
  { d: symbolPaths.base, fill: 'b', side: '#1a2324', dx: 0, dy: 0 },
  { d: symbolPaths.core, fill: 'c', side: '#5c3824', dx: 0, dy: 0 },
  { d: symbolPaths.ribbon, fill: 'r', side: '#1f2a2c', dx: 0, dy: 0 },
] as const;

export function FallbackArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const u = (name: string) => `url(#${id}${name})`;
  return (
    <svg viewBox="-60 -20 1080 1260" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${id}p`} x1="620" y1="60" x2="200" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#d6e4e0" /><stop offset="1" stopColor="#8ca9a3" /></linearGradient>
        <linearGradient id={`${id}r`} x1="300" y1="520" x2="780" y2="770" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#6d8385" /><stop offset=".55" stopColor="#465a5d" /><stop offset="1" stopColor="#293638" /></linearGradient>
        <linearGradient id={`${id}c`} x1="640" y1="400" x2="850" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#d99a70" /><stop offset=".5" stopColor="#bf8058" /><stop offset="1" stopColor="#7a4b31" /></linearGradient>
        <linearGradient id={`${id}b`} x1="40" y1="930" x2="860" y2="680" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#1f2a2c" /><stop offset="1" stopColor="#3e5053" /></linearGradient>
        <linearGradient id={`${id}fade`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-60" y="960" width="1080" height="320"><rect x="-60" y="960" width="1080" height="320" fill={u('fade')} /></mask>
        <filter id={`${id}blur`} x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="26" /></filter>
        <filter id={`${id}soft`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      {/* contact shadow on the floor */}
      <ellipse cx="500" cy="1010" rx="430" ry="46" fill="#000" opacity=".45" filter={u('blur')} />
      {/* faint reflection */}
      <g mask={u('m')} transform="translate(0 1930) scale(1 -1)" filter={u('soft')}>
        {PIECES.map((p) => <path key={p.fill} d={p.d} fill={u(p.fill)} />)}
      </g>
      {/* drawn thickness, then the faces */}
      {PIECES.map((p) => (
        <g key={p.fill}>
          <path d={p.d} fill={p.side} transform="translate(9 13)" />
          <path d={p.d} fill={p.side} transform="translate(5 7)" />
          <path d={p.d} fill={u(p.fill)} />
          <path d={p.d} fill="none" stroke="#f2ebe1" strokeOpacity=".28" strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
}
