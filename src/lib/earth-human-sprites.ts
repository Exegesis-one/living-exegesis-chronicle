import type { Sprite } from './isometric-sprites';
import { addTokenStops } from './color-gradation';

type Point = readonly [number, number];
type HumanPart = { kind: 'head' | 'torso' | 'arm' | 'leg' | 'boot' | 'hand' | 'hair'; pigment: 'skin' | 'coat' | 'trousers' | 'leather' | 'hair'; points: readonly Point[] };

/** Player-only illustration, not a native phenotype or an assertion of Earth ancestry in history. */
export function earthHumanPose(frame: number): HumanPart[] {
  const step = Math.sin(frame * Math.PI / 2) * 4;
  return [
    ...([-1, 1] as const).flatMap(side => {
      const x = side < 0 ? 31 : 49, stride = step * side;
      return [
        { kind: 'leg' as const, pigment: 'trousers' as const, points: [[x, 76], [x + 14, 76], [x + 13 + stride, 108], [x + stride, 108]] as Point[] },
        { kind: 'boot' as const, pigment: 'leather' as const, points: [[x + stride, 104], [x + 13 + stride, 104], [x + 17 + stride, 119], [x - 2 + stride, 119]] as Point[] },
        { kind: 'arm' as const, pigment: 'coat' as const, points: [[side < 0 ? 29 : 62, 46], [side < 0 ? 37 : 67, 51], [side < 0 ? 26 - stride : 72 - stride, 80], [side < 0 ? 19 - stride : 63 - stride, 77]] as Point[] },
        { kind: 'hand' as const, pigment: 'skin' as const, points: [[side < 0 ? 19 - stride : 63 - stride, 77], [side < 0 ? 26 - stride : 72 - stride, 80], [side < 0 ? 25 - stride : 71 - stride, 88], [side < 0 ? 18 - stride : 64 - stride, 85]] as Point[] },
      ];
    }),
    { kind: 'torso', pigment: 'coat', points: [[33, 43], [57, 42], [65, 51], [61, 86], [31, 86], [28, 52]] },
    { kind: 'head', pigment: 'skin', points: [[34, 19], [54, 16], [62, 25], [60, 36], [55, 44], [43, 45], [34, 37], [31, 28]] },
    { kind: 'hair', pigment: 'hair', points: [[30, 29], [30, 20], [38, 12], [54, 12], [63, 20], [61, 29], [56, 24], [44, 24], [36, 32], [35, 37]] },
  ];
}

let cached: { key: string; frames: Sprite[] } | undefined;
export function earthHumanSprites(): Sprite[] {
  const css = getComputedStyle(document.documentElement), token = (name: string) => css.getPropertyValue(name).trim();
  const ink = token('--ink'), paper = token('--paper'), wood = token('--toca-wood');
  const pigments = {
    skin: `color-mix(in srgb, ${paper} 68%, ${wood})`, coat: token('--toca-teal'),
    trousers: token('--indigo'), leather: token('--toca-wood-dark'), hair: ink,
  };
  const key = JSON.stringify([ink, paper, pigments]);
  if (cached?.key === key) return cached.frames;
  const frames = Array.from({ length: 4 }, (_, frame) => {
    // One fixed printer box and foot baseline for all frames, including idle.
    const image = document.createElement('canvas'); image.width = 96; image.height = 124;
    const ctx = image.getContext('2d');
    if (ctx) {
      ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 2;
      for (const part of earthHumanPose(frame)) {
        ctx.beginPath(); part.points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
        const wash = ctx.createLinearGradient(26, 14, 68, 118);
        addTokenStops(wash, pigments[part.pigment], paper, ink);
        ctx.fillStyle = wash; ctx.strokeStyle = ink; ctx.fill(); ctx.stroke();
      }
      // Ordinary human eyes, nose, mouth, ears and coat seams, without native grafts.
      ctx.fillStyle = ink; ctx.fillRect(45, 29, 2.5, 2.5); ctx.fillRect(55, 28, 2.5, 2.5);
      ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.beginPath();
      ctx.moveTo(52, 29); ctx.lineTo(53, 35); ctx.lineTo(50, 35); ctx.moveTo(47, 39); ctx.lineTo(54, 39);
      ctx.moveTo(46, 49); ctx.lineTo(47, 82); ctx.moveTo(33, 74); ctx.lineTo(60, 74); ctx.stroke();
      ctx.strokeStyle = paper; ctx.globalAlpha = .45; ctx.beginPath(); ctx.moveTo(33, 52); ctx.lineTo(34, 69); ctx.moveTo(35, 92); ctx.lineTo(35, 103); ctx.stroke(); ctx.globalAlpha = 1;
    }
    return { image, aspect: 96 / 124 };
  });
  cached = { key, frames }; return frames;
}