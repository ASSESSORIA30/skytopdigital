'use client';
import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { ProtoProject } from '../types';
import type { Quality, V3 } from './config';
import { screenFragment, screenVertex } from './shaders';
import { createTypeTexture, type TypeDraw } from './type-texture';

/**
 * Five project panels, one per project in the approved order, each with its own staging.
 * Projects with real media show the real cover (and the real video while focused); the others show
 * only number, name and kind set in type on frosted glass. Nothing is invented.
 */
export interface PanelStage {
  /** Centre of the panel, world space. */
  p: V3;
  /** Euler degrees, order YXZ (yaw, then pitch). */
  r: V3;
  /** Width of the screen when the project has media (16:10 cover). */
  mediaW: number;
  /** Size of the glass when the project has no media. */
  glass: readonly [number, number];
  /** Composition of the type on the glass. */
  type: 'stele' | 'table' | 'poster';
}

export const STAGES: readonly PanelStage[] = [
  // 01 — far end of the room, behind the cyan gate
  { p: [9.6, 4.25, -28.5], r: [0, -36, 0], mediaW: 7.4, glass: [4.2, 5.6], type: 'poster' },
  // 02 — a stele standing on the floor, far left
  { p: [-12.5, 3.0, -20.5], r: [0, 52, 0], mediaW: 5.6, glass: [2.7, 6.0], type: 'stele' },
  // 03 — low, almost lying down, like a table
  { p: [-3.0, 1.0, -30], r: [-60, 14, 0], mediaW: 5.6, glass: [5.6, 3.5], type: 'table' },
  // 04 — right side, behind the blue sluice gate
  { p: [18, 3.7, -29], r: [0, -41, 0], mediaW: 5.4, glass: [3.6, 4.9], type: 'poster' },
  // 05 — high in the air, tilted toward the visitor
  { p: [2, 10, -42], r: [13, 8, 0], mediaW: 7.6, glass: [4.4, 5.4], type: 'poster' },
];

export interface PanelNodes {
  outer: THREE.Group | null;
  inner: THREE.Group | null;
  /** Reveal uniform of the screen (media panels) or opacity holder (type panels). */
  reveal: { value: number } | null;
  /** Play / pause the real video. */
  focus: ((on: boolean) => void) | null;
}

const INK = '#f2ebe1';
const BLUE = '#d99a70';
const PX_PER_UNIT = 300;

const drawGlassType = (project: ProtoProject, kind: PanelStage['type']): TypeDraw => (ctx, w, h, t) => {
  const m = w * 0.085;
  ctx.fillStyle = INK;
  if (kind === 'stele') {
    // Tall and narrow: the number hangs from the top, the name sits at the foot.
    const n = w * 0.66;
    t.font(200, n, -0.06);
    ctx.fillText(project.index, m * 0.7, m + n * 0.76);
    t.font(600, w * 0.125, -0.03);
    const lines = t.wrap(project.name, w - m * 2);
    const lh = w * 0.135;
    let y = h - m - w * 0.14 - (lines.length - 1) * lh;
    for (const line of lines) { ctx.fillText(line, m, y); y += lh; }
    ctx.fillStyle = BLUE;
    t.font(400, w * 0.074, -0.01);
    ctx.fillText(project.kind, m, h - m);
  } else if (kind === 'table') {
    // Low and wide: number top left, name at the foot, kind bottom right.
    const n = h * 0.66;
    t.font(200, n, -0.06);
    ctx.fillText(project.index, m * 0.6, m * 0.5 + n * 0.76);
    t.font(600, h * 0.125, -0.03);
    ctx.fillText(project.name, m, h - m);
    ctx.fillStyle = BLUE;
    ctx.textAlign = 'right';
    t.font(400, h * 0.075, -0.01);
    ctx.fillText(project.kind, w - m, h - m);
    ctx.textAlign = 'left';
  } else {
    // Poster: the name leads, one word per line; the number is cropped by the lower edge.
    const s = w * 0.2;
    t.font(300, s, -0.045);
    const lines = t.wrap(project.name, w - m * 2);
    let y = m + s * 0.8;
    for (const line of lines) { ctx.fillText(line, m, y); y += s * 0.98; }
    ctx.fillStyle = BLUE;
    t.font(500, w * 0.062, -0.01);
    ctx.fillText(project.kind, m, y - s * 0.3);
    ctx.fillStyle = INK;
    const n = w * 0.78;
    t.font(600, n, -0.07);
    ctx.textAlign = 'right';
    ctx.fillText(project.index, w - m * 0.5, h + n * 0.06);
    ctx.textAlign = 'left';
  }
};

