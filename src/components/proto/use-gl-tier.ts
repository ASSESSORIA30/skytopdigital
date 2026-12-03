'use client';
import { useEffect, useState } from 'react';

export type GLTier = 'pending' | 'none' | 'low' | 'high';

function hardwareWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|software|basic render/i.test(renderer);
  } catch {
    return false;
  }
}

/**
 * Decides how much real-time graphics a device gets, AFTER the content has painted:
 * - none: no WebGL, software renderer, data saver → static art-directed fallback
 * - low:  phones / modest hardware → reduced resolution and geometry
 * - high: desktop GPUs
 * `?gl=force` / `?gl=low` / `?gl=off` override the detection (used for testing and captures).
 */
export function useGLTier(minHeight?: number): { tier: GLTier; reduced: boolean } {
  const [state, setState] = useState<{ tier: GLTier; reduced: boolean }>({ tier: 'pending', reduced: false });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('gl');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = window.matchMedia('(max-width: 820px)');
    const short = minHeight ? window.matchMedia(`(max-height: ${minHeight}px)`) : null;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    let hasHardware: boolean | undefined;
    const run = () => {
      const small = narrow.matches || (nav.deviceMemory ?? 8) < 4 || (navigator.hardwareConcurrency ?? 8) < 4;
      let tier: GLTier;
      if (q === 'off' || short?.matches || reduced.matches) tier = 'none';
      else if (q === 'force') tier = small ? 'low' : 'high';
      else if (q === 'low') tier = 'low';
      else if (nav.connection?.saveData) tier = 'none';
      else {
        hasHardware ??= hardwareWebGL();
        tier = hasHardware ? (small ? 'low' : 'high') : 'none';
      }
      setState((previous) => previous.tier === tier && previous.reduced === reduced.matches ? previous : { tier, reduced: reduced.matches });
    };
    // Defer both capability testing and rendering until the content has painted.
    const id = window.setTimeout(run, 250);
    reduced.addEventListener('change', run);
    narrow.addEventListener('change', run);
    short?.addEventListener('change', run);
    return () => {
      window.clearTimeout(id);
      reduced.removeEventListener('change', run);
      narrow.removeEventListener('change', run);
      short?.removeEventListener('change', run);
    };
  }, [minHeight]);
  return state;
}
