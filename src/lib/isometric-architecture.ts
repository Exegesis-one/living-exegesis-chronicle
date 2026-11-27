import type { Shelter } from './native-shelter';
import { addTokenStops } from './color-gradation';

/** A printer's elevation of a recorded shelter. These are graphic conventions,
 * not extra rooms, technologies or buildings added to the world's history. */
export interface BuildingPlan {
  width: number;
  wallHeight: number;
  roofHeight: number;
  storeys: number;
  openings: number;
  masonry: boolean;
  timber: boolean;
  thatch: boolean;
  roof: boolean;
  chimney: boolean;
  awning: boolean;
  civic: boolean;
}
export interface BuildingPalette {
  ink: string; paper: string; wall: string; wallShade: string; wood: string;
  woodDark: string; mustard: string; teal: string; vermilion: string;
}
const unit = (text: string) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
};
const path = (points: readonly (readonly [number, number])[]) => {
  const p = new Path2D();
  points.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
  p.closePath();
  return p;
};
const line = (ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[]) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
};

export function buildingPlan(shelter: Shelter, features: readonly string[]): BuildingPlan {
  const hall = shelter.kind === 'hall', workshop = shelter.kind === 'workshop';
  const roof = features.includes('roof'), hearth = features.includes('hearth');
  return {
    width: hall ? 1.3 : workshop ? 1.12 : 1,
    wallHeight: hall ? 48 : shelter.room >= 8 ? 43 : 35,
    roofHeight: hall ? 27 : 21 + Math.round((shelter.tq ?? 0) * 5),
    storeys: hall || shelter.room >= 8 ? 2 : 1,
    openings: hall ? 3 : workshop ? 2 : shelter.room >= 8 ? 2 : 1,
    masonry: shelter.materials.includes('stone'),
    timber: shelter.materials.includes('wood'),
    thatch: shelter.materials.includes('thatch'),
    roof,
    chimney: hearth,
    awning: workshop && roof,
    civic: hall || workshop,
  };
}

function masonry(ctx: CanvasRenderingContext2D, face: Path2D, a: [number, number], b: [number, number], c: [number, number], p: BuildingPalette, key: string) {
  ctx.save(); ctx.clip(face); ctx.lineWidth = .55;
  const rows = 7;
  for (let r = 0; r < rows; r++) {
    const t0 = r / rows, t1 = (r + 1) / rows;
    const left0: [number, number] = [a[0] + (c[0] - a[0]) * t0, a[1] + (c[1] - a[1]) * t0];
    const right0: [number, number] = [b[0] + (c[0] - a[0]) * t0, b[1] + (c[1] - a[1]) * t0];
    const left1: [number, number] = [a[0] + (c[0] - a[0]) * t1, a[1] + (c[1] - a[1]) * t1];
    const right1: [number, number] = [b[0] + (c[0] - a[0]) * t1, b[1] + (c[1] - a[1]) * t1];
    ctx.strokeStyle = `color-mix(in srgb, ${p.ink} 40%, ${p.wallShade})`;
    line(ctx, [left0, right0]);
    const joints = 3 + (r % 2);
    for (let j = 1; j < joints; j++) {
      const u = (j + (r % 2) * .45) / joints;
      line(ctx, [[left0[0] + (right0[0] - left0[0]) * u, left0[1] + (right0[1] - left0[1]) * u], [left1[0] + (right1[0] - left1[0]) * u, left1[1] + (right1[1] - left1[1]) * u]]);
    }
    if (unit(`${key}:${r}`) > .45) {
      ctx.fillStyle = `color-mix(in srgb, ${p.paper} 14%, transparent)`;
      ctx.fill(path([left0, [left0[0] + (right0[0] - left0[0]) * .34, left0[1] + (right0[1] - left0[1]) * .34], [left1[0] + (right1[0] - left1[0]) * .34, left1[1] + (right1[1] - left1[1]) * .34], left1]));
    }
  }
  ctx.restore();
}

function aperture(ctx: CanvasRenderingContext2D, x: number, y: number, side: 1 | -1, p: BuildingPalette, shutters: boolean) {
  const frame = path([[x - 4 * side, y - 2], [x + 4 * side, y - 6], [x + 4 * side, y - 15], [x - 4 * side, y - 11]]);
  ctx.fillStyle = p.woodDark; ctx.fill(frame); ctx.stroke(frame);
  const glass = path([[x - 2.5 * side, y - 3], [x + 2.5 * side, y - 5.5], [x + 2.5 * side, y - 12.5], [x - 2.5 * side, y - 10]]);
  ctx.fillStyle = `color-mix(in srgb, ${p.teal} 70%, ${p.ink})`; ctx.fill(glass);
  ctx.strokeStyle = `color-mix(in srgb, ${p.paper} 70%, ${p.teal})`; ctx.lineWidth = .55;
  line(ctx, [[x - 2 * side, y - 7], [x + 2 * side, y - 9]]); line(ctx, [[x, y - 4], [x, y - 13]]);
  if (shutters) {
    ctx.fillStyle = p.wood; ctx.strokeStyle = p.ink;
    for (const d of [-1, 1]) {
      const sx = x + d * 6 * side;
      const shutter = path([[sx - 1.8 * side, y - 2], [sx + 1.8 * side, y - 4], [sx + 1.8 * side, y - 14], [sx - 1.8 * side, y - 12]]);
      ctx.fill(shutter); ctx.stroke(shutter);
    }
  }
}

