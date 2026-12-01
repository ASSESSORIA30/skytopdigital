import { ImageResponse } from 'next/og';
import { symbolPaths } from '@/components/brand/logo-data';

/** Dynamic Open Graph image: title in wide type over the night sky, with the symbol. */
export async function GET(request: Request) {
  const title = (new URL(request.url).searchParams.get('title') ?? 'SkyTopDigital').slice(0, 110);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: '#040b24', color: '#effcff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 34, fontWeight: 700 }}>
          <svg width="64" height="64" viewBox="20 30 910 910">
            <path fill="#31c8ff" d={symbolPaths.peak} />
            <path fill="#0b3a8f" d={symbolPaths.base} />
            <path fill="#0a4fa3" d={symbolPaths.core} />
            <path fill="#e3f7ff" d={symbolPaths.ribbon} />
          </svg>
          <span style={{ color: '#2e9bff' }}>Sky</span>
          <span style={{ marginLeft: -20 }}>Top</span>
        </div>
        <div style={{ fontSize: title.length > 50 ? 64 : 84, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2, maxWidth: 1000 }}>{title}</div>
        <div style={{ display: 'flex', height: 6, width: 220, background: '#31c8ff' }} />
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
