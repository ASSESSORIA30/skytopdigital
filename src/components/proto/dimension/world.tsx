'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import type { Quality } from './config';
import { jointFragment, jointVertex, skyFragment, skyVertex } from './shaders';

/** Direction TO the key light (world space): low and from the side (left), so every volume shows a lit face and a shaded one. */
export const SUN = new THREE.Vector3(-0.86, 0.46, 0.26).normalize();

/**
 * Palette: graphite #171B1C (ground and air), slate #293638 (volumes), mineral green #8CA9A3 (glass),
 * copper #BF8058 (reflections), ivory #F2EBE1 (type).
 * The haze every distance dissolves into: fog colour and sky horizon are the same value, so there is no horizon seam.
 */
export const HAZE = '#1d2324';

function skyUniforms(sun: number) {
  return {
    uHorizon: { value: new THREE.Color(HAZE) },
    uMid: { value: new THREE.Color('#191e1f') },
    uZenith: { value: new THREE.Color('#121516') },
    uSunDir: { value: SUN.clone() },
    uSun: { value: sun },
  };
}

/** Gradient dome that travels with the camera: the graphite haze every slab stands against. */
export function Sky() {
  const mesh = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(() => skyUniforms(1), []);
  useFrame(({ camera }) => {
    mesh.current?.position.copy(camera.position);
  });
  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[240, 32, 16]} />
      <shaderMaterial args={[{ uniforms, vertexShader: skyVertex, fragmentShader: skyFragment }]} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * Image-based light built in the page (no HDR download): the dark sky, a tall ivory strip on the key
 * side, copper strips behind and on the right for the reflections on metal and lacquer, and a cool
 * mineral card low on the far side. Rendered once into a cube map.
 */
export function Daylight({ quality }: { quality: Quality }) {
  const uniforms = useMemo(() => skyUniforms(0), []);
  return (
    <Environment resolution={quality === 'high' ? 256 : 128} frames={1}>
      <mesh scale={50}>
        <sphereGeometry args={[1, 32, 16]} />
        <shaderMaterial args={[{ uniforms, vertexShader: skyVertex, fragmentShader: skyFragment }]} side={THREE.BackSide} toneMapped={false} />
      </mesh>
      {/* floor bounce: the dark ground gives the undersides almost nothing back */}
      <mesh rotation-x={Math.PI / 2} position-y={-6} scale={90}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial color="#171b1c" side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <Lightformer form="rect" intensity={0.5} color="#8ca9a3" position={[0, 14, 2]} rotation-x={Math.PI / 2} scale={[26, 14, 1]} />
      <Lightformer form="rect" intensity={5} color="#f2ebe1" position={[SUN.x * 20, SUN.y * 20, SUN.z * 20]} target={[0, 0, 0]} scale={[4, 14, 1]} />
      <Lightformer form="rect" intensity={1.5} color="#bf8058" position={[17, 12, -2]} rotation-y={-Math.PI / 2} scale={[7, 4, 1]} />
      <Lightformer form="rect" intensity={1.4} color="#8ca9a3" position={[0, 3, -18]} scale={[26, 2.5, 1]} />
      <Lightformer form="rect" intensity={1.1} color="#8ca9a3" position={[12, 1, 14]} target={[0, 0, 0]} scale={[14, 3, 1]} />
    </Environment>
  );
}

/**
 * Polished limestone floor. Desktop: a planar reflection (blurred with roughness) so every slab
 * stands on its own image; phones: plain glossy floor. Both receive the soft sun shadows and carry
 * the hairline joints.
 */
export function Floor({ quality }: { quality: Quality }) {
  const joints = useMemo(() => ({ uCell: { value: 6 }, uJoint: { value: new THREE.Color('#33403f') }, uOpacity: { value: 0.55 } }), []);
  return (
    <group position={[0, 0, -20]}>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[260, 48]} />
        {quality === 'high' ? (
          <MeshReflectorMaterial
            resolution={512}
            blur={[420, 140]}
            mixBlur={1}
            mixStrength={0.62}
            mirror={0.58}
            mixContrast={1}
            depthScale={0}
            roughness={0.55}
            metalness={0}
            color="#20282a"
            envMapIntensity={0.2}
          />
        ) : (
          <meshStandardMaterial color="#171c1d" roughness={0.42} envMapIntensity={0.6} />
        )}
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} renderOrder={1}>
        <circleGeometry args={[120, 32]} />
        <shaderMaterial args={[{ uniforms: joints, vertexShader: jointVertex, fragmentShader: jointFragment }]} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

const focus = new THREE.Vector3();

/**
 * Key light: one low side light with a soft shadow map, plus a copper rim from behind on the right. The shadow frustum follows the point the
 * camera looks at (snapped to whole texels so the shadow edges never crawl).
 */
export function Sun({ quality, frameRef }: { quality: Quality; frameRef: React.RefObject<{ focus: THREE.Vector3 } | null> }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const size = quality === 'high' ? 2048 : 1024;
  const extent = 26;
  useFrame(() => {
    const l = light.current;
    const target = frameRef.current?.focus;
    if (!l || !target) return;
    const texel = (extent * 2) / size;
    focus.copy(target);
    focus.x = Math.round(focus.x / texel) * texel;
    focus.z = Math.round(focus.z / texel) * texel;
    focus.y = 0;
    l.target.position.copy(focus);
    l.position.copy(focus).addScaledVector(SUN, 70);
    l.target.updateMatrixWorld();
  });
  return (
    <>
      <hemisphereLight args={['#8ca9a3', '#171b1c', 0.35]} />
      <directionalLight position={[12, 16, -12]} intensity={0.35} color="#bf8058" />
      <directionalLight
        ref={light}
        castShadow
        intensity={3.6}
        color="#eee9e1"
        shadow-mapSize={[size, size]}
        shadow-camera-left={-extent}
        shadow-camera-right={extent}
        shadow-camera-top={extent}
        shadow-camera-bottom={-extent}
        shadow-camera-near={10}
        shadow-camera-far={140}
        shadow-bias={-0.0005}
        shadow-normalBias={0.06}
        shadow-radius={quality === 'high' ? 4 : 2.5}
        shadow-intensity={0.85}
      />
    </>
  );
}
