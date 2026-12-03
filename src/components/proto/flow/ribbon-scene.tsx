'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * FLOW — the SkyTop ribbon.
 *
 * The fold of the logo becomes a living band of liquid glass. Everything is procedural: the ribbon is
 * a flat grid whose vertices are placed on the GPU along an analytic curve (four "poses" that morph
 * with scroll), framed and twisted in the vertex shader, displaced by a slow organic flow and by the
 * pointer. The fragment shader fakes thick glass against a procedural daylight studio (refraction,
 * reflection of soft-boxes, Fresnel, thin-film iridescence, absorption at grazing angles).
 * No textures, no post-processing: one draw call per strand.
 *
 * Spaces: positions/normals are in world space (the mesh has an identity model matrix).
 */

export interface FlowState {
  /** 0 hero fold · 1 diagonal sweep · 2 arcs behind the work · 3 Möbius ring around the price */
  pose: number;
  /** 0..1 intro draw-in */
  grow: number;
  /** 0..1 extra energy (e.g. while hovering a project) */
  energy: number;
  /** pointer in normalised device coordinates (-1..1), written by the page (the canvas ignores events) */
  px: number;
  py: number;
}

const vertex = /* glsl */ `
  uniform float uTime, uPose, uGrow, uEnergy;
  uniform vec2 uView;          // visible world size at z = 0
  uniform vec3 uPointer;       // xy world position, z = strength
  uniform float uWidth, uOffsetR, uOffsetPhase, uTurns, uTwistAdd, uU0, uBulge;
  varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv; varying float vFacing;
  const float TAU = 6.28318530718;

  // One analytic curve per pose. u in [0,1]. V = visible world size, so poses adapt to any aspect.
  vec3 poseCurve(int i, float u) {
    vec2 V = uView; float a = u * TAU;
    float portrait = step(V.x, V.y * 0.8);
    if (i == 0) {            // the fold: a tall S on the right, like the ribbon of the symbol
      float cx = mix(0.24, 0.3, portrait), ax = mix(0.15, 0.17, portrait);
      return vec3((cx + ax * sin(a * 0.95 + 0.5)) * V.x, (0.66 - 1.32 * u) * V.y, 1.1 * sin(a * 1.0 + 1.3));
    } else if (i == 1) {     // a long sweep under the statement (lower on phones, where the text is full-width)
      float y = mix((0.02 - 0.5 * u) + 0.13 * sin(a * 1.4 + 0.3), -0.36 + 0.07 * sin(a * 1.4 + 0.3), portrait);
      return vec3((u - 0.5) * 1.7 * V.x, y * V.y, 1.3 * sin(a + 0.6));
    } else if (i == 2) {     // two calm arcs that weave behind the work frames
      float y = mix(-0.34 + 0.2 * sin(a - 0.6) + 0.5 * (u - 0.5), -0.4 + 0.06 * sin(a - 0.6) + 0.14 * (u - 0.5), portrait);
      return vec3((0.5 - u) * 1.8 * V.x, y * V.y, -0.6 + 0.9 * sin(a * 1.5));
    }
    // the ring around the price (closed: a Möbius band), wide on desktop, tall-ish on phones
    vec2 R = mix(vec2(0.37 * V.x, 0.4 * V.y), vec2(0.47 * V.x, 0.27 * V.y), portrait);
    return vec3(R.x * cos(a - 1.2), R.y * sin(a - 1.2) + 0.01 * V.y, 0.5 * sin(a * 2.0));
  }
  float poseTurns(int i) { return i == 0 ? 0.5 : i == 1 ? 1.0 : i == 2 ? 0.75 : 0.5; }

  vec3 center(float u, out float twist) {
    float p = clamp(uPose, 0.0, 3.0);
    int i0 = int(floor(p)); int i1 = min(i0 + 1, 3);
    float f = smoothstep(0.0, 1.0, fract(p)); if (p >= 3.0) f = 0.0;
    vec3 c = mix(poseCurve(i0, u), poseCurve(i1, u), f);
    float a = u * TAU, t = uTime;
    float transit = sin(f * 3.14159);                 // extra life while morphing
    float ring = smoothstep(2.4, 3.0, p);             // the ring keeps its shape cleaner
    float amp = (0.16 + 0.22 * transit + 0.1 * uEnergy) * (1.0 - 0.6 * ring);
    // in the ring every frequency snaps to an integer so the band closes without a seam
    c += amp * vec3(sin(a * 2.0 + t * 0.45), 0.6 * sin(a * mix(1.6, 2.0, ring) - t * 0.38 + 1.3), 1.4 * sin(a * mix(2.6, 3.0, ring) + t * 0.52));
    twist = TAU * mix(poseTurns(i0), poseTurns(i1), f) * u + 0.35 * sin(a * mix(1.5, 2.0, ring) + t * 0.4) + t * 0.12 + uTwistAdd;
    // pointer: the band leans away from the cursor and rolls
    vec2 d = c.xy - uPointer.xy; float r = 0.26 * min(uView.x, uView.y) + 0.4;
    float pf = exp(-dot(d, d) / (r * r)) * uPointer.z;
    c.xy += normalize(d + 1e-4) * pf * 0.55; c.z += pf * 0.9; twist += pf * 1.6;
    return c;
  }

  void main() {
    float u = clamp(uv.x + uU0, 0.0, 1.0); float v = uv.y - 0.5;
    float tw, twA, twB; float e = 0.004;
    vec3 c = center(u, tw);
    vec3 T = normalize(center(min(u + e, 1.0), twA) - center(max(u - e, 0.0), twB));
    vec3 B = cross(T, vec3(0.0, 0.0, 1.0)); B = normalize(length(B) < 1e-3 ? vec3(1.0, 0.0, 0.0) : B);
    vec3 N = normalize(cross(B, T));
    // companion strands wind around the main curve
    float th = u * TAU * uTurns + uOffsetPhase + uTime * 0.18;
    c += (cos(th) * B + sin(th) * N) * uOffsetR;
    vec3 W = cos(tw) * B + sin(tw) * N;
    float ring = smoothstep(2.6, 3.0, uPose);
    float ends = smoothstep(0.0, 0.07, u) * smoothstep(1.0, 0.93, u);
    float draw = smoothstep(uGrow * 1.12, uGrow * 1.12 - 0.1, u);     // intro: the band draws itself
    float width = uWidth * mix(ends, 1.0, ring) * (1.0 - 0.42 * ring) * mix(1.0, 0.62, step(uView.x, uView.y * 0.8)) * draw * (0.86 + 0.14 * sin(u * TAU * 3.0 + uTime * 0.3));
    vec3 Nw = normalize(cross(T, W));
    vec3 pos = c + W * v * width + Nw * (0.25 - v * v) * width * uBulge;
    vNormal = normalize(Nw + W * v * 2.0 * uBulge * 1.6); vWorld = pos; vUv = vec2(u, uv.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform vec3 uTint, uDeep; uniform float uIri, uAbsorb, uBlur, uTime;
  varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv;
  const float TAU = 6.28318530718;

  // Procedural daylight studio: sky dome, bright floor, a dark horizon line for contrast,
  // three soft-boxes and a sun. d is a world direction.
  vec3 env(vec3 d, float blur) {
    float h = d.y;
    vec3 c = mix(vec3(0.9, 0.96, 1.0), vec3(0.16, 0.5, 0.98), smoothstep(-0.02, 0.9, h));
    c = mix(c, vec3(0.93, 0.97, 1.0), smoothstep(0.02, -0.6, h));
    c = mix(c, vec3(0.0, 0.16, 0.62), smoothstep(0.13 + blur, 0.0, abs(h + 0.04)) * 0.75);             // horizon
    float box1 = smoothstep(0.15 + blur, 0.02, abs(d.x * 0.8 - d.y * 0.55 + 0.32)) * smoothstep(-0.3, 0.5, d.z);
    float box2 = smoothstep(0.06 + blur, 0.01, abs(d.y - 0.52 + d.x * 0.25));
    float box3 = smoothstep(0.1 + blur, 0.02, abs(d.x + 0.62 + d.y * 0.2)) * smoothstep(-0.2, 0.6, h + 0.5);
    c += vec3(1.0) * box1 * 0.95 + vec3(0.8, 0.95, 1.0) * box2 * 0.6 + vec3(0.55, 0.93, 1.0) * box3 * 0.5;
    float s = max(dot(d, normalize(vec3(0.45, 0.72, 0.52))), 0.0);
    c += vec3(1.0, 0.98, 0.93) * (pow(s, 160.0) * 3.0 * (1.0 - blur * 3.0) + pow(s, 7.0) * 0.2);
    c = mix(c, vec3(0.0, 0.25, 0.9), smoothstep(0.2, 0.95, -d.z) * smoothstep(0.4, -0.5, h) * 0.65);     // electric depth behind
    return c;
  }

  void main() {
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 N = normalize(vNormal); if (dot(N, V) < 0.0) N = -N;
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float F = 0.04 + 0.96 * pow(1.0 - ndv, 4.0);
    // dispersion: each channel bends a little differently through the glass
    vec3 refr = vec3(env(refract(-V, N, 0.70), uBlur).r, env(refract(-V, N, 0.73), uBlur).g, env(refract(-V, N, 0.77), uBlur).b);
    vec3 refl = env(reflect(-V, N), uBlur);
    vec3 body = refr * uTint;
    body = mix(body, uDeep, pow(1.0 - ndv, 1.4) * uAbsorb);          // thicker glass at grazing angles
    vec3 film = 0.5 + 0.5 * cos(TAU * (ndv * 1.3 + vUv.x * 0.7 + uTime * 0.01 + vec3(0.52, 0.62, 0.78)));
    vec3 col = mix(body, refl, F) + film * uIri * (1.0 - ndv);
    float e = abs(vUv.y - 0.5);
    col += vec3(1.0) * smoothstep(0.455, 0.5, e) * 0.5;               // polished edge catches the light
    col = mix(col, uDeep, smoothstep(0.36, 0.44, e) * smoothstep(0.47, 0.44, e) * 0.22 * uAbsorb); // inner bevel
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

interface StrandDef {
  width: number; bulge: number; offsetR: number; phase: number; turns: number; twist: number; u0: number;
  tint: string; deep: string; iri: number; absorb: number; blur: number; segU: number; segV: number;
}

const STRANDS: StrandDef[] = [
  // main: sky-blue liquid glass
  { width: 1.3, bulge: 0.55, offsetR: 0, phase: 0, turns: 0, twist: 0, u0: 0, tint: '#bce9ff', deep: '#0864d7', iri: 0.22, absorb: 0.62, blur: 0, segU: 360, segV: 18 },
  // pearl: frosted white band, the "S" of the logo
  { width: 0.55, bulge: 0.35, offsetR: 0.5, phase: 1.2, turns: 2, twist: 1.1, u0: 0, tint: '#ffffff', deep: '#9fd2ff', iri: 0.12, absorb: 0.3, blur: 0.12, segU: 300, segV: 8 },
  // accent: a thin electric line
  { width: 0.1, bulge: 0.9, offsetR: 0.78, phase: 3.6, turns: 3, twist: 2.4, u0: 0, tint: '#00c8ee', deep: '#092c69', iri: 0.05, absorb: 0.85, blur: 0.02, segU: 300, segV: 4 },
];

function Strand({ def, shared, low }: { def: StrandDef; shared: Record<string, THREE.IUniform>; low: boolean }) {
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, Math.round(def.segU * (low ? 0.6 : 1)), def.segV), [def, low]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        side: THREE.DoubleSide,
        uniforms: {
          ...shared,
          uWidth: { value: def.width }, uBulge: { value: def.bulge }, uOffsetR: { value: def.offsetR }, uOffsetPhase: { value: def.phase }, uTurns: { value: def.turns },
          uTwistAdd: { value: def.twist }, uU0: { value: def.u0 },
          uTint: { value: new THREE.Color(def.tint).convertLinearToSRGB() }, uDeep: { value: new THREE.Color(def.deep).convertLinearToSRGB() },
          uIri: { value: def.iri }, uAbsorb: { value: def.absorb }, uBlur: { value: def.blur },
        },
      }),
    [def, shared],
  );
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  // The vertex shader moves every vertex: bounds are meaningless, so never cull.
  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}

function Ribbons({ stateRef, still, low }: { stateRef: React.RefObject<FlowState>; still: boolean; low: boolean }) {
  const { viewport, invalidate } = useThree();
  const shared = useMemo<Record<string, THREE.IUniform>>(
    () => ({ uTime: { value: 0 }, uPose: { value: 0 }, uGrow: { value: 0 }, uEnergy: { value: 0 }, uView: { value: new THREE.Vector2(8, 5) }, uPointer: { value: new THREE.Vector3(0, 0, 0) } }),
    [],
  );
  const smooth = useRef({ x: 0, y: 0, f: 0, lx: 0, ly: 0 });
  const group = useRef<THREE.Group>(null);
  useEffect(() => { if (still) invalidate(); }, [still, invalidate]);
  useFrame((state, delta) => {
    // The strands share the same uniform objects: writing through the first material updates all.
    const first = group.current?.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
    if (!first) return;
    const u = first.material.uniforms as Record<string, THREE.IUniform>;
    const s = stateRef.current;
    (u.uView!.value as THREE.Vector2).set(viewport.width, viewport.height);
    u.uPose!.value = s.pose;
    u.uGrow!.value = still ? 1 : s.grow;
    u.uEnergy!.value += (s.energy - u.uEnergy!.value) * Math.min(1, delta * 3);
    if (still) { u.uTime!.value = 4; return; }
    u.uTime!.value = state.clock.elapsedTime;
    // pointer with weight: follows with damping; strength rises with movement and decays at rest
    const m = smooth.current; const k = 1 - Math.pow(0.002, delta);
    const tx = (s.px * viewport.width) / 2, ty = (s.py * viewport.height) / 2;
    const speed = Math.hypot(tx - m.lx, ty - m.ly); m.lx = tx; m.ly = ty;
    m.x += (tx - m.x) * k; m.y += (ty - m.y) * k;
    m.f += (Math.min(1, 0.35 + speed * 6) - m.f) * Math.min(1, delta * 2.5);
    (u.uPointer!.value as THREE.Vector3).set(m.x, m.y, m.f);
  });
  return (
    <group ref={group}>
      {STRANDS.map((def, i) => <Strand key={i} def={def} shared={shared} low={low} />)}
    </group>
  );
}

export default function RibbonScene({ stateRef, tier, still, onReady }: { stateRef: React.RefObject<FlowState>; tier: 'low' | 'high'; still: boolean; onReady?: () => void }) {
  return (
    <Canvas
      dpr={tier === 'high' ? [1, 1.55] : [1, 1.15]}
      camera={{ position: [0, 0, 8], fov: 35, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: still }}
      frameloop={still ? 'demand' : 'always'}
      flat
      onCreated={onReady}
      aria-hidden
    >
      <Ribbons stateRef={stateRef} still={still} low={tier === 'low'} />
    </Canvas>
  );
}
