'use client';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { symbolPaths } from '@/components/brand/logo-data';
import type { HeroStage, Quality, V3 } from './config';

/**
 * The four pieces of the SkyTop symbol as monumental slabs.
 * Geometry lives in "unit symbol" space (symbol height = 1, y up, centred on each piece), so one
 * geometry serves every layout: the group scale is depth factor × symbol height.
 */
export type SlabId = 'base' | 'ribbon' | 'core' | 'peak';

interface Gradient { a: readonly [number, number]; b: readonly [number, number]; stops: readonly (readonly [number, string])[] }

export interface SlabDef {
  id: SlabId;
  d: string;
  /** Linear gradient in the symbol's 960 px space, exactly as in the brand SVG. */
  gradient: Gradient;
  /** Anamorphic depth factor: 1 = on the virtual symbol plane, >1 farther (and bigger), <1 closer. */
  depth: number;
  /** Thickness in unit-symbol space. */
  thickness: number;
  /** How the slab hangs before it finds its place (degrees around Y) and its idle phase. */
  introYaw: number;
  phase: number;
}

export const SLABS: readonly SlabDef[] = [
  { id: 'base', d: symbolPaths.base, depth: 0.55, thickness: 0.085, introYaw: -64, phase: 0.0,
    gradient: { a: [40, 930], b: [860, 680], stops: [[0, '#1f2a2c'], [1, '#3e5053']] } },
  { id: 'ribbon', d: symbolPaths.ribbon, depth: 1, thickness: 0.06, introYaw: 48, phase: 1.7,
    gradient: { a: [300, 520], b: [780, 770], stops: [[0, '#93a9a8'], [0.55, '#5f7678'], [1, '#3a4c4f']] } },
  { id: 'core', d: symbolPaths.core, depth: 1.5, thickness: 0.07, introYaw: -38, phase: 3.1,
    gradient: { a: [640, 400], b: [850, 700], stops: [[0, '#d99a70'], [0.5, '#bf8058'], [1, '#7a4b31']] } },
  { id: 'peak', d: symbolPaths.peak, depth: 2.1, thickness: 0.05, introYaw: 30, phase: 4.6,
    gradient: { a: [620, 60], b: [200, 620], stops: [[0, '#d6e4e0'], [1, '#8ca9a3']] } },
];

const PX = 910; // the brand viewBox is "20 30 910 910"
const CX = 475;
const CY = 485;

function shapesFrom(d: string) {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  return data.paths.flatMap((p) => SVGLoader.createShapes(p));
}

