import type { PropKind } from './territory-scenery';
import { addTokenStops } from './color-gradation';

export interface PropPalette { ink: string; paper: string; wood: string; woodDark: string; stone: string; water: string; fire: string; mustard: string }
const polygon = (points: readonly (readonly [number, number])[]) => {
  const p = new Path2D(); points.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p;
};
const stroke = (ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[]) => {
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
};
const box = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, p: PropPalette) => {
  const top = polygon([[x, y - h - w * .22], [x + w, y - h], [x, y - h + w * .22], [x - w, y - h]]);
  const left = polygon([[x - w, y - h], [x, y - h + w * .22], [x, y + w * .22], [x - w, y]]);
  const right = polygon([[x, y - h + w * .22], [x + w, y - h], [x + w, y], [x, y + w * .22]]);
  const leftWash = ctx.createLinearGradient(x - w, y - h, x, y + w * .22); addTokenStops(leftWash, p.woodDark, p.wood, p.ink);
  const rightWash = ctx.createLinearGradient(x, y - h, x + w, y + w * .22); addTokenStops(rightWash, p.wood, p.paper, p.woodDark);
  const topWash = ctx.createLinearGradient(x - w, y - h, x + w, y - h); addTokenStops(topWash, p.wood, p.paper, p.woodDark);
  ctx.fillStyle = leftWash; ctx.fill(left); ctx.stroke(left); ctx.fillStyle = rightWash; ctx.fill(right); ctx.stroke(right);
  ctx.fillStyle = topWash; ctx.fill(top); ctx.stroke(top);
};

/** Distinct drawings for things the simulation actually recorded. No generic
 * crate is substituted for a hearth, vessel, well, pen or other work. */
