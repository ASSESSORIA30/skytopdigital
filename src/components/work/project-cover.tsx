import type { Project } from '@/content/projects';

const HUES = { cyan: '#0a9fe0', electric: '#0070e0', ice: '#3aa0ff' } as const;

/**
 * Generated cover art for portfolio cards. No screenshots are shown until the owner approves them;
 * each project gets a distinct, deterministic composition in the brand palette.
 */
export function ProjectCover({ project, className }: { project: Project; className?: string }) {
  const c = HUES[project.cover.hue];
  const seed = [...project.slug].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return (
    <svg viewBox="0 0 800 560" className={className} aria-hidden preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`pc-${project.slug}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe3ff" /><stop offset="0.6" stopColor="#eef7ff" /><stop offset="1" stopColor="#ffffff" /></linearGradient>
      </defs>
      <rect width="800" height="560" fill={`url(#pc-${project.slug})`} />
      {project.cover.pattern === 'strata' &&
        Array.from({ length: 14 }, (_, i) => {
          const y = 120 + i * 30 + ((seed * (i + 3)) % 18);
          return <path key={i} d={`M0 ${y} C 220 ${y - 60 + (i % 3) * 20}, 520 ${y + 50}, 800 ${y - 20}`} stroke={c} strokeOpacity={0.12 + i * 0.05} fill="none" strokeWidth={i === 9 ? 2.5 : 1} />;
        })}
      {project.cover.pattern === 'grid' && (
        <>
          {Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={i * 80} y1="0" x2={i * 80} y2="560" stroke="#0a1a3a" strokeOpacity=".06" />)}
          {Array.from({ length: 8 }, (_, i) => <line key={`h${i}`} x1="0" y1={i * 80} x2="800" y2={i * 80} stroke="#0a1a3a" strokeOpacity=".06" />)}
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={120 + i * 96} y={420 - ((seed * (i + 1)) % 220) - 60} width="56" height={((seed * (i + 1)) % 220) + 60} fill={c} fillOpacity={0.15 + i * 0.1} rx="4" />
          ))}
        </>
      )}
      {project.cover.pattern === 'orbit' &&
        Array.from({ length: 7 }, (_, i) => (
          <ellipse key={i} cx="400" cy="300" rx={80 + i * 52} ry={36 + i * 22} fill="none" stroke={c} strokeOpacity={0.5 - i * 0.06} transform={`rotate(${-18 + (seed % 12)} 400 300)`} />
        ))}
      <circle cx={600 - (seed % 200)} cy={140 + (seed % 90)} r="5" fill={c} />
    </svg>
  );
}
