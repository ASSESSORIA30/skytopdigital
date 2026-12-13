'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { symbolPaths } from '@/components/brand/logo-data';
import { cameraAt, entranceCameraAt, D, PIECES, type Layout, type StageState } from './journey';

/**
 * The SkyTop symbol as four pieces of cut glass placed at different depths. Seen from the axis
 * camera (0, 0, D) they align into the symbol (anamorphic composition); seen from anywhere else
 * they are separate volumes. The camera path is a pure function of the scroll progress, so the
 * shot is identical going forwards or backwards and stays still when the scroll stops.
 *
 * Spaces: `vWorld` / `vNormal` are world space (uniform scale per piece, so mat3(modelMatrix) is a
 * valid normal transform); `vObjNormal` is the extruded geometry's own normal (z = face, 0 = side).
 */

const vertex = /* glsl */ `
  varying vec3 vWorld; varying vec3 vNormal; varying vec3 vObjNormal;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    // For non-uniform extrusion scale, correct the world-space normal using
    // the reciprocal squared lengths of the orthogonal model-matrix axes.
    mat3 axes = mat3(modelMatrix);
    vec3 lengths = vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
    vNormal = normalize(axes * (normal / max(lengths, vec3(0.00001))));
    vObjNormal = normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform vec3 uTint, uDeep; uniform float uAbsorb, uSweep, uFade, uIri, uEntrance;
  varying vec3 vWorld; varying vec3 vNormal; varying vec3 vObjNormal;
  const float TAU = 6.28318530718;

  // Cold daylight studio, world directions: pale sky, three soft-boxes, a navy horizon line for contrast.
  vec3 env(vec3 d) {
    float h = d.y;
    vec3 c = mix(vec3(0.92, 0.97, 1.0), vec3(0.2, 0.55, 0.98), smoothstep(-0.05, 0.9, h));
    c = mix(c, vec3(0.95, 0.98, 1.0), smoothstep(0.0, -0.6, h));
    c = mix(c, vec3(0.02, 0.15, 0.5), smoothstep(0.1, 0.0, abs(h + 0.05)) * 0.7);
    float box1 = smoothstep(0.14, 0.02, abs(d.x * 0.8 - d.y * 0.55 + 0.3)) * smoothstep(-0.3, 0.5, d.z);
    float box2 = smoothstep(0.06, 0.01, abs(d.y - 0.5 + d.x * 0.25));
    float box3 = smoothstep(0.09, 0.02, abs(d.x + 0.6 + d.y * 0.2)) * smoothstep(-0.2, 0.6, h + 0.5);
    c += vec3(1.0) * box1 + vec3(0.8, 0.95, 1.0) * box2 * 0.6 + vec3(0.5, 0.92, 1.0) * box3 * 0.5;
    float s = max(dot(d, normalize(vec3(0.45, 0.72, 0.52))), 0.0);
    c += vec3(1.0, 0.98, 0.94) * (pow(s, 140.0) * 2.5 + pow(s, 6.0) * 0.18);
    // Behind the glass: a deep electric gradient with two soft studio strips, so the faces read as
    // thick coloured glass and the cut edges stay the brightest thing in the frame.
    float behind = smoothstep(0.15, -0.75, d.z);
    vec3 back = mix(vec3(0.72, 0.88, 1.0), vec3(0.02, 0.3, 0.84), smoothstep(-0.45, 0.55, d.x * 0.55 - d.y * 0.8));
    back += vec3(0.9, 0.97, 1.0) * smoothstep(0.08, 0.0, abs(d.x * 0.9 + d.y * 0.35 - 0.18)) * 0.7;
    back += vec3(0.6, 0.9, 1.0) * smoothstep(0.05, 0.0, abs(d.x * 0.9 + d.y * 0.35 + 0.34)) * 0.45;
    return mix(c, back, behind * 0.88);
  }

  void main() {
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 N = normalize(vNormal);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float F = 0.04 + 0.96 * pow(1.0 - ndv, 4.0);
    vec3 refr = vec3(env(refract(-V, N, 0.68)).r, env(refract(-V, N, 0.71)).g, env(refract(-V, N, 0.75)).b);
    vec3 refl = env(reflect(-V, N));
    vec3 body = mix(refr * uTint, uDeep, pow(1.0 - ndv, 1.3) * uAbsorb);
    vec3 film = 0.5 + 0.5 * cos(TAU * (ndv * 1.2 + vec3(0.55, 0.64, 0.8)));
    vec3 col = mix(body, refl, F) + film * uIri * (1.0 - ndv);
    // The cut edge: sides and bevels (object normal not along z) catch a band of light that travels
    // across the composition (uSweep, world units along a diagonal).
    float side = 1.0 - abs(normalize(vObjNormal).z);
    float band = exp(-pow((dot(vWorld, normalize(vec3(0.75, -0.6, 0.28))) - uSweep) / 0.55, 2.0));
    col += vec3(1.0) * side * (0.18 + 1.25 * band);
    col += vec3(0.85, 0.96, 1.0) * (1.0 - side) * band * 0.22;
    col = mix(col, uDeep, side * 0.18 * uAbsorb);
    // The opening scene emphasises the actual cut sidewalls and specular bevels.
    vec3 studio = normalize(vec3(-0.45, 0.75, 0.65));
    float specular = pow(max(dot(reflect(-studio, N), V), 0.0), 28.0);
    vec3 glassEdge = mix(uDeep * 0.53, uTint * 1.17, 0.28 + 0.72 * F);
    col = mix(col, mix(col, glassEdge, side * 0.52) + vec3(0.8, 0.94, 1.0) * (specular * 0.65 + band * side * 0.46), uEntrance);
    float a = clamp(mix(0.84, 1.0, max(F, side * 0.6)), 0.0, 1.0) * uFade;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0) * a, a);
  }
`;