export type MadeKind = 'basket' | 'spear' | 'bundle' | 'windbreak';
export function paintIsometricProp(ctx: CanvasRenderingContext2D, kind: PropKind | MadeKind, x: number, y: number, scale: number, p: PropPalette) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.strokeStyle = p.ink; ctx.fillStyle = p.wood; ctx.lineWidth = .9; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.globalAlpha = .15; ctx.fillStyle = p.ink; ctx.beginPath(); ctx.ellipse(0, 2, 10, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  if (kind === 'fire') {
    ctx.fillStyle = p.stone;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 7, Math.sin(a) * 2.7, 2.3, 1.4, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = 2; stroke(ctx, [[-5, 0], [5, -3]]); stroke(ctx, [[-5, -3], [5, 0]]);
    const flameWash = ctx.createRadialGradient(0, -4, 1, 0, -7, 11); addTokenStops(flameWash, p.fire, p.mustard, p.woodDark);
    ctx.fillStyle = flameWash; ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(-5, -9, 0, -15); ctx.quadraticCurveTo(1, -8, 5, -7); ctx.quadraticCurveTo(5, -2, 0, 0); ctx.fill();
    ctx.fillStyle = p.mustard; ctx.beginPath(); ctx.moveTo(-1, -2); ctx.quadraticCurveTo(-2, -7, 1, -10); ctx.quadraticCurveTo(4, -4, 2, -1); ctx.fill();
  } else if (kind === 'rack') {
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = 1.7;
    for (const sx of [-8, 8]) { stroke(ctx, [[sx, 1], [sx, -19]]); stroke(ctx, [[sx - 3, 1], [sx + 3, 1]]); }
    stroke(ctx, [[-10, -18], [10, -18]]); stroke(ctx, [[-9, -13], [9, -13]]);
    ctx.fillStyle = p.mustard; ctx.lineWidth = .6;
    for (let i = 0; i < 4; i++) { const px = -6 + i * 4; ctx.beginPath(); ctx.moveTo(px, -17); ctx.lineTo(px + 2, -10); ctx.lineTo(px - 1, -8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  } else if (kind === 'mortar') {
    ctx.fillStyle = p.stone; ctx.beginPath(); ctx.ellipse(0, -4, 7, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(-4, 2); ctx.quadraticCurveTo(0, 5, 4, 2); ctx.lineTo(7, -4); ctx.stroke();
    ctx.fillStyle = p.ink; ctx.beginPath(); ctx.ellipse(0, -4, 4.5, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = 2; stroke(ctx, [[3, -5], [9, -17]]);
  } else if (kind === 'trough') {
    box(ctx, 0, 0, 9, 5, p); ctx.fillStyle = p.water; ctx.beginPath(); ctx.ellipse(0, -5, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = p.paper; ctx.lineWidth = .6; stroke(ctx, [[-3, -5], [2, -6]]);
  } else if (kind === 'mound') {
    const moundWash = ctx.createLinearGradient(-8, -10, 8, 2); addTokenStops(moundWash, p.stone, p.paper, p.ink);
    ctx.fillStyle = moundWash; ctx.beginPath(); ctx.moveTo(-9, 1); ctx.quadraticCurveTo(-6, -10, 0, -10); ctx.quadraticCurveTo(7, -9, 10, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = p.paper; ctx.lineWidth = .55; for (let i = 0; i < 4; i++) stroke(ctx, [[-6 + i * 3, -3 - (i % 2) * 2], [-3 + i * 3, -5 - (i % 2) * 2]]);
  } else if (kind === 'post') {
    ctx.fillStyle = p.wood; ctx.fill(polygon([[-2, 1], [2, 0], [2, -25], [-2, -24]])); ctx.stroke(polygon([[-2, 1], [2, 0], [2, -25], [-2, -24]]));
    ctx.strokeStyle = p.paper; ctx.lineWidth = .65; for (let i = 0; i < 7; i++) stroke(ctx, [[-1, -4 - i * 2.5], [1 + (i % 3), -5 - i * 2.5]]);
  } else if (kind === 'jar') {
    const jarWash = ctx.createLinearGradient(-8, -14, 8, 3); addTokenStops(jarWash, p.mustard, p.paper, p.woodDark);
    ctx.fillStyle = jarWash; ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(-6, -10); ctx.quadraticCurveTo(-10, -1, -5, 2); ctx.quadraticCurveTo(0, 5, 5, 2); ctx.quadraticCurveTo(10, -1, 6, -10); ctx.lineTo(4, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = p.woodDark; ctx.beginPath(); ctx.ellipse(0, -14, 4.5, 1.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = p.paper; ctx.lineWidth = .7; ctx.beginPath(); ctx.arc(0, -5, 6, .2, 2.8); ctx.stroke();
  } else if (kind === 'well') {
    ctx.fillStyle = p.stone; ctx.beginPath(); ctx.ellipse(0, -5, 9, 4, 0, 0, Math.PI * 2); ctx.lineTo(9, 1); ctx.ellipse(0, 1, 9, 4, 0, 0, Math.PI); ctx.lineTo(-9, -5); ctx.fill(); ctx.stroke();
    const wellWash = ctx.createLinearGradient(-6, -8, 6, -2); addTokenStops(wellWash, p.water, p.paper, p.ink);
    ctx.fillStyle = wellWash; ctx.beginPath(); ctx.ellipse(0, -5, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = 1.4; stroke(ctx, [[-9, -4], [-9, -22], [9, -22], [9, -4]]); stroke(ctx, [[-11, -22], [11, -22]]);
    stroke(ctx, [[0, -22], [0, -8]]); ctx.fillStyle = p.wood; ctx.fillRect(-2, -9, 4, 4);
  } else if (kind === 'pen') {
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = 1.4;
    for (const [px, py] of [[-11, 0], [-7, -8], [8, -10], [12, -2]] as const) stroke(ctx, [[px, py + 2], [px, py - 9]]);
    for (const dy of [-7, -3]) { stroke(ctx, [[-11, dy], [-7, dy - 8], [8, dy - 10], [12, dy - 2]]); stroke(ctx, [[-11, dy], [12, dy - 2]]); }
  } else if (kind === 'plot') {
    ctx.strokeStyle = p.mustard; ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) { const px = -8 + i * 4; stroke(ctx, [[px, 1], [px + 2, -8]]); stroke(ctx, [[px + 1, -4], [px - 2, -7]]); stroke(ctx, [[px + 1, -5], [px + 4, -8]]); }
  } else if (kind === 'basket') {
    const wash = ctx.createLinearGradient(-8, -12, 8, 2); addTokenStops(wash, p.mustard, p.wood, p.woodDark);
    ctx.fillStyle = wash; ctx.beginPath(); ctx.moveTo(-8, -11); ctx.lineTo(-6, 1); ctx.quadraticCurveTo(0, 3, 6, 1); ctx.lineTo(8, -11); ctx.quadraticCurveTo(0, -8, -8, -11); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = .6; for (let b = -8; b < 0; b += 2.5) stroke(ctx, [[-7.5, b], [7.5, b]]);
    ctx.fillStyle = p.woodDark; ctx.beginPath(); ctx.ellipse(0, -11, 8, 2.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = p.ink; ctx.stroke();
  } else if (kind === 'spear') {
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = 1.8; stroke(ctx, [[-6, 1], [5, -24]]); stroke(ctx, [[2, 1], [9, -20]]);
    ctx.fillStyle = p.stone; for (const [tx, ty, dx, dy] of [[5, -24, 1, -5], [9, -20, 1, -4.5]] as const) { ctx.beginPath(); ctx.moveTo(tx - 1.6, ty + 1); ctx.lineTo(tx + dx, ty + dy); ctx.lineTo(tx + 1.8, ty + .5); ctx.closePath(); ctx.fill(); ctx.lineWidth = .7; ctx.strokeStyle = p.ink; ctx.stroke(); }
  } else if (kind === 'bundle') {
    const wash = ctx.createLinearGradient(-9, -8, 9, 2); addTokenStops(wash, p.mustard, p.wood, p.woodDark);
    ctx.fillStyle = wash; ctx.beginPath(); ctx.ellipse(0, -4, 10, 4.5, -.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = 1.4; stroke(ctx, [[-4, -8.5], [-3, .5]]); stroke(ctx, [[4, -8.8], [4.5, .2]]);
  } else if (kind === 'windbreak') {
    for (let i = 0; i < 6; i++) { const px = -12 + i * 4.6, h = 9 + (i * 7 % 5); const wash = ctx.createLinearGradient(px, -h, px + 4, 0); addTokenStops(wash, p.stone, p.paper, p.woodDark);
      ctx.fillStyle = wash; ctx.beginPath(); ctx.ellipse(px + 2, -h / 2, 3, h / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  } else {
    // Natural reed/tuft records and any future record retain a readable mark.
    ctx.strokeStyle = p.wood; ctx.lineWidth = 1.1;
    for (let i = 0; i < 5; i++) { const px = -5 + i * 2.5; stroke(ctx, [[px, 1], [px + (i % 2 ? 3 : -2), -8 - (i % 3) * 3]]); }
  }
  ctx.restore();
}
