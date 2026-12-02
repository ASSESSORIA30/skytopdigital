import * as THREE from 'three';

/**
 * Type set on glass / on the floor: drawn with the page font (Archivo) on a 2D canvas.
 * The real, accessible text always lives in the DOM; these textures are scenery.
 */
export type TypeDraw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: TypeTools) => void;

export interface TypeTools {
  /** Sets weight/size (px) and tracking (em) on the context. */
  font: (weight: number, size: number, tracking?: number) => void;
  /** Breaks words into lines no wider than `max` with the current font. */
  wrap: (text: string, max: number) => string[];
}

function pageFamily() {
  return getComputedStyle(document.body).fontFamily || 'sans-serif';
}

export function createTypeTexture(width: number, height: number, draw: TypeDraw, onChange?: () => void) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  const family = pageFamily();
  let alive = true;

  const paint = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const tools: TypeTools = {
      font: (weight, size, tracking = 0) => {
        ctx.font = `${weight} ${size}px ${family}`;
        // Canvas letter-spacing is not in every engine yet; tracking is a refinement, not a requirement.
        if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${(tracking * size).toFixed(2)}px`;
      },
      wrap: (text, max) => {
        const lines: string[] = [];
        let line = '';
        for (const word of text.split(/\s+/)) {
          const next = line ? `${line} ${word}` : word;
          if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
        }
        if (line) lines.push(line);
        return lines;
      },
    };
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textBaseline = 'alphabetic';
    draw(ctx, canvas.width, canvas.height, tools);
    texture.needsUpdate = true;
    onChange?.();
  };

  paint();
  // Repaint once the real weights are available (the first paint may have used the fallback face).
  if (typeof document !== 'undefined' && document.fonts) {
    Promise.all([200, 300, 600].map((w) => document.fonts.load(`${w} 64px ${family}`)))
      .then(() => { if (alive) paint(); })
      .catch(() => undefined);
  }

  return {
    texture,
    dispose: () => {
      alive = false;
      texture.dispose();
    },
  };
}