const drawCaption = (project: ProtoProject): TypeDraw => (ctx, w, h, t) => {
  ctx.fillStyle = INK;
  t.font(300, h * 0.5, -0.04);
  ctx.fillText(project.index, 0, h * 0.7);
  const off = ctx.measureText(`${project.index} `).width + h * 0.25;
  t.font(600, h * 0.5, -0.03);
  ctx.fillText(project.name, off, h * 0.7);
  ctx.fillStyle = BLUE;
  t.font(400, h * 0.3, -0.01);
  ctx.textAlign = 'right';
  ctx.fillText(project.kind, w, h * 0.66);
  ctx.textAlign = 'left';
};

function useTypeTexture(width: number, height: number, draw: TypeDraw, invalidate: () => void) {
  const made = useMemo(() => createTypeTexture(width, height, draw, invalidate), [width, height, draw, invalidate]);
  useEffect(() => () => made.dispose(), [made]);
  return made.texture;
}

function GlassPanel({ project, stage, quality, invalidate }: { project: ProtoProject; stage: PanelStage; quality: Quality; invalidate: () => void }) {
  const [w, h] = stage.glass;
  const draw = useMemo(() => drawGlassType(project, stage.type), [project, stage.type]);
  const texture = useTypeTexture(w * PX_PER_UNIT, h * PX_PER_UNIT, draw, invalidate);
  return (
    <>
      <RoundedBox args={[w, h, 0.16]} radius={0.06} smoothness={quality === 'high' ? 4 : 2} castShadow receiveShadow>
        {quality === 'high' ? (
          <meshPhysicalMaterial color="#8ca9a3" transmission={1} roughness={0.38} thickness={0.6} ior={1.3} attenuationColor="#293638" attenuationDistance={1.6} clearcoat={0.6} clearcoatRoughness={0.25} envMapIntensity={1} />
        ) : (
          <meshPhysicalMaterial color="#2f3f41" transparent opacity={0.86} roughness={0.35} clearcoat={0.5} envMapIntensity={1} />
        )}
      </RoundedBox>
      <mesh position-z={0.09} renderOrder={2}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}

type Register = <K extends keyof PanelNodes>(index: number, part: K, value: PanelNodes[K]) => void;

function MediaPanel({
  index,
  project,
  stage,
  quality,
  invalidate,
  register,
}: {
  index: number;
  project: ProtoProject;
  stage: PanelStage;
  quality: Quality;
  invalidate: () => void;
  register: Register;
}) {
  const cover = project.media.cover!;
  const video = project.media.desktop;
  const w = stage.mediaW;
  const h = (w * cover.height) / cover.width;
  const margin = 0.26;
  const caption = 0.72;
  const frameW = w + margin * 2;
  const frameH = h + margin + caption;
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uMap: { value: null as THREE.Texture | null },
      uHasMap: { value: 0 },
      uIsVideo: { value: 0 },
      uReveal: { value: 0 },
      uSize: { value: new THREE.Vector2(w, h) },
      uRadius: { value: 0.09 },
      uImageAspect: { value: cover.width / cover.height },
      uVeil: { value: new THREE.Color('#293638') },
    }),
    [w, h, cover.width, cover.height],
  );
  const draw = useMemo(() => drawCaption(project), [project]);
  const captionTexture = useTypeTexture(w * PX_PER_UNIT, caption * 0.62 * PX_PER_UNIT, draw, invalidate);

  useEffect(() => {
    const mat = material.current;
    if (!mat) return;
    const u = mat.uniforms as typeof uniforms;
    register(index, 'reveal', u.uReveal);
    let disposed = false;
    let el: HTMLVideoElement | null = null;
    let videoTexture: THREE.VideoTexture | null = null;
    let coverTexture: THREE.Texture | null = null;
    let wanted = false;

    new THREE.TextureLoader().load(cover.src, (tex) => {
      if (disposed) { tex.dispose(); return; }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      coverTexture = tex;
      if (!videoTexture || !wanted) { u.uMap.value = tex; u.uIsVideo.value = 0; }
      u.uHasMap.value = 1;
      invalidate();
    });

    const showVideo = () => {
      if (!el || !videoTexture || !wanted) return;
      u.uMap.value = videoTexture;
      u.uIsVideo.value = 1;
      u.uImageAspect.value = el.videoWidth / Math.max(el.videoHeight, 1);
    };
    const showCover = () => {
      if (!coverTexture) return;
      u.uMap.value = coverTexture;
      u.uIsVideo.value = 0;
      u.uImageAspect.value = cover.width / cover.height;
    };

    // The real recording plays only while this panel is the one on stage (desktop tier only).
    const focus = (on: boolean) => {
      wanted = on;
      if (!video || quality !== 'high') return;
      if (on) {
        if (!el) {
          el = document.createElement('video');
          el.muted = true;
          el.loop = true;
          el.playsInline = true;
          el.preload = 'auto';
          const src = video.webm && el.canPlayType('video/webm') ? video.webm : video.mp4;
          if (!src) { el = null; return; }
          el.src = src;
          const v = el;
          v.addEventListener('playing', () => {
            if (disposed) return;
            if (!videoTexture) {
              videoTexture = new THREE.VideoTexture(v);
              videoTexture.colorSpace = THREE.SRGBColorSpace;
            }
            showVideo();
          });
        }
        el.play().catch(() => undefined);
        showVideo();
      } else {
        el?.pause();
        showCover();
        invalidate();
      }
    };
    register(index, 'focus', focus);

    return () => {
      disposed = true;
      register(index, 'reveal', null);
      register(index, 'focus', null);
      if (el) { el.pause(); el.removeAttribute('src'); el.load(); }
      videoTexture?.dispose();
      coverTexture?.dispose();
    };
  }, [index, cover.src, cover.width, cover.height, video, quality, invalidate, register]);

  return (
    <>
      {/* slate mount, like a print on a gallery board */}
      <RoundedBox args={[frameW, frameH, 0.18]} radius={0.07} smoothness={quality === 'high' ? 4 : 2} castShadow receiveShadow>
        <meshPhysicalMaterial color="#293638" roughness={0.42} clearcoat={0.8} clearcoatRoughness={0.2} envMapIntensity={0.9} />
      </RoundedBox>
      <mesh position={[0, (caption - margin) / 2, 0.095]}>
        <planeGeometry args={[w, h]} />
        <shaderMaterial ref={material} args={[{ uniforms, vertexShader: screenVertex, fragmentShader: screenFragment }]} fog toneMapped={false} alphaToCoverage />
      </mesh>
      <mesh position={[0, -frameH / 2 + caption * 0.5, 0.096]} renderOrder={2}>
        <planeGeometry args={[w, caption * 0.62]} />
        <meshBasicMaterial map={captionTexture} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}

