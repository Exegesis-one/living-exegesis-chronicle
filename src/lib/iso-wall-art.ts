// Chunky block faces for the 3/4 ground view (display only). A wall is a stack of the ground's own layers seen from the side: a grass lip that
// overhangs, a soil band, then coursed stone in bold blocks with a lit top edge and a dark underside; where a stream runs over the edge the wall carries a waterfall.
// Colours come from the tile's own cover and rock (passed in); nothing here chooses a style for a world.
type RGB = readonly number[];
const rgb = (c: RGB, k = 1) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(' ')})`;
const unit = (text: string) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
export interface WallSpec { x0: number; fy: number; T: number; drop: number; rock: RGB; top: RGB; soft: boolean; key: string; eastLow: boolean; westLow: boolean; ink: string; /** art pixel size in world pixels when the picture will be pixelated (shapes then sit on that grid), else 1 */ u?: number }
export function paintWall(ctx: CanvasRenderingContext2D, s: WallSpec) {
  const u = s.u ?? 1, q = (v: number) => Math.round(v / u) * u, { T, rock, top, key } = s, x0 = q(s.x0), fy = q(s.fy), drop = q(s.drop), soilH = s.soft ? q(Math.min(6, Math.max(3, drop * .28))) : 0, course = q(11), gap = Math.max(1, u * (u > 1 ? 1 : 1.6));
  const soil: RGB = [rock[0]! * .55 + 70, rock[1]! * .5 + 45, rock[2]! * .4 + 25], half = q(T / 2);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, fy, T, drop); ctx.clip();
  ctx.fillStyle = rgb(rock, u > 1 ? .3 : .46); ctx.fillRect(x0, fy, T, drop); // the dark core the blocks sit on, so mortar reads as stone
  // Soil band under the lip, then stone: the deeper, the darker.
  if (soilH) { ctx.fillStyle = rgb(soil, .95); ctx.fillRect(x0, fy, T, soilH); ctx.fillStyle = rgb(soil, .7); ctx.fillRect(x0, fy + soilH - u, T, u); for (let k = 0; k < (u > 1 ? 0 : 4); k++) { ctx.fillStyle = rgb(soil, 1.2); ctx.fillRect(q(x0 + unit(key + 's' + k) * (T - 3)), q(fy + u + unit(key + 't' + k) * Math.max(0, soilH - 2 * u)), u, u); } }
  for (let r = 0, v = soilH; v < drop; r++, v += course) {
    const off = ((r + Math.floor(unit(key + 'o') * 2)) % 2) * q(T / 4), k = .98 - (v / Math.max(1, drop)) * (u > 1 ? .22 : .42);
    for (let bx = x0 - half + off; bx < x0 + T; bx += half) {
      const tone = u > 1 ? .95 + unit(`${key}:${r}:${Math.round(bx)}`) * .1 : .88 + unit(`${key}:${r}:${Math.round(bx)}`) * .26, sx = bx + gap / 2, sy = fy + v + gap / 2, w = half - gap, h = Math.min(course, drop - v + 2 * u) - gap;
      ctx.fillStyle = rgb(rock, k * tone); if (u > 1) ctx.fillRect(sx, sy, w, h); else { ctx.beginPath(); ctx.roundRect(sx, sy, w, h, 2.2); ctx.fill(); }
      ctx.fillStyle = rgb(rock, k * tone * (u > 1 ? 1.32 : 1.28)); ctx.fillRect(sx + (u > 1 ? 0 : 1.2), sy, w - (u > 1 ? 0 : 2.4), Math.max(u, 2));
      if (u === 1) { ctx.fillStyle = rgb(rock, k * tone * .58); ctx.fillRect(sx + 1.2, sy + h - 2, w - 2.4, 2); }
      if (s.soft && r === 0 && unit(`${key}:m${bx}`) > .55) { ctx.fillStyle = rgb([top[0]! * .8, top[1]! * .95, top[2]! * .7], 1); ctx.fillRect(sx + u, sy, q(w * .45), Math.max(u, 2.4)); }
    }
  }
  ctx.restore();
  ctx.fillStyle = `color-mix(in srgb, ${s.ink} 60%, transparent)`; ctx.fillRect(x0, fy + drop - Math.max(u, 2), T, Math.max(u, 2));
  if (s.eastLow) { ctx.fillStyle = `color-mix(in srgb, ${s.ink} 35%, transparent)`; ctx.fillRect(x0 + T - Math.max(u, 2), fy, Math.max(u, 2), drop); }
  if (s.westLow) { ctx.fillStyle = `color-mix(in srgb, ${s.ink} 18%, transparent)`; ctx.fillRect(x0, fy, Math.max(u, 2), drop); }
}
/** The turf edge that overhangs the wall: a scalloped lip with a lit rim, drawn after the top so it lies over the first of the wall. */
export function paintLip(ctx: CanvasRenderingContext2D, x0: number, fy: number, T: number, top: RGB, key: string, u = 1) {
  const q = (v: number) => Math.round(v / u) * u; fy = q(fy); const h = u > 1 ? 2 * u : 4.5, st = u > 1 ? u : 3; ctx.fillStyle = rgb(top, .86); ctx.beginPath(); ctx.moveTo(x0, fy - 1);
  for (let x = 0; x < T; x += st) { const yy = fy + h + (u > 1 ? (unit(`${key}:l${x}`) > .5 ? u : 0) : unit(`${key}:l${x}`) * 2.6); ctx.lineTo(x0 + x, yy); ctx.lineTo(x0 + x + st, yy); } ctx.lineTo(x0 + T, fy - 1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rgb(top, 1.18); ctx.fillRect(x0, fy - Math.max(u, 1.5), T, Math.max(u, 2)); if (u === 1) { ctx.fillStyle = rgb(top, .62); for (let x = 1; x < T; x += 4) if (unit(`${key}:d${x}`) > .5) ctx.fillRect(x0 + x, fy + h - 1, 2, 2); }
}
/** A stream going over the edge: bright falling water down the wall, a pale spray and a darker pool at the foot. */
export function paintFall(ctx: CanvasRenderingContext2D, x0: number, fy: number, T: number, drop: number, water: RGB, key: string, u = 1) {
  const q = (v: number) => Math.round(v / u) * u; fy = q(fy); drop = q(drop); const w = q(T * .62), fx = x0 + (T - w) / 2, g = ctx.createLinearGradient(0, fy, 0, fy + drop); g.addColorStop(0, rgb(water, 1.25)); g.addColorStop(1, rgb(water, .9));
  ctx.fillStyle = g; ctx.fillRect(fx, fy - 1, w, drop + 1);
  ctx.fillStyle = 'rgb(255 255 255 / .55)'; for (let k = 0; k < 4; k++) ctx.fillRect(q(fx + 2 + unit(`${key}:f${k}`) * (w - 5)), q(fy + unit(`${key}:g${k}`) * drop * .5), Math.max(u, 1.8), q(drop * (.35 + unit(`${key}:h${k}`) * .5)));
  ctx.fillStyle = rgb(water, .62); ctx.fillRect(fx - 1, fy, 1.5, drop); ctx.fillRect(fx + w - .5, fy, 1.5, drop);
  ctx.fillStyle = 'rgb(255 255 255 / .8)'; ctx.beginPath(); ctx.ellipse(x0 + T / 2, fy + drop, w * .65, 3, 0, 0, Math.PI * 2); ctx.fill();
}
