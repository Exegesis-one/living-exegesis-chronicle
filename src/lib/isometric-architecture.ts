import type { Shelter } from './native-shelter';
import { addTokenStops } from './color-gradation';
import { buildingGrammar, type BuildingGrounds, type BuildingGrammar } from './building-grammar';

/** Cached 3/4 elevations of real construction, not additional technologies. */
export interface BuildingPlan {
  width: number; wallHeight: number; roofHeight: number; storeys: number;
  openings: number; masonry: boolean; timber: boolean; thatch: boolean;
  roof: boolean; chimney: boolean; awning: boolean; civic: boolean;
  grammar: BuildingGrammar;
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
  p.closePath(); return p;
};
const line = (ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[]) => {
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
};
export function buildingPlan(shelter: Shelter, features: readonly string[], grounds?: BuildingGrounds): BuildingPlan {
  const hall = shelter.kind === 'hall', workshop = shelter.kind === 'workshop';
  const grammar = buildingGrammar(shelter, features, grounds);
  const roof = !!grammar.covering, timber = shelter.materials.includes('wood');
  return {
    // The builders' own practice sets the proportions: how steep their roofs, how high they raise the floor, how big a household the house is for.
    width: (hall ? 1.3 : workshop ? 1.12 : 1) * (hall || workshop ? 1 : 0.86 + 0.035 * Math.min(8, shelter.room)),
    wallHeight: (hall ? 48 : shelter.room >= 8 ? 43 : 35) + (grammar.foundation === 'low' ? 0 : 12) + Math.round(16 * (grammar.form.raise - 0.5)),
    roofHeight: (hall ? 27 : 11 + Math.round(26 * grammar.form.pitch) + Math.round((shelter.tq ?? 0) * 4)) + (grammar.tiers - 1) * 14,
    storeys: hall || shelter.room >= 8 ? 2 : 1,
    openings: hall ? 3 : workshop || shelter.room >= 8 ? 2 : 1,
    masonry: shelter.materials.includes('stone'), timber,
    thatch: shelter.materials.includes('thatch'), roof,
    // Only a recorded flue practice builds a chimney; a hearth whose way of keeping fire was never recorded lets its smoke out through the roof.
    chimney: features.includes('hearth') && grammar.hearth === 'flue' && shelter.materials.includes('stone'),
    awning: workshop && roof && timber, civic: hall || workshop, grammar,
  };
}
function wash(ctx: CanvasRenderingContext2D, shape: Path2D, x: number, y: number, w: number, h: number, base: string, p: BuildingPalette) {
  const gradient = ctx.createLinearGradient(x, y, x + w, y + h);
  addTokenStops(gradient, base, p.paper, p.ink);
  ctx.fillStyle = gradient; ctx.fill(shape);
  if (w > 8 && h > 9) {
    const band = Math.min(5, Math.max(1.5, h * .12));
    ctx.save(); ctx.clip(shape);
    ctx.globalAlpha = .3; ctx.fillStyle = p.paper; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * .68, y); ctx.lineTo(x + w * .55, y + band); ctx.lineTo(x, y + band * 1.35); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = .16; ctx.fillStyle = p.ink; ctx.fillRect(x, y + h - band, w, band);
    ctx.restore();
  }
  ctx.strokeStyle = p.ink; ctx.stroke(shape);
}
function courses(ctx: CanvasRenderingContext2D, face: Path2D, x: number, y: number, w: number, h: number, p: BuildingPalette, key: string) {
  ctx.save(); ctx.clip(face);
  for (let r = 0; r < Math.ceil(h / 7); r++) {
    for (let c = -1; c < Math.ceil(w / 12); c++) {
      const bx = x + c * 12 + (r % 2) * 6, by = y + r * 7;
      const tone = Math.round(9 + unit(`${key}:${r}:${c}`) * 12);
      ctx.fillStyle = `color-mix(in srgb, ${p.paper} ${tone}%, ${p.wall})`;
      ctx.fillRect(bx + .7, by + .6, 10.6, 5.8);
      ctx.fillStyle = `color-mix(in srgb, ${p.paper} 45%, ${p.wall})`; ctx.fillRect(bx + 1, by + .6, 10, .8);
      ctx.fillStyle = p.wallShade; ctx.fillRect(bx + 1, by + 5.8, 10, .7);
    }
  }
  ctx.restore();
}
function roofSheet(ctx: CanvasRenderingContext2D, shape: Path2D, x: number, y: number, w: number, h: number, pigment: string, p: BuildingPalette, woven: boolean) {
  wash(ctx, shape, x, y, w, h, pigment, p);
  ctx.save(); ctx.clip(shape);
  ctx.globalAlpha = .24; ctx.fillStyle = p.paper;
  ctx.fill(path([[x + 2, y + h * .72], [x + w * .24, y + h * .1], [x + w * .39, y + h * .1], [x + w * .18, y + h * .72]]));
  ctx.globalAlpha = .58; ctx.strokeStyle = p.paper; ctx.lineWidth = 1.2;
  line(ctx, [[x + 2, y + h * .68], [x + w * .22, y + h * .08]]);
  ctx.globalAlpha = 1;
  for (let r = 0; r < Math.ceil(h / 5); r++) {
    const ry = y + r * 5;
    ctx.strokeStyle = `color-mix(in srgb, ${p.ink} 35%, ${pigment})`; ctx.lineWidth = .9;
    line(ctx, [[x, ry + 4], [x + w, ry + 4]]);
    for (let c = 0; c < Math.ceil(w / 8); c++) {
      const cx = x + c * 8 + (r % 2) * 4;
      ctx.strokeStyle = `color-mix(in srgb, ${p.paper} 40%, ${pigment})`; ctx.lineWidth = .7;
      line(ctx, [[cx, ry + 1], [cx + (woven ? 1 : 5), ry + 1]]);
      ctx.strokeStyle = `color-mix(in srgb, ${p.ink} 24%, ${pigment})`;
      line(ctx, [[cx + 6, ry + 1], [cx + 6, ry + 4]]);
    }
  }
  ctx.restore(); ctx.strokeStyle = p.ink; ctx.lineWidth = 1.4; ctx.stroke(shape);
}