function gradientColor(g: Gradient, x: number, y: number, out: THREE.Color, c0: THREE.Color, c1: THREE.Color) {
  const dx = g.b[0] - g.a[0];
  const dy = g.b[1] - g.a[1];
  const t = THREE.MathUtils.clamp(((x - g.a[0]) * dx + (y - g.a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
  let lo = g.stops[0]!;
  let hi = g.stops[g.stops.length - 1]!;
  for (let i = 0; i < g.stops.length - 1; i++) {
    if (t >= g.stops[i]![0] && t <= g.stops[i + 1]![0]) { lo = g.stops[i]!; hi = g.stops[i + 1]!; break; }
  }
  const k = hi[0] === lo[0] ? 0 : (t - lo[0]) / (hi[0] - lo[0]);
  return out.copy(c0.set(lo[1])).lerp(c1.set(hi[1]), k);
}

export interface BuiltSlab { geometry: THREE.BufferGeometry; /** Piece centre in unit-symbol space (x right, y up). */ centre: readonly [number, number] }

export function buildSlab(def: SlabDef, detail: number): BuiltSlab {
  const bevel = 7;
  const depth = def.thickness * PX;
  let geo: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shapesFrom(def.d), {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel, // keep the silhouette exactly on the brand outline
    bevelSegments: detail > 1 ? 4 : 2,
    curveSegments: detail > 1 ? 24 : 12,
  });

  // Brand gradient baked as vertex colours: a linear gradient is affine, so it interpolates exactly.
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const c0 = new THREE.Color();
  const c1 = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    gradientColor(def.gradient, pos.getX(i), pos.getY(i), c, c0, c1);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  geo.translate(-CX, -CY, -depth / 2);
  geo.scale(1 / PX, 1 / PX, 1 / PX);
  // SVG is y-down: a half turn around X flips y without mirroring, so the winding stays valid.
  geo.rotateX(Math.PI);
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const cx = (bb.min.x + bb.max.x) / 2;
  const cy = (bb.min.y + bb.max.y) / 2;
  geo.translate(-cx, -cy, 0);
  // Smooth the curved walls, keep the bevel edges crisp.
  const creased = toCreasedNormals(geo, Math.PI / 5);
  if (creased !== geo) geo.dispose();
  geo = creased;
  geo.computeBoundingSphere();
  return { geometry: geo, centre: [cx, cy] };
}

/** World pose of a slab when the symbol reads as aligned from the hero viewpoint. */
export function alignedPose(def: SlabDef, centre: readonly [number, number], hero: HeroStage): { p: V3; s: number } {
  const [cx, cy, cz] = hero.cam;
  const qx = hero.logo[0] + centre[0] * hero.logoH;
  const qy = hero.logo[1] + centre[1] * hero.logoH;
  const qz = hero.logo[2];
  return {
    p: [cx + def.depth * (qx - cx), cy + def.depth * (qy - cy), cz + def.depth * (qz - cz)],
    s: def.depth * hero.logoH,
  };
}

export interface SlabNodes { outer: THREE.Group | null; inner: THREE.Group | null }

function SlabMaterial({ id, quality }: { id: SlabId; quality: Quality }) {
  if (id === 'peak') {
    return quality === 'high' ? (
      // Mineral glass: the only clear transmissive piece of the symbol.
      <meshPhysicalMaterial
        vertexColors
        transmission={0.55}
        thickness={0.07}
        ior={1.45}
        roughness={0.1}
        attenuationColor="#8ca9a3"
        attenuationDistance={4}
        clearcoat={1}
        clearcoatRoughness={0.03}
        iridescence={0.35}
        iridescenceIOR={1.3}
        specularIntensity={1}
        envMapIntensity={1.7}
      />
    ) : (
      <meshPhysicalMaterial vertexColors transparent opacity={0.88} roughness={0.08} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.3} />
    );
  }
  if (id === 'ribbon') {
    // Lacquered slate: a lighter slate under a clear coat that carries the copper reflections.
    return (
      <meshPhysicalMaterial
        vertexColors
        roughness={0.32}
        clearcoat={1}
        clearcoatRoughness={0.18}
        iridescence={quality === 'high' ? 0.55 : 0}
        iridescenceIOR={1.28}
        iridescenceThicknessRange={[180, 420]}
        sheen={0.6}
        sheenRoughness={0.4}
        sheenColor="#8ca9a3"
        envMapIntensity={1.35}
      />
    );
  }
  // Honed slate and polished copper.
  return (
    <meshPhysicalMaterial
      vertexColors
      roughness={id === 'core' ? 0.28 : 0.82}
      metalness={id === 'core' ? 0.86 : 0.02}
      clearcoat={id === 'core' ? 0.28 : 0.06}
      clearcoatRoughness={0.26}
      envMapIntensity={id === 'core' ? 1.8 : 1.15}
    />
  );
}

export function Slabs({
  built,
  hero,
  quality,
  register,
}: {
  built: readonly BuiltSlab[];
  hero: HeroStage;
  quality: Quality;
  register: (index: number, part: keyof SlabNodes, node: THREE.Group | null) => void;
}) {
  return (
    <>
      {SLABS.map((def, i) => {
        const b = built[i]!;
        const pose = alignedPose(def, b.centre, hero);
        return (
          <group key={def.id} ref={(g) => register(i, 'outer', g)} position={pose.p as unknown as THREE.Vector3Tuple} scale={pose.s} rotation-order="YXZ">
            <group ref={(g) => register(i, 'inner', g)}>
              <mesh geometry={b.geometry} castShadow receiveShadow>
                <SlabMaterial id={def.id} quality={quality} />
              </mesh>
            </group>
          </group>
        );
      })}
    </>
  );
}

/** Builds the four geometries once and releases them with the scene. */
export function useBuiltSlabs(quality: Quality): readonly BuiltSlab[] {
  const built = useMemo(() => SLABS.map((def) => buildSlab(def, quality === 'high' ? 2 : 1)), [quality]);
  useEffect(() => () => built.forEach((b) => b.geometry.dispose()), [built]);
  return built;
}