/** Rich but cheap canvas line work. Every material and feature comes from the
 * shelter record; hatching is deterministic and cached with the static scene. */
export function paintIsometricBuilding(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, shelter: Shelter, features: readonly string[], p: BuildingPalette) {
  const plan = buildingPlan(shelter, features), hw = 31 * plan.width, hh = 14 * plan.width, wh = plan.wallHeight;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = p.ink; ctx.lineWidth = 1.05;
  ctx.globalAlpha = .16; ctx.fillStyle = p.ink; ctx.beginPath(); ctx.ellipse(0, 3, hw * 1.08, hh * .8, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;

  // A hearth's chimney belongs behind the roof and is made from its recorded stone.
  if (plan.chimney) {
    const chimney = path([[hw * .36, -wh - hh - plan.roofHeight + 3], [hw * .58, -wh - hh - plan.roofHeight - 2], [hw * .58, -wh - hh - plan.roofHeight - 24], [hw * .36, -wh - hh - plan.roofHeight - 19]]);
    const chimneyWash = ctx.createLinearGradient(hw * .36, -wh - hh - plan.roofHeight - 24, hw * .58, -wh - hh - plan.roofHeight + 3); addTokenStops(chimneyWash, p.wallShade, p.wall, p.ink);
    ctx.fillStyle = chimneyWash; ctx.fill(chimney); ctx.stroke(chimney);
    for (let r = 0; r < 4; r++) line(ctx, [[hw * .37, -wh - hh - plan.roofHeight - r * 5], [hw * .57, -wh - hh - plan.roofHeight - r * 5 - 4]]);
    const cap = path([[hw * .32, -wh - hh - plan.roofHeight - 19], [hw * .47, -wh - hh - plan.roofHeight - 25], [hw * .63, -wh - hh - plan.roofHeight - 21], [hw * .48, -wh - hh - plan.roofHeight - 15]]);
    ctx.fillStyle = p.wall; ctx.fill(cap); ctx.stroke(cap);
  }

  const left = path([[-hw, -hh], [0, 1], [0, -wh], [-hw, -wh - hh]]);
  const right = path([[0, 1], [hw, -hh], [hw, -wh - hh], [0, -wh]]);
  const leftWash = ctx.createLinearGradient(-hw, -wh, 0, 0); addTokenStops(leftWash, p.wallShade, p.wall, p.ink);
  const rightWash = ctx.createLinearGradient(0, -wh, hw, 0); addTokenStops(rightWash, p.wall, p.paper, p.wallShade);
  ctx.fillStyle = leftWash; ctx.fill(left); ctx.stroke(left); ctx.fillStyle = rightWash; ctx.fill(right); ctx.stroke(right);
  if (plan.masonry) {
    masonry(ctx, left, [-hw, -hh], [0, 1], [0, -wh], p, `${shelter.id}:l`);
    masonry(ctx, right, [0, 1], [hw, -hh], [hw, -wh - hh], p, `${shelter.id}:r`);
  }

  // Foundation and floor beams bind the two visible faces into one weighty mass.
  const footing = path([[-hw - 2, -hh + 2], [0, 4], [hw + 2, -hh + 2], [hw + 2, -hh + 7], [0, 9], [-hw - 2, -hh + 7]]);
  const footingWash = ctx.createLinearGradient(0, -hh, 0, 9); addTokenStops(footingWash, plan.masonry ? p.wallShade : p.woodDark, p.wall, p.ink);
  ctx.fillStyle = footingWash; ctx.fill(footing); ctx.stroke(footing);
  for (let k = -2; k <= 2; k++) line(ctx, [[k * hw / 5, 5 - Math.abs(k) * 1.5], [k * hw / 5 + hw / 5, 1 - Math.abs(k) * 1.5]]);

  if (plan.timber) {
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = 2.1;
    for (const side of [-1, 1] as const) {
      for (const u of [0, .5, 1]) {
        const bx = side * hw * u, by = -hh * u + (side === -1 ? 0 : 0);
        line(ctx, [[bx, by], [bx, by - wh]]);
      }
      for (const t of [.12, .55, .94]) line(ctx, [[0, 1 - wh * t], [side * hw, -hh - wh * t + hh * (1 - t)]]);
      // Pegged braces are carpentry marks on a timber-walled building.
      ctx.lineWidth = 1.25;
      line(ctx, [[side * hw * .12, -wh * .2], [side * hw * .42, -wh * .48]]);
      line(ctx, [[side * hw * .58, -wh * .56], [side * hw * .9, -wh * .82]]);
      ctx.fillStyle = p.mustard;
      for (const u of [.5, 1]) { ctx.beginPath(); ctx.arc(side * hw * u, -hh * u - wh * .55, .8, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (!plan.masonry) {
    ctx.strokeStyle = `color-mix(in srgb, ${p.wallShade} 75%, ${p.ink})`; ctx.lineWidth = .55;
    for (let k = 0; k < 7; k++) {
      const side = k % 2 ? 1 : -1, px = side * hw * (.2 + unit(`${shelter.id}:crack:${k}`) * .65), py = -wh * (.25 + unit(`${shelter.id}:cracky:${k}`) * .6);
      line(ctx, [[px, py], [px + side * 3, py - 2], [px + side * 4, py + 1]]);
    }
  }

  // One actual entrance; additional apertures are elevations of the same walls.
  const doorX = hw * .34;
  const door = path([[doorX - 6, -1], [doorX + 6, -7], [doorX + 6, -29], [doorX - 6, -23]]);
  const doorWash = ctx.createLinearGradient(doorX - 6, -29, doorX + 6, 0); addTokenStops(doorWash, p.woodDark, p.wood, p.ink);
  ctx.fillStyle = doorWash; ctx.fill(door); ctx.stroke(door);
  ctx.strokeStyle = p.wood; ctx.lineWidth = .65;
  for (let k = 0; k < 4; k++) line(ctx, [[doorX - 5 + k * 3, -2 - k * 1.5], [doorX - 5 + k * 3, -24 - k * 1.5]]);
  ctx.fillStyle = p.mustard; ctx.beginPath(); ctx.arc(doorX + 3, -14, 1, 0, Math.PI * 2); ctx.fill();
  for (let k = 0; k < plan.openings; k++) {
    const u = (k + 1) / (plan.openings + 1), ax = -hw * (.18 + .67 * u), ay = -hh * (.18 + .67 * u) - wh * .52;
    aperture(ctx, ax, ay, -1, p, plan.timber);
    if (plan.storeys > 1) aperture(ctx, -ax, ay - wh * .35, 1, p, plan.timber);
  }

  if (plan.roof) {
    const rh = plan.roofHeight, L: [number, number] = [-hw - 5, -wh - hh], T: [number, number] = [-4, -wh - hh - rh], R: [number, number] = [hw + 5, -wh - hh + 1], F: [number, number] = [0, -wh + 5];
    const roofLeft = path([L, T, F]), roofRight = path([T, R, F]);
    const roofPigment = plan.thatch ? p.mustard : p.wood;
    const roofLeftWash = ctx.createLinearGradient(L[0], L[1], F[0], F[1]); addTokenStops(roofLeftWash, roofPigment, p.paper, p.woodDark);
    ctx.fillStyle = roofLeftWash; ctx.fill(roofLeft); ctx.stroke(roofLeft);
    const roofWash = ctx.createLinearGradient(T[0], T[1], R[0], F[1]); addTokenStops(roofWash, roofPigment, p.paper, p.woodDark);
    ctx.fillStyle = roofWash; ctx.fill(roofRight); ctx.stroke(roofRight);
    ctx.save(); ctx.clip(roofRight); ctx.strokeStyle = `color-mix(in srgb, ${p.ink} 52%, ${roofPigment})`; ctx.lineWidth = .55;
    for (let r = 0; r < 6; r++) {
      const t = r / 6;
      line(ctx, [[T[0] + (F[0] - T[0]) * t - hw, T[1] + (F[1] - T[1]) * t], [T[0] + (F[0] - T[0]) * t + hw * 1.5, T[1] + (F[1] - T[1]) * t + hh * 1.5]]);
    }
    for (let k = 0; k < 9; k++) {
      const u = k / 8;
      line(ctx, [[T[0] + (R[0] - T[0]) * u, T[1] + (R[1] - T[1]) * u], [L[0] + (F[0] - L[0]) * u + hw * 1.25, L[1] + (F[1] - L[1]) * u]]);
    }
    ctx.restore();
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = 1.5; line(ctx, [L, T, R]);
    // Short ridge caps and thatch stitches make the covering readable up close.
    ctx.lineWidth = .65;
    for (let k = 0; k < 8; k++) {
      const u = k / 8, a: [number, number] = [T[0] + (R[0] - T[0]) * u, T[1] + (R[1] - T[1]) * u], b: [number, number] = [T[0] + (R[0] - T[0]) * (u + .08), T[1] + (R[1] - T[1]) * (u + .08)];
      line(ctx, [a, b]);
    }
    if (plan.awning) {
      const awning = path([[hw * .08, -21], [hw * .66, -34], [hw * .92, -18], [hw * .28, -5]]);
      ctx.fillStyle = plan.thatch ? p.mustard : p.wood; ctx.fill(awning); ctx.stroke(awning);
      ctx.strokeStyle = p.woodDark; ctx.lineWidth = 1.6;
      line(ctx, [[hw * .28, -5], [hw * .28, 3]]); line(ctx, [[hw * .92, -18], [hw * .92, -9]]);
    }
    if (plan.civic) {
      ctx.strokeStyle = p.woodDark; ctx.lineWidth = 1.5;
      line(ctx, [[-4, -wh - hh - rh + 2], [-4, -wh - hh - rh - 9]]);
      ctx.fillStyle = p.vermilion; ctx.beginPath(); ctx.arc(-4, -wh - hh - rh - 10, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