export function Panels({
  projects,
  quality,
  invalidate,
  register,
}: {
  projects: readonly ProtoProject[];
  quality: Quality;
  invalidate: () => void;
  register: Register;
}) {
  return (
    <>
      {projects.slice(0, STAGES.length).map((project, i) => {
        const stage = STAGES[i]!;
        return (
          <group
            key={project.slug}
            ref={(g) => register(i, 'outer', g)}
            position={stage.p as unknown as THREE.Vector3Tuple}
            rotation={[THREE.MathUtils.degToRad(stage.r[0]), THREE.MathUtils.degToRad(stage.r[1]), THREE.MathUtils.degToRad(stage.r[2]), 'YXZ']}
          >
            <group ref={(g) => register(i, 'inner', g)}>
              {project.media.cover ? (
                <MediaPanel index={i} project={project} stage={stage} quality={quality} invalidate={invalidate} register={register} />
              ) : (
                <GlassPanel project={project} stage={stage} quality={quality} invalidate={invalidate} />
              )}
            </group>
          </group>
        );
      })}
    </>
  );
}

/** Where the finale happens: behind the starting point, on open floor. */
export const FINALE_TYPE: V3 = [-8.5, 0.012, 17.5];

/** The price as a ground graphic for the finale: giant type lying on the floor, lit and shadowed like the floor. */
export function FloorPrice({ price, perMonth, invalidate, register }: { price: string; perMonth: string; invalidate: () => void; register: (m: THREE.MeshStandardMaterial | null) => void }) {
  const draw = useMemo<TypeDraw>(
    () => (ctx, w, h, t) => {
      ctx.fillStyle = '#bf8058';
      const s = h * 0.96;
      t.font(600, s, -0.06);
      ctx.fillText(price, 0, h * 0.84);
      const pw = ctx.measureText(price).width;
      t.font(300, s * 0.2, -0.02);
      ctx.fillText(perMonth, pw + s * 0.05, h * 0.84);
    },
    [price, perMonth],
  );
  const texture = useTypeTexture(2048, 760, draw, invalidate);
  return (
    <mesh rotation-x={-Math.PI / 2} position={FINALE_TYPE as unknown as THREE.Vector3Tuple} scale={[1, 1.5, 1]} receiveShadow>
      <planeGeometry args={[12, 12 * (760 / 2048)]} />
      <meshStandardMaterial ref={register} map={texture} transparent opacity={0} depthWrite={false} roughness={0.5} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  );
}
