'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { Quality } from './config';
import { floorFragmentMain, floorFragmentPars, floorVertexMain, floorVertexPars, skyFragment, skyVertex } from './shaders';

/** Direction TO the sun (world space). Low-ish and from the front-left, so shadows fall long, back and right. */
export const SUN = new THREE.Vector3(-0.52, 0.74, 0.42).normalize();

export const HAZE = '#e9f2fb';

function skyUniforms(sun: number) {
  return {
    uHorizon: { value: new THREE.Color('#eef5fc') },
    uMid: { value: new THREE.Color('#cfe5fa') },
    uZenith: { value: new THREE.Color('#86bff0') },
    uSunDir: { value: SUN.clone() },
    uSun: { value: sun },
  };
}

/** Gradient dome that travels with the camera: the sky-blue haze every slab stands against. */
export function Sky() {
  const mesh = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(() => skyUniforms(1), []);
  useFrame(({ camera }) => {
    mesh.current?.position.copy(camera.position);
  });
  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[240, 32, 16]} />
      <shaderMaterial args={[{ uniforms, vertexShader: skyVertex, fragmentShader: skyFragment }]} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  );
}

/**
 * Image-based light built in the page (no HDR download): the same sky gradient, a broad overcast
 * softbox, the sun as a small hot card and two blue cards so glossy slabs pick up brand colour.
 * Rendered once into a cube map.
 */
export function Daylight({ quality }: { quality: Quality }) {
  const uniforms = useMemo(() => skyUniforms(0), []);
  return (
    <Environment resolution={quality === 'high' ? 256 : 128} frames={1}>
      <mesh scale={50}>
        <sphereGeometry args={[1, 32, 16]} />
        <shaderMaterial args={[{ uniforms, vertexShader: skyVertex, fragmentShader: skyFragment }]} side={THREE.BackSide} toneMapped={false} />
      </mesh>
      {/* floor bounce: the white ground lights the underside of the slabs */}
      <mesh rotation-x={Math.PI / 2} position-y={-6} scale={90}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial color="#f3f7fc" side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <Lightformer form="rect" intensity={3.2} color="#ffffff" position={[0, 14, 2]} rotation-x={Math.PI / 2} scale={[26, 14, 1]} />
      <Lightformer form="circle" intensity={14} color="#fff4e2" position={[SUN.x * 20, SUN.y * 20, SUN.z * 20]} target={[0, 0, 0]} scale={3.2} />
      <Lightformer form="rect" intensity={2.4} color="#8fd4ff" position={[-16, 3, -4]} rotation-y={Math.PI / 2} scale={[18, 5, 1]} />
      <Lightformer form="rect" intensity={1.5} color="#0085f4" position={[16, 2, 6]} rotation-y={-Math.PI / 2} scale={[12, 3, 1]} />
      <Lightformer form="rect" intensity={1.8} color="#ffffff" position={[0, 4, -18]} scale={[30, 3, 1]} />
    </Environment>
  );
}

/** Polished ice-white ground with hairline joints; it receives the soft shadows of everything above. */
export function Floor() {
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#f1f5fa', roughness: 0.42, metalness: 0, envMapIntensity: 0.55 });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uCell = { value: 6 };
      shader.uniforms.uJoint = { value: new THREE.Color('#c3d3e6') };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${floorVertexPars}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\n${floorVertexMain}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${floorFragmentPars}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${floorFragmentMain}`);
    };
    m.customProgramCacheKey = () => 'dimension-floor-v1';
    return m;
  }, []);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -20]} receiveShadow material={material}>
      <circleGeometry args={[260, 48]} />
    </mesh>
  );
}

const focus = new THREE.Vector3();

/**
 * Key light: one directional sun with a soft shadow map. The shadow frustum follows the point the
 * camera looks at (snapped to whole texels so the shadow edges never crawl).
 */
export function Sun({ quality, focusRef }: { quality: Quality; focusRef: React.RefObject<THREE.Vector3> }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const size = quality === 'high' ? 2048 : 1024;
  const extent = 26;
  useFrame(() => {
    const l = light.current;
    if (!l) return;
    const texel = (extent * 2) / size;
    focus.copy(focusRef.current);
    focus.x = Math.round(focus.x / texel) * texel;
    focus.z = Math.round(focus.z / texel) * texel;
    focus.y = 0;
    l.target.position.copy(focus);
    l.position.copy(focus).addScaledVector(SUN, 70);
    l.target.updateMatrixWorld();
  });
  return (
    <>
      <hemisphereLight args={['#dcefff', '#f4f7fb', 0.55]} />
      <directionalLight
        ref={light}
        castShadow
        intensity={2.6}
        color="#fff8ee"
        shadow-mapSize={[size, size]}
        shadow-camera-left={-extent}
        shadow-camera-right={extent}
        shadow-camera-top={extent}
        shadow-camera-bottom={-extent}
        shadow-camera-near={10}
        shadow-camera-far={140}
        shadow-bias={-0.0005}
        shadow-normalBias={0.06}
        shadow-radius={quality === 'high' ? 5 : 3}
        shadow-intensity={0.78}
      />
    </>
  );
}