const SVG_CENTER = new THREE.Vector2(476, 485);
const SVG_SCALE = 1 / 260;

function geometryFor(d: string, depth: number, bevel: number, low: boolean) {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  const shapes = data.paths.flatMap((p) => SVGLoader.createShapes(p));
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: low ? 3 : 6,
    curveSegments: low ? 12 : 28,
  });
  geo.translate(-SVG_CENTER.x, -SVG_CENTER.y, -depth / 2);
  geo.scale(SVG_SCALE, SVG_SCALE, SVG_SCALE);
  // SVG is y-down: a 180° turn around X flips y without mirroring the winding.
  geo.rotateX(Math.PI);
  geo.computeVertexNormals();
  return geo;
}

const srgb = (hex: string) => new THREE.Color(hex).convertLinearToSRGB();

function Pieces({ state, layout, low, still, entrance = false }: { state: React.RefObject<StageState>; layout: Layout; low: boolean; still: boolean; entrance?: boolean }) {
  const { size, invalidate } = useThree();
  const meshes = useRef<(THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null)[]>([]);
  const built = useMemo(
    () =>
      PIECES.map((p) => {
        const geometry = geometryFor(symbolPaths[p.path], p.depth * (entrance ? 2.45 : 1), p.bevel * (entrance ? 1.18 : 1), low);
        const pivot = new THREE.Vector3();
        if (entrance) {
          geometry.computeBoundingBox();
          geometry.boundingBox?.getCenter(pivot);
          geometry.translate(-pivot.x, -pivot.y, -pivot.z);
        }
        return {
        p, geometry, pivot,
        material: new THREE.ShaderMaterial({
          vertexShader: vertex,
          fragmentShader: fragment,
          transparent: true,
          premultipliedAlpha: true,
          uniforms: {
            uTint: { value: srgb(p.tint) },
            uDeep: { value: srgb(p.deep) },
            uAbsorb: { value: p.absorb },
            uIri: { value: p.iri },
            uSweep: { value: -6 },
            uFade: { value: 1 },
            uEntrance: { value: entrance ? 1 : 0 },
          },
        }),
      }; }),
    [low, entrance],
  );
  useEffect(() => () => built.forEach((b) => { b.geometry.dispose(); b.material.dispose(); }), [built]);

  const smooth = useRef({ p: -1, sweep: -6, tx: 0, ty: 0 });
  const tmp = useRef({ pos: new THREE.Vector3(), target: new THREE.Vector3() });
  useEffect(() => { invalidate(); }, [size, layout, invalidate]);

  useFrame((frame, delta) => {
    const { pos, target } = tmp.current;
    const cam = frame.camera as THREE.PerspectiveCamera;
    const s = state.current;
    const m = smooth.current;
    // Critically damped follow: settles in ~0.25 s, never overshoots, so a stopped scroll is a still shot.
    const k = still ? 1 : 1 - Math.exp(-delta * 14);
    m.p = m.p < 0 ? s.p : m.p + (s.p - m.p) * k;
    if (Math.abs(s.p - m.p) < 1e-4) m.p = s.p;
    const shot = entrance ? entranceCameraAt(m.p, size.width / Math.max(1, size.height)) : cameraAt(m.p, layout);
    pos.set(...shot.pos);
    target.set(...shot.target);
    // A little parallax from the pointer on large screens (damped, zero at rest).
    m.tx += (s.px - m.tx) * Math.min(1, delta * 3);
    m.ty += (s.py - m.ty) * Math.min(1, delta * 3);
    pos.x += m.tx * 0.18 * shot.parallax;
    pos.y += m.ty * 0.12 * shot.parallax;
    cam.position.copy(pos);
    cam.up.set(Math.sin(shot.roll), Math.cos(shot.roll), 0);
    cam.lookAt(target);
    if (cam.fov !== shot.fov) { cam.fov = shot.fov; cam.updateProjectionMatrix(); }
    // Off-axis framing: move the subject on screen without changing the perspective.
    const e = cam.projectionMatrix.elements;
    cam.updateProjectionMatrix();
    e[8] = -shot.shift[0];
    e[9] = -shot.shift[1];
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

    // Light: one sweep along the edges on arrival, then the scroll carries it across the pieces.
    const intro = Math.min(1, (frame.clock.elapsedTime - s.born) / 2.6);
    const sweepTarget = still ? 0.6 : intro < 1 ? -4.5 + intro * 9 : 4.5 - Math.min(1, m.p / 0.5) * 9.5;
    m.sweep += (sweepTarget - m.sweep) * (intro < 1 ? 1 : Math.min(1, delta * 4));
    const spread = THREE.MathUtils.smoothstep(m.p, 0.025, 0.53);
    const depth = THREE.MathUtils.smoothstep(m.p, 0.08, 0.62);
    const portrait = size.width / Math.max(1, size.height) < 0.85;
    const offsets = [[-2.65, 2.15, -3.2], [2.4, 0.6, 2.25], [-1.8, -2.35, -1.8], [2.1, -1.35, 3.15]] as const;
    const angles = [[-0.60, -1.04, -0.24], [0.72, 0.92, 0.36], [0.92, -0.77, -0.40], [-0.74, 1.08, 0.34]] as const;
    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      if (entrance) {
        const offset = offsets[i]!, angle = angles[i]!, piece = built[i]!;
        const k = (D - piece.p.z) / D;
        // Each solid turns about its own centre rather than about the centre of the whole logo.
        mesh.position.set(piece.pivot.x * k + offset[0] * spread * (portrait ? .62 : 1),
          piece.pivot.y * k + offset[1] * spread, piece.p.z + piece.pivot.z * k + offset[2] * depth);
        mesh.rotation.set(angle[0] * spread, angle[1] * spread, angle[2] * spread);
        mesh.scale.set(k, k, k * THREE.MathUtils.lerp(1 / 2.45, 1, depth));
        mesh.renderOrder = 0;
      }
      const u = mesh.material.uniforms;
      u.uSweep!.value = m.sweep;
      // Pieces the camera flies through fade before they cross the near plane.
      const dist = cam.position.distanceTo(mesh.position) - PIECES[i]!.radius;
      u.uFade!.value = THREE.MathUtils.smoothstep(dist, 0.4, 2.2) * (entrance ? 1 - THREE.MathUtils.smoothstep(m.p, 0.76, 1) : 1);
    });
  });

  return (
    <group>
      {built.map(({ p, geometry, material, pivot }, i) => {
        const k = (D - p.z) / D;
        return (
          <mesh
            key={p.path}
            ref={(el) => { meshes.current[i] = el as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null; }}
            geometry={geometry}
            material={material}
            position={[pivot.x * k, pivot.y * k, p.z + pivot.z * k]}
            scale={entrance ? [k, k, k / 2.45] : k}
            renderOrder={entrance ? 0 : i}
          />
        );
      })}
      {!entrance && <ContactShadows position={[0, -2.75, -0.6]} scale={[16, 12]} far={6} blur={2.6} opacity={0.42} resolution={low ? 256 : 512} frames={1} color="#062a6b" />}
    </group>
  );
}

