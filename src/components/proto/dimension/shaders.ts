/**
 * GLSL for DIMENSION (WebGL2 / GLSL ES 3.0 through three's ShaderMaterial prefix).
 * Spaces are written next to every varying. Colours are linear until the output chunks.
 */

/** Daylight dome. vDir: object space direction (the dome is centred on the camera, so it equals world direction). */
export const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const skyFragment = /* glsl */ `
uniform vec3 uHorizon;
uniform vec3 uMid;
uniform vec3 uZenith;
uniform vec3 uSunDir; // world space, normalised
uniform float uSun;
varying vec3 vDir;
void main() {
  // length is never zero on a sphere, but keep the normalisation safe for the env-map capture
  vec3 d = vDir / max(length(vDir), 1e-4);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.2, h));
  col = mix(col, uZenith, smoothstep(0.14, 0.85, h));
  float s = max(dot(d, uSunDir), 0.0);
  col += vec3(0.95, 0.92, 0.86) * (pow(s, 8.0) * 0.05 + pow(s, 90.0) * 0.12) * uSun;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

/**
 * Project screen: the real cover (or the real video) with rounded corners cut by an SDF and coverage
 * alpha (stays in the opaque pass, so glass in front can refract it), plus a diagonal reveal.
 * vUv: plane uv 0..1. uSize: plane size in world units, so the corner radius is in world units too.
 */
export const screenVertex = /* glsl */ `
varying vec2 vUv;
#include <common>
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

export const screenFragment = /* glsl */ `
uniform sampler2D uMap;
uniform float uHasMap;
uniform float uIsVideo;
uniform float uReveal;   // 0 hidden .. 1 shown
uniform vec2 uSize;      // world units
uniform float uRadius;   // world units
uniform float uImageAspect;
uniform vec3 uVeil;      // linear colour shown before the image arrives
varying vec2 vUv;
#include <common>
#include <fog_pars_fragment>

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float d = sdRoundBox(p, uSize * 0.5, uRadius);
  float aa = max(fwidth(d), 1e-5);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  if (mask < 0.01) discard;

  // cover-fit, with a slow zoom that settles as the image is revealed
  float planeAspect = uSize.x / max(uSize.y, 1e-4);
  vec2 uv = vUv - 0.5;
  if (planeAspect > uImageAspect) uv.y *= uImageAspect / planeAspect; else uv.x *= planeAspect / uImageAspect;
  uv = uv / (1.0 + 0.1 * (1.0 - uReveal)) + 0.5;

  vec4 tex = texture2D(uMap, uv);
  if (uIsVideo > 0.5) tex = sRGBTransferEOTF(tex);

  // diagonal wipe with a soft bright leading edge
  float axis = vUv.x * 0.72 + (1.0 - vUv.y) * 0.28;
  float front = uReveal * 1.3 - 0.15;
  float shown = (1.0 - smoothstep(front - 0.12, front, axis)) * uHasMap;
  float edge = smoothstep(front - 0.2, front, axis) * (1.0 - smoothstep(front, front + 0.02, axis)) * uHasMap;
  vec3 col = mix(uVeil, tex.rgb, shown);
  col += vec3(0.85, 0.55, 0.38) * edge * 0.4;

  gl_FragColor = vec4(col, mask);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/**
 * Floor joints: hairlines of constant pixel width drawn from world-space xz on a transparent overlay,
 * faded by distance and wherever the pattern would start to alias. Independent of the floor material,
 * so the same joints work over the reflective floor (desktop) and the plain one (phones).
 */
export const jointVertex = /* glsl */ `
varying vec3 vWorld; // world space
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

export const jointFragment = /* glsl */ `
uniform float uCell;
uniform vec3 uJoint;
uniform float uOpacity;
varying vec3 vWorld;
void main() {
  vec2 g = vWorld.xz / uCell;
  vec2 fw = max(fwidth(g), vec2(1e-5));
  vec2 px = abs(fract(g - 0.5) - 0.5) / fw;       // distance to the nearest joint, in pixels
  float joint = 1.0 - clamp(min(px.x, px.y) / 1.15, 0.0, 1.0);
  float dist = length(vWorld.xz - cameraPosition.xz);
  joint *= (1.0 - smoothstep(20.0, 64.0, dist)) * (1.0 - smoothstep(0.06, 0.25, max(fw.x, fw.y)));
  if (joint < 0.004) discard;
  gl_FragColor = vec4(uJoint, joint * uOpacity);
  #include <colorspace_fragment>
}`;