/** Every face is solid and rasterized once by the scene cache. Forms combine
 * independently; no glass panes, metal fittings, imported roof tiles or lamps. */
export function paintIsometricBuilding(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, shelter: Shelter, features: readonly string[], p: BuildingPalette, grounds?: BuildingGrounds) {
  const plan = buildingPlan(shelter, features, grounds), g = plan.grammar;
  const hw = 31 * plan.width, wh = plan.wallHeight, back = 12 * plan.width;
  const floor = g.foundation === 'low' ? 0 : 12;
  const wallPigment = plan.timber && !plan.masonry ? p.wood : p.wall;
  const roofPigment = g.covering === 'wood' ? p.wood : ['thatch', 'fibre', 'hide', 'reed'].includes(g.covering ?? '') ? p.mustard : p.wall;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 1.3;
  ctx.globalAlpha = .24; ctx.fillStyle = p.ink; ctx.beginPath(); ctx.ellipse(3, 4, hw * 1.13, back * .72, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;

  // Supports use the existing load-bearing material, never imaginary timber.
  if (g.foundation === 'piers') {
    for (const px of [-hw + 5, -hw * .3, hw * .3, hw - 5]) {
      const pier = path([[px - 2.8, -floor], [px + 2.8, -floor], [px + 2.8, 2], [px - 2.8, 2]]);
      wash(ctx, pier, px - 3, -floor, 6, floor, p.wood, p);
    }
  } else {
    const footing = path([[-hw - 3, -floor], [hw + 3, -floor], [hw + 5, 3], [-hw - 5, 3]]);
    wash(ctx, footing, -hw, -floor, hw * 2, floor + 4, wallPigment, p);
  }

  const inset = g.mass === 'battered' ? 6 : 0;
  const front = new Path2D();
  if (g.mass === 'rounded') front.roundRect(-hw, -wh, hw * 2, wh - floor, [13, 13, 5, 5]);
  else { front.moveTo(-hw, -floor); front.lineTo(hw, -floor); front.lineTo(hw - inset, -wh); front.lineTo(-hw + inset, -wh); front.closePath(); }
  const side = path([[hw, -floor], [hw + 9, -floor - back], [hw + 9 - inset, -wh - back], [hw - inset, -wh]]);
  wash(ctx, side, hw, -wh, 10, wh, plan.timber && !plan.masonry ? p.woodDark : p.wallShade, p);
  wash(ctx, front, -hw, -wh, hw * 2, wh, wallPigment, p);
  if (plan.masonry && g.method !== 'pack') courses(ctx, front, -hw, -wh, hw * 2, wh - floor, p, shelter.id);
  else if (plan.masonry) { ctx.save(); ctx.clip(front); ctx.strokeStyle = p.wallShade; ctx.lineWidth = .7; ctx.globalAlpha = .5; for (let r = 0; r < 5; r++) line(ctx, [[-hw, -floor - 6 - r * 8 + unit(`${shelter.id}:p${r}`) * 3], [hw, -floor - 8 - r * 8 + unit(`${shelter.id}:q${r}`) * 3]]); ctx.restore(); }
  // A tradition leaves a mark: the trim colour follows which practice the builders descend from, so houses raised in one line of teaching read as kin.
  const trim = g.lineage ? [p.teal, p.vermilion, p.mustard, p.woodDark][Math.floor(unit(g.lineage) * 4) % 4]! : undefined;
  if (trim) { ctx.fillStyle = trim; ctx.fillRect(-hw + inset, -wh, hw * 2 - 2 * inset, 3.2); ctx.fillStyle = p.ink; ctx.globalAlpha = .35; ctx.fillRect(-hw + inset, -wh + 3.2, hw * 2 - 2 * inset, .8); ctx.globalAlpha = 1; }
  if (g.mass === 'rounded') {
    // Broad envelope bands read as moulded earthen mass, not sci-fi technology.
    ctx.save(); ctx.clip(front); ctx.strokeStyle = p.wallShade; ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) line(ctx, [[-hw, -floor - 7 - r * 9], [hw, -floor - 7 - r * 9]]);
    ctx.restore();
  }
  if (plan.timber) {
    ctx.save(); ctx.clip(front); ctx.strokeStyle = p.woodDark; ctx.lineWidth = 3;
    for (const px of [-hw + 2, 0, hw - 2]) line(ctx, [[px, -floor], [px, -wh]]);
    for (const py of [-wh + 3, -wh * .52, -floor - 2]) line(ctx, [[-hw, py], [hw, py]]);
    ctx.lineWidth = 2;
    for (const d of [-1, 1]) line(ctx, [[d * hw * .85, -floor - 3], [d * hw * .4, -wh * .5]]);
    ctx.restore();
  }
  if (g.frame === 'woven') {
    ctx.save(); ctx.clip(front); ctx.strokeStyle = p.wallShade; ctx.lineWidth = .8;
    for (let a = -hw; a < hw; a += 5) line(ctx, [[a, -floor], [a + 10, -wh]]);
    for (let r = -wh; r < -floor; r += 5) line(ctx, [[-hw, r], [hw, r]]);
    ctx.restore();
  }

  // Recesses, not glass or metal. Stone-only buildings get stone thresholds.
  const door = new Path2D(); door.roundRect(-7, -floor - 24, 14, 24, [6, 6, 0, 0]);
  ctx.fillStyle = p.ink; ctx.fill(door); ctx.strokeStyle = trim ?? wallPigment; ctx.lineWidth = 2; ctx.stroke(door);
  if (plan.timber) {
    ctx.fillStyle = p.woodDark; ctx.fillRect(-5, -floor - 20, 10, 20);
    ctx.strokeStyle = p.wood; ctx.lineWidth = .8;
    for (let k = -3; k <= 3; k += 3) line(ctx, [[k, -floor - 19], [k, -floor - 1]]);
  }
  for (let k = 0; k < plan.openings; k++) {
    const px = -hw + 10 + k * (hw * 2 - 20) / Math.max(1, plan.openings - 1);
    if (Math.abs(px) < 10 && plan.storeys === 1) continue;
    const py = -wh + 9, opening = new Path2D(); opening.roundRect(px - 4, py, 8, 11, [3, 3, 0, 0]);
    ctx.fillStyle = p.ink; ctx.fill(opening); ctx.strokeStyle = wallPigment; ctx.lineWidth = 2; ctx.stroke(opening);
    ctx.fillStyle = wallPigment; ctx.fillRect(px - 5, py + 11, 10, 2);
  }
  if (floor) {
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = wallPigment; ctx.fillRect(-10 - r * 2, -floor + r * 4, 20 + r * 4, 3);
      ctx.fillStyle = plan.timber ? p.woodDark : p.wallShade; ctx.fillRect(-10 - r * 2, -floor + r * 4 + 3, 20 + r * 4, 1.5);
    }
  }

  if (plan.chimney) {
    const chimney = path([[hw * .5, -wh - 9], [hw * .75, -wh - 9], [hw * .75, -wh - plan.roofHeight - 18], [hw * .5, -wh - plan.roofHeight - 18]]);
    wash(ctx, chimney, hw * .5, -wh - plan.roofHeight - 18, 10, 30, p.wall, p);
  }
  if (plan.roof) {
    const rh = plan.roofHeight, base = -wh - 1;
    if (g.roof === 'dome') {
      const dome = new Path2D(); dome.moveTo(-hw - 3, base);
      dome.bezierCurveTo(-hw - 3, base - rh * 1.25, hw + 6, base - rh * 1.25, hw + 9, base - back / 2);
      dome.lineTo(hw, base + 3); dome.lineTo(-hw - 3, base + 3); dome.closePath();
      wash(ctx, dome, -hw, base - rh, hw * 2, rh, roofPigment, p);
      ctx.save(); ctx.clip(dome); ctx.strokeStyle = p.wallShade; ctx.lineWidth = 1;
      for (let r = 1; r < 4; r++) line(ctx, [[-hw, base - r * rh / 4], [hw + 9, base - r * rh / 4]]);
      ctx.restore();
    } else if (g.roof === 'flat') {
      const deck = path([[-hw - 2, base], [hw + 3, base], [hw + 11, base - back], [-hw + 6, base - back]]);
      wash(ctx, deck, -hw, base - back, hw * 2, back, roofPigment, p);
      const parapet = path([[-hw - 2, base - 4], [hw + 3, base - 4], [hw + 3, base + 3], [-hw - 2, base + 3]]);
      wash(ctx, parapet, -hw, base - 4, hw * 2, 7, roofPigment, p);
    } else {
      for (let tier = 0; tier < g.tiers; tier++) {
        const width = hw + 6 - tier * 9, bottom = base - tier * 16, peak = bottom - (rh - tier * 12);
        const sheet = new Path2D(); sheet.moveTo(-width, bottom);
        if (g.roof === 'swept') { sheet.quadraticCurveTo(-width * .45, bottom + 5, 0, peak); sheet.quadraticCurveTo(width * .45, bottom + 5, width + 6, bottom - back * .45); }
        else { sheet.lineTo(0, peak); sheet.lineTo(width + 6, bottom - back * .45); }
        sheet.lineTo(width + 6, bottom + 4 - back * .45); sheet.lineTo(-width, bottom + 4); sheet.closePath();
        roofSheet(ctx, sheet, -width, peak, width * 2 + 6, bottom - peak + 4, roofPigment, p, plan.thatch || g.covering === 'fibre');
        if (g.frame === 'bracketed') {
          for (const d of [-1, 1]) for (let b = 0; b < 3; b++) {
            ctx.fillStyle = p.woodDark; ctx.fillRect(d * (hw - 9) - 4 - b, bottom + 4 + b * 2, 8 + b * 2, 2);
            ctx.fillStyle = p.wood; ctx.fillRect(d * (hw - 9) - 3 - b, bottom + 4 + b * 2, 6 + b * 2, .8);
          }
        }
      }
    }
  }
  // The real top of whatever roof was drawn, so a finial or smoke never floats above a flat deck or a dome.
  const roofTop = g.roof === 'flat' ? -wh - 1 - back : g.roof === 'dome' ? -wh - 1 - plan.roofHeight * .94 : -wh - 1 - plan.roofHeight;
  // Spent on show: a painted ridge-finial, trimmed eaves and a painted door surround for those who could afford them; patches and a propped corner for those who could not.
  if (g.ornament > 0 && plan.roof && !plan.civic) {
    const tcol = trim ?? p.vermilion, peak = roofTop;
    ctx.fillStyle = tcol; ctx.strokeStyle = p.ink; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-2.5, peak + 1); ctx.lineTo(0, peak - 8 - 3 * g.ornament); ctx.lineTo(2.5, peak + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (g.ornament > 1) { ctx.beginPath(); ctx.arc(0, peak - 11 - 3 * g.ornament, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = tcol; ctx.fillRect(-hw - 3, -wh + 3, hw * 2 + 6, 1.8);
    ctx.strokeStyle = tcol; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.roundRect(-9.5, -floor - 26.5, 19, 26.5, [8, 8, 0, 0]); ctx.stroke();
    if (g.ornament > 2) for (const d of [-1, 1]) { ctx.fillStyle = tcol; ctx.fillRect(d * (hw - 3) - 1.5, -wh, 3, wh - floor); }
  } else if (g.grade < 0 && plan.roof && !plan.civic) {
    ctx.fillStyle = p.woodDark; ctx.globalAlpha = .45;
    for (let k = 0; k < 3; k++) ctx.fillRect(-hw * .6 + unit(`${shelter.id}:pt${k}`) * hw * 1.1, -wh - 4 - plan.roofHeight * (.15 + .2 * k), 9, 5);
    ctx.globalAlpha = 1; ctx.strokeStyle = p.wood; ctx.lineWidth = 2.4; line(ctx, [[-hw - 5, 1], [-hw + 2, -wh * .6]]);
  }
  // Smoke: a flue draws it up clean and thin; a ring or a pit lets it find the roof; an open fire fills the house and rolls out where it can.
  if (features.includes('hearth') && plan.roof) {
    const hx = plan.chimney ? hw * .62 : 0, hy = plan.chimney ? -wh - plan.roofHeight - 22 : roofTop - 1, thick = g.hearth === 'flue' ? 0.5 : g.hearth === 'ring' || g.hearth === 'bank' ? 1 : g.hearth ? 1.3 : 1;
    ctx.save(); ctx.fillStyle = p.paper; ctx.strokeStyle = p.ink; ctx.lineWidth = .6;
    for (let k = 0; k < 4; k++) { ctx.globalAlpha = .6 - k * .12; ctx.beginPath(); ctx.ellipse(hx + k * 3 + unit(`${shelter.id}:sm${k}`) * 2, hy - k * 8 * thick, (3 + k * 1.6) * thick, (2.4 + k) * thick, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  if (plan.awning) {
    const sheet = path([[hw * .45, -19], [hw + 11, -23], [hw + 16, -12], [hw * .5, -7]]);
    wash(ctx, sheet, hw * .4, -23, 25, 16, roofPigment, p);
    ctx.strokeStyle = p.woodDark; ctx.lineWidth = 2.5; line(ctx, [[hw + 15, -12], [hw + 15, 1]]);
  }
  ctx.restore();
}