/** Signal only after a frame with the actual glass geometry has been rendered. */
function EntranceFrameReady({ onReady }: { onReady?: () => void }) {
  const callback = useRef(onReady);
  const frames = useRef(0);
  const sent = useRef(false);
  const raf = useRef(0);
  useEffect(() => { callback.current = onReady; }, [onReady]);
  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current); }, []);
  useFrame(({ gl, size }) => {
    if (sent.current || size.width < 1 || size.height < 1 || gl.getContext().isContextLost()) return;
    if (++frames.current < 2) return;
    sent.current = true;
    // R3F useFrame runs before rendering. The following animation frame is after this draw.
    raf.current = requestAnimationFrame(() => { raf.current = 0; callback.current?.(); });
  });
  return null;
}

export default function SymbolScene({ state, tier, layout, still, capture, onReady, entrance = false }: { state: React.RefObject<StageState>; tier: 'low' | 'high'; layout: Layout; still: boolean; capture?: boolean; onReady?: () => void; entrance?: boolean }) {
  return (
    <Canvas
      dpr={tier === 'high' ? [1, 1.75] : [1, 1.5]}
      camera={{ position: [0, 0, D], fov: 32, near: 0.08, far: 60 }}
      gl={{ antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: Boolean(capture) }}
      frameloop={still ? 'demand' : 'always'}
      flat
      onCreated={() => { if (!entrance) onReady?.(); }}
      aria-hidden
    >
      <Pieces state={state} layout={layout} low={tier === 'low'} still={still} entrance={entrance} />
      {entrance && <EntranceFrameReady onReady={onReady} />}
    </Canvas>
  );
}
