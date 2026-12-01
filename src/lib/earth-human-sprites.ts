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
  // Seen as the isometric scene sees every other thing: standing upright, a little from above. He faces the way he goes on the screen:
  // toward the viewer shows the face, away shows the back of the head, to a side shows a profile; the legs and arms swing along the line of travel.
  const angle = dir * Math.PI * 2 / HEADINGS, fx = -Math.sin(angle), fy = Math.cos(angle), skin = pigment.head, hair = pigment.hair, cloth = pigment.body, trim = pigment.collar, boots = pigment.foot;
  const frames = Array.from({ length: 4 }, (_, frame) => {
    const image = document.createElement('canvas'); image.width = 100; image.height = 100;
    const ctx = image.getContext('2d');
    if (ctx) {
      const s = Math.sin(frame * Math.PI / 2), bob = frame % 2 ? -2 : 0, lean = 2;
      const blob = (x: number, y: number, rx: number, ry: number, color: string, rot = 0) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        const g = ctx.createRadialGradient(-rx * .4, -ry * .45, 1, 0, 0, Math.max(rx, ry) * 1.15); addTokenStops(g, color, paper, ink);
        ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = ink; ctx.stroke(); ctx.restore();
      };
      const limb = (x0: number, y0: number, x1: number, y1: number, w: number, color: string) => {
        ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = ink; ctx.lineWidth = w + 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); ctx.restore();
      };
      // Legs: hips at the waist, feet swinging along the direction of travel (sideways on screen for fx, up and down it for fy).
      for (const side of [-1, 1] as const) {
        const reach = s * side, hx = 50 + side * 6, foot = [hx + reach * fx * 11 + (1 - Math.abs(fx)) * side * 2, 90 + bob * 0 + reach * fy * 4 - Math.max(0, reach) * 5] as const;
        limb(hx, 62, foot[0], foot[1], 8, boots);
      }
      const arms = (front: boolean) => { for (const side of [-1, 1] as const) { if ((side * fx > 0 || fy > 0) !== front && Math.abs(fx) > .5) continue; const reach = -s * side, ax = 50 + side * 17 * (1 - Math.abs(fx) * .45), ay = 46 + bob; limb(ax, ay, ax + reach * fx * 7, ay + 15 + reach * fy * 3, 7, cloth); blob(ax + reach * fx * 7, ay + 17 + reach * fy * 3, 4.2, 4.2, skin); } };
      if (fy < 0) arms(false);
      blob(50 + fx * lean, 50 + bob, 15, 19, cloth);
      if (fy > -.3) blob(50 + fx * 4, 40 + bob, 9, 4, trim);
      if (fy >= 0) arms(true);
      // Head: the hair is all of it from behind, a cap from the front, and a profile gets a nose.
      const hx = 50 + fx * 4, hy = 27 + bob;
      blob(hx, hy, 12, 13, skin);
      if (fy < -.2) blob(hx, hy - 1, 12.4, 13.4, hair);
      else { ctx.save(); ctx.beginPath(); ctx.ellipse(hx, hy, 12.4, 13.4, 0, Math.PI * 1.03, Math.PI * 1.97); ctx.closePath(); ctx.fillStyle = hair; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.stroke(); ctx.restore();
        ctx.fillStyle = ink;
        if (Math.abs(fx) > .75) { ctx.beginPath(); ctx.arc(hx + Math.sign(fx) * 5, hy - 1, 1.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx + Math.sign(fx) * 12.5, hy + 2, 2.6, 2, 0, 0, 7); ctx.fillStyle = skin; ctx.fill(); ctx.stroke(); }
        else for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + fx * 5 + e * 4.6 * (1 - Math.abs(fx) * .5), hy + 1, 1.7, 0, 7); ctx.fill(); }
      }
    }
    return { image, aspect: 1 };
  });
  cached.set(key, frames); return frames;
}
