'use client';
import dynamic from 'next/dynamic';
import { useRef } from 'react';
import { useSearchParams } from 'next/navigation';
const HeroScene = dynamic(() => import('@/components/three/hero-scene'), { ssr: false });
export function ScenePreview() {
  const p = useRef(0);
  const q = useSearchParams().get('q') === 'low' ? 'low' : 'high';
  return <div style={{ position: 'fixed', inset: 0, zIndex: 100 }}><HeroScene progressRef={p} reducedMotion={false} quality={q} still /></div>;
}
