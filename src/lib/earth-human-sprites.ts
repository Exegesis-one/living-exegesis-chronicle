import type { Sprite } from './isometric-sprites';
import { addTokenStops } from './color-gradation';

/** Player-only illustration, not a native phenotype or an assertion of Earth ancestry in history.
 * Drawn as a painted top-down token: crown of the head, shoulders, arms and feet
 * seen from above, with a cast shadow falling down-right like the scene light. */
export interface TokenPart { kind: 'shadow' | 'foot' | 'arm' | 'hand' | 'body' | 'collar' | 'head' | 'hair'; x: number; y: number; rx: number; ry: number; rot?: number }
export function earthHumanToken(frame: number): TokenPart[] {
  const s = Math.sin(frame * Math.PI / 2), step = s * 9, swing = -s * 7;
  return [
    { kind: 'shadow', x: 58, y: 66, rx: 34, ry: 30 },
    { kind: 'foot', x: 38, y: 62 + step, rx: 7, ry: 11 }, { kind: 'foot', x: 58, y: 62 - step, rx: 7, ry: 11 },
    { kind: 'arm', x: 21, y: 50 + swing, rx: 8, ry: 15, rot: .25 }, { kind: 'arm', x: 75, y: 50 - swing, rx: 8, ry: 15, rot: -.25 },
    { kind: 'hand', x: 18, y: 64 + swing, rx: 6, ry: 6 }, { kind: 'hand', x: 78, y: 64 - swing, rx: 6, ry: 6 },
    { kind: 'body', x: 48, y: 48, rx: 28, ry: 19 },
    { kind: 'collar', x: 48, y: 50, rx: 16, ry: 9 },
    { kind: 'head', x: 48, y: 45, rx: 14, ry: 15 },
    { kind: 'hair', x: 48, y: 41, rx: 13, ry: 12 },
  ];
}

const cached = new Map<string, Sprite[]>();
/** Headings the figure is drawn for: the way the walker is going, in steps of a sixteenth of a turn (0 = down the screen, toward the viewer). */
export const HEADINGS = 16;
export function earthHumanSprites(dir = 0): Sprite[] {
  const css = getComputedStyle(document.documentElement), token = (name: string) => css.getPropertyValue(name).trim();
  const ink = token('--ink'), paper = token('--paper'), wood = token('--toca-wood');
  const pigment: Record<TokenPart['kind'], string> = {
    shadow: ink, foot: token('--toca-wood-dark'), arm: token('--toca-teal'), hand: `color-mix(in srgb, ${paper} 62%, ${wood})`,
    body: token('--toca-teal'), collar: token('--indigo'), head: `color-mix(in srgb, ${paper} 62%, ${wood})`, hair: `color-mix(in srgb, ${ink} 70%, ${wood})`,
  };
  const key = JSON.stringify([ink, paper, pigment, dir]), hit = cached.get(key);
  if (hit) return hit;
  const angle = dir * Math.PI * 2 / HEADINGS;
  const frames = Array.from({ length: 4 }, (_, frame) => {
    // One fixed box for every frame so the token never shifts on the ground.
    const image = document.createElement('canvas'); image.width = 100; image.height = 100;
    const ctx = image.getContext('2d');
    if (ctx) {
      // The cast shadow stays where the light puts it; the body turns to face the way it goes.
      const parts = earthHumanToken(frame);
      for (const p of [...parts.filter(q => q.kind === 'shadow'), ...parts.filter(q => q.kind !== 'shadow')]) {
        if (p.kind !== 'shadow') { ctx.save(); ctx.translate(50, 52); ctx.rotate(angle); ctx.translate(-50, -52); }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot ?? 0);
        ctx.beginPath(); ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
        if (p.kind === 'shadow') { ctx.globalAlpha = .28; ctx.filter = 'blur(4px)'; ctx.fillStyle = ink; ctx.fill(); ctx.restore(); continue; }
        // Light from the upper left: a radial wash, then a firm ink rim.
        const g = ctx.createRadialGradient(-p.rx * .4, -p.ry * .45, 1, 0, 0, Math.max(p.rx, p.ry) * 1.15);
        addTokenStops(g, pigment[p.kind], paper, ink);
        ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = ink; ctx.stroke();
        if (p.kind === 'hair') { ctx.lineWidth = 1; ctx.globalAlpha = .5; for (let a = -1; a <= 1; a += .5) { ctx.beginPath(); ctx.moveTo(a * 9, -9); ctx.quadraticCurveTo(a * 5, 0, a * 7, 9); ctx.stroke(); } }
        if (p.kind === 'body') { ctx.lineWidth = 1.2; ctx.globalAlpha = .45; ctx.beginPath(); ctx.moveTo(-20, -6); ctx.quadraticCurveTo(0, 4, 20, -6); ctx.stroke(); }
        ctx.restore(); ctx.restore();
      }
      // Nose tip past the hairline, in the direction of travel.
      ctx.save(); ctx.translate(50, 52); ctx.rotate(angle); ctx.translate(-50, -52); ctx.fillStyle = ink; ctx.globalAlpha = .6; ctx.beginPath(); ctx.ellipse(48, 56, 2, 1.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    return { image, aspect: 1 };
  });
  cached.set(key, frames); return frames;
}
