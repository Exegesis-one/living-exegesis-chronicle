import type { Territory } from './native-territory';
import { isCivic, type Shelter } from './native-shelter';
import type { Prop } from './territory-scenery';
import { PAINT, skinColour, coatColour, type Appearance } from './native-appearance';
import type { BodyPlan } from './native-bodyplan';
import { creature, type Show } from './territory-creature';
import { meshOrganism } from './territory-organism';
import { meshRock } from './landscape-material';
// The places and people of a territory as low-poly 3D models, built from what the world recorded: what each shelter is and what has been made over it (wall, roof, hearth...), in what material, and who lives in it.
// Nothing here is invented: kind, features and materials come from the shelter record; where a thing stands inside its tile, and the look of one person against another, is cosmetic and fixed by the record's id.
// Units are the territory's fine tiles. Things are drawn larger than life so they read from a distance; closing in shows them properly.
type V3 = [number, number, number]; type RGB = [number, number, number];
export interface PlaceIn { shelter: Shelter; features: string[] }
export interface FolkIn { id: string; name: string; tx: number; ty: number; home?: Shelter; app?: Appearance; work?: string; /** Draw the already-derived 2D print at this anchor, not another 3D body. */ planar?: boolean; /** the body this world's lineage has (native-bodyplan.ts), and how much of its display and brood organs this person shows; absent: the old human outline */ plan?: BodyPlan; show?: Show; size?: number }
export interface Models { pos: Float32Array; col: Uint8Array; mv: Float32Array; count: number; people: { id: string; gx: number; gy: number; gz: number; yaw: number }[]; places: { id: string; gx: number; gy: number; gz: number }[] }

export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export const rnd = (s: string, i: number) => hash(`${s}#${i}`);
/** The fewest divisions any curved form gets, so nothing reads as faceted even up close. */
export const MIN_SEG = 8, MIN_RINGS = 5, MIN_LIMB = 5;
/** Chunky style: limbs, trunks and stalks are drawn this much thicker than their recorded proportions, so forms read as heavy and substantial. Display only. */
export const CHUNK = 1.35;
export const mix = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

export class Mesh {
  pos: number[] = []; col: number[] = []; /** per-vertex motion: anchor x,y,z and kind+phase (0 still, 1 plant sway, 2 roaming beast, 3 ambling person, 4 person at work, 5 still dwelling revealed with its settlement) — read only by the shader */ mv: number[] = []; motion: [number, number, number, number] = [0, 0, 0, 0]; ox = 0; oy = 0; oz = 0; yaw = 0; cx = 0; cy = 0; cz = 0; seed = ''; pitch = 0; pivot = 0;
  at(x: number, y: number, z: number, yaw: number, seed: string) { this.ox = x; this.oy = y; this.oz = z; this.yaw = yaw; this.seed = seed; }
  /** Everything above `pivot` leans forward by `pitch` (a person bent to their work); below it, untouched. */
  private w(q: V3): V3 { let p = q; if (this.pitch && q[1] > this.pivot) { const d = q[1] - this.pivot; p = [q[0], this.pivot + Math.cos(this.pitch) * d, q[2] + Math.sin(this.pitch) * d]; } const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [this.ox + p[0] * c + p[2] * s, this.oy + p[1], this.oz - p[0] * s + p[2] * c]; }
  /** One triangle, its normal turned to face away from the shape's own centre (set by centre()), so lighting is right whichever way it was wound. */
  tri(a: V3, b: V3, c: V3, rgb: RGB) { this.triV(a, b, c, rgb, rgb, rgb); }
  /** A triangle with its own colour and (optionally) its own surface normal at each corner, so curved forms shade and blend smoothly instead of in facets. Normals are given in the shape's local frame. */
  triV(a: V3, b: V3, c: V3, ca: RGB, cb: RGB, cc: RGB, na?: V3, nb?: V3, nc?: V3) {
    const A = this.w(a), B = this.w(b), C = this.w(c), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const ctr = this.w([this.cx, this.cy, this.cz]), mx = (A[0] + B[0] + C[0]) / 3 - ctr[0], my = (A[1] + B[1] + C[1]) / 3 - ctr[1], mz = (A[2] + B[2] + C[2]) / 3 - ctr[2];
    if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const P = [A, B, C], K = [ca, cb, cc], N = [na, nb, nc];
    for (let i = 0; i < 3; i++) { const p = P[i]!, k = K[i]!, q = N[i]; let n0 = nx, n1 = ny, n2 = nz; if (q) { const r = this.rot(q), d = r[0] * nx + r[1] * ny + r[2] * nz; if (d > -0.2) { n0 = r[0]; n1 = r[1]; n2 = r[2]; } else { n0 = -r[0]; n1 = -r[1]; n2 = -r[2]; } } this.pos.push(p[0], p[1], p[2], n0, n1, n2); this.mv.push(this.motion[0], this.motion[1], this.motion[2], this.motion[3]); this.col.push(Math.max(0, Math.min(255, k[0])), Math.max(0, Math.min(255, k[1])), Math.max(0, Math.min(255, k[2])), 255); }
  }
  /** A local direction carried through the same pitch and yaw as the points, normalised. */
  private rot(q: V3): V3 { const d = q; const c = Math.cos(this.yaw), s = Math.sin(this.yaw), r: V3 = [d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c], l = Math.hypot(r[0], r[1], r[2]) || 1; return [r[0] / l, r[1] / l, r[2] / l]; }
  quad(a: V3, b: V3, c: V3, d: V3, rgb: RGB) { this.tri(a, b, c, rgb); this.tri(a, c, d, rgb); }
  private quadV(a: V3, b: V3, c: V3, d: V3, ca: RGB, cb: RGB, cc: RGB, cd: RGB, na: V3, nb: V3, nc: V3, nd: V3) { this.triV(a, b, c, ca, cb, cc, na, nb, nc); this.triV(a, c, d, ca, cc, cd, na, nc, nd); }
  /** A colour that drifts gradually across a form rather than sitting as one flat shade: t runs -1 (underside) to 1 (crown); a slow seeded wave across the surface keeps neighbouring tones related, never speckled. */
  shade(rgb: RGB, t: number, p: V3, tag = 0): RGB {
    const ph = rnd(this.seed, tag + 4242) * 6.283, w = 0.05 * Math.sin(p[0] * 2.1 + ph) * Math.sin(p[2] * 1.7 + p[1] * 1.3 + ph * 0.7);
    const k = 0.86 + 0.16 * t + w, warm = Math.max(0, t) * 14, cool = Math.max(0, -t) * 10;
    return [rgb[0] * k + warm, rgb[1] * k + warm * 0.7, rgb[2] * k - warm * 0.5 + cool * 0.4];
  }
  centre(x: number, y: number, z: number) { this.cx = x; this.cy = y; this.cz = z; }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, rgb: RGB) {
    this.centre((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const p = (x: number, y: number, z: number): V3 => [x, y, z];
    this.quad(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), mix(rgb, 1)); this.quad(p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), mix(rgb, 0.92));
    this.quad(p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0), mix(rgb, 0.96)); this.quad(p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), mix(rgb, 0.96));
    this.quad(p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0), mix(rgb, 1.08)); this.quad(p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1), mix(rgb, 0.6));
  }
  /** A rounded lump: a finely divided ellipsoid (never fewer than MIN_SEG around and MIN_RINGS down), its surface gently nudged by the seed, with true curved normals and a colour that grades from underside to crown. */
  blob(x: number, y: number, z: number, rx: number, ry: number, rz: number, rgb: RGB, jit = 0.18, seg = 7, rings = 4, tag = 0) {
    this.centre(x, y, z); seg = Math.max(seg, MIN_SEG); rings = Math.max(rings, MIN_RINGS); jit *= 0.55;
    const pts: V3[][] = [], nrm: V3[][] = [], cl: RGB[][] = [];
    // jitter is a few smooth lobes around the form, not independent per vertex, so the lump stays soft
    const ph = rnd(this.seed, tag * 977 + 1) * 6.283, lobes = 2 + Math.floor(rnd(this.seed, tag * 977 + 2) * 3);
    for (let r = 0; r <= rings; r++) { const row: V3[] = [], nr: V3[] = [], cr: RGB[] = [], phi = Math.PI * r / rings; for (let s = 0; s < seg; s++) { const th = 2 * Math.PI * s / seg, j = 1 + jit * Math.sin(th * lobes + ph) * Math.sin(phi * 2 + ph * 0.5) * Math.sin(phi), sx = Math.sin(phi) * Math.cos(th), cy = Math.cos(phi), sz = Math.sin(phi) * Math.sin(th), P: V3 = [x + sx * rx * j, y + cy * ry * j, z + sz * rz * j]; row.push(P); nr.push([sx / (rx || 1e-3), cy / (ry || 1e-3), sz / (rz || 1e-3)]); cr.push(this.shade(rgb, cy, P, tag)); } pts.push(row); nrm.push(nr); cl.push(cr); }
    for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { const s2 = (s + 1) % seg; this.quadV(pts[r]![s]!, pts[r]![s2]!, pts[r + 1]![s2]!, pts[r + 1]![s]!, cl[r]![s]!, cl[r]![s2]!, cl[r + 1]![s2]!, cl[r + 1]![s]!, nrm[r]![s]!, nrm[r]![s2]!, nrm[r + 1]![s2]!, nrm[r + 1]![s]!); }
  }
  /** A cylinder or cone frustum standing on y0, round enough to read as round, graded from foot to top. */
  cyl(x: number, y0: number, z: number, r0: number, r1: number, h: number, rgb: RGB, seg = 7) {
    this.centre(x, y0 + h / 2, z); seg = Math.max(seg, MIN_SEG); r0 *= CHUNK; r1 *= CHUNK; const slope = (r0 - r1) / (h || 1e-3);
    const lo = this.shade(rgb, -0.7, [x, y0, z]), hi = this.shade(rgb, 0.8, [x, y0 + h, z]), cap = this.shade(rgb, 1, [x, y0 + h, z]);
    for (let s = 0; s < seg; s++) { const a = 2 * Math.PI * s / seg, b = 2 * Math.PI * (s + 1) / seg, na: V3 = [Math.cos(a), slope, Math.sin(a)], nb: V3 = [Math.cos(b), slope, Math.sin(b)], A0: V3 = [x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], B0: V3 = [x + Math.cos(b) * r0, y0, z + Math.sin(b) * r0], B1: V3 = [x + Math.cos(b) * r1, y0 + h, z + Math.sin(b) * r1], A1: V3 = [x + Math.cos(a) * r1, y0 + h, z + Math.sin(a) * r1];
      this.quadV(A0, B0, B1, A1, lo, lo, hi, hi, na, nb, nb, na);
      if (r1 > 0.01) this.triV([x, y0 + h, z], A1, B1, cap, hi, hi, [0, 1, 0], [0, 1, 0], [0, 1, 0]); }
  }
  /** A tapered limb between two points (a leg, an arm, a neck): round, not a slab, its tone running smoothly along its length. */
  limb(a: V3, b: V3, r0: number, r1: number, rgb: RGB, seg = 6) {
    seg = Math.max(seg, MIN_LIMB); r0 *= CHUNK; r1 *= CHUNK;
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, ax = dx / L, ay = dy / L, az = dz / L;
    // two directions across the limb
    let ux = ay, uy = -ax, uz = 0; if (Math.hypot(ux, uy) < 0.1) { ux = 0; uy = az; uz = -ay; } const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;
    this.centre((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    const dir = (i: number): V3 => { const t = 2 * Math.PI * i / seg; return [Math.cos(t) * ux + Math.sin(t) * vx, Math.cos(t) * uy + Math.sin(t) * vy, Math.cos(t) * uz + Math.sin(t) * vz]; };
    const ring = (c: V3, r: number, i: number): V3 => { const d = dir(i); return [c[0] + r * d[0], c[1] + r * d[1], c[2] + r * d[2]]; };
    const up = dy >= 0 ? 1 : -1, ca = this.shade(rgb, -0.3 * up, a), cb = this.shade(rgb, 0.3 * up, b), sl = (r0 - r1) / L;
    for (let i = 0; i < seg; i++) { const d0 = dir(i), d1 = dir(i + 1), n0: V3 = [d0[0] + ax * sl, d0[1] + ay * sl, d0[2] + az * sl], n1: V3 = [d1[0] + ax * sl, d1[1] + ay * sl, d1[2] + az * sl], t0 = 0.12 * d0[1], t1 = 0.12 * d1[1];
      this.quadV(ring(a, r0, i), ring(a, r0, i + 1), ring(b, r1, i + 1), ring(b, r1, i), mix(ca, 1 + t0), mix(ca, 1 + t1), mix(cb, 1 + t1), mix(cb, 1 + t0), n0, n1, n1, n0); }
  }
  /** A pitched roof over a rectangle, ridge running along x. */
  gable(x0: number, z0: number, x1: number, z1: number, yEave: number, yRidge: number, rgb: RGB) {
    const zm = (z0 + z1) / 2; this.centre((x0 + x1) / 2, (yEave + yRidge) / 2, zm);
    this.quad([x0, yEave, z1], [x1, yEave, z1], [x1, yRidge, zm], [x0, yRidge, zm], mix(rgb, 1.05)); this.quad([x1, yEave, z0], [x0, yEave, z0], [x0, yRidge, zm], [x1, yRidge, zm], mix(rgb, 0.85));
    this.tri([x0, yEave, z0], [x0, yEave, z1], [x0, yRidge, zm], mix(rgb, 0.8)); this.tri([x1, yEave, z1], [x1, yEave, z0], [x1, yRidge, zm], mix(rgb, 0.8));
    for (let i = 1; i < 6; i++) { const xx = x0 + (x1 - x0) * i / 6; this.box(xx - 0.05, yEave + 0.05, z1 - 0.05, xx + 0.05, yRidge - 0.1, z1 + 0.02, mix(rgb, 0.7)); } // bundles
  }
}

const STONE: RGB = [128, 124, 118], TIMBER: RGB = [128, 92, 56], EARTH: RGB = [158, 118, 78], THATCH: RGB = [196, 164, 82], BOUND: RGB = [110, 80, 52], DARK: RGB = [14, 12, 10], LEAF: RGB = [58, 112, 46];

/** One person: body surface from their heredity, coat cut or grown, marks, and only the dress their world's ways have reached. Nothing is chosen here; it is all read from the record (native-appearance.ts). */
function person(m: Mesh, id: string, app?: Appearance) {
  const A = app ?? { pigment: 0.5, coat: 0.5, curl: 0.5, tone: 0.5, stature: 0.5, girth: 0.5, reach: 0.5, grown: 1, hale: 1, length: 1, paint: undefined, wear: undefined }, u = (0.84 + 0.32 * A.stature) * A.grown * (0.94 + 0.06 * A.hale), gw = 0.85 + 0.3 * A.girth * (0.9 + 0.1 * A.hale), lr = 0.92 + 0.16 * A.reach; // height from the stature locus, growth and health; breadth from girth; legs from reach
  const skin = skinColour(A.pigment), coatC = coatColour(A.tone), body: RGB = [skin[0] + (coatC[0] - skin[0]) * Math.max(0, A.coat - 0.45) * 1.4, skin[1] + (coatC[1] - skin[1]) * Math.max(0, A.coat - 0.45) * 1.4, skin[2] + (coatC[2] - skin[2]) * Math.max(0, A.coat - 0.45) * 1.4];
  const paint = A.paint ? PAINT[A.paint] : undefined, wear = A.wear;
  const cloth: RGB = wear === 'hide wrap' ? [118, 84, 56] : wear === 'bark wrap' ? [112, 88, 62] : wear === 'woven mantle' ? [176, 150, 98] : [190, 160, 100];
  // A body that is round and jointed, standing with its weight on one leg and a little different from the next person: stride, lean and the swing of the arms come from who they are.
  const st = (rnd(id, 11) - 0.5) * 0.5 * u, lean = (rnd(id, 12) - 0.5) * 0.16 * u, sw = (rnd(id, 13) - 0.5) * 0.5 * u, sh = 0.52 * u * gw, br = 0.3 * u * gw; // stride, lean, arm swing, half-shoulder, half-breadth
  const hip = 1.5 * u * lr, nk = 2.52 * u, lx = 0.22 * u * gw; if (m.pitch) m.pivot = hip;
  m.limb([-lx, hip, 0], [-lx - 0.04 * u, 0.62 * u, st], 0.2 * u, 0.15 * u, body); m.limb([-lx - 0.04 * u, 0.62 * u, st], [-lx, 0.06 * u, st * 1.25], 0.15 * u, 0.1 * u, mix(body, 0.96)); m.blob(-lx, 0.04 * u, st * 1.45 + 0.1 * u, 0.12 * u, 0.06 * u, 0.2 * u, mix(body, 0.85), 0.05, 6, 3, 3);
  m.limb([lx, hip, 0], [lx + 0.04 * u, 0.62 * u, -st], 0.2 * u, 0.15 * u, body); m.limb([lx + 0.04 * u, 0.62 * u, -st], [lx, 0.06 * u, -st * 1.25], 0.15 * u, 0.1 * u, mix(body, 0.96)); m.blob(lx, 0.04 * u, -st * 1.45 + 0.1 * u, 0.12 * u, 0.06 * u, 0.2 * u, mix(body, 0.85), 0.05, 6, 3, 4);
  m.limb([0, hip - 0.05 * u, 0], [lean, nk - 0.05 * u, 0], 0.4 * u, 0.5 * u, body, 7); // trunk, narrow at the waist
  m.blob(lean, 2.15 * u, 0, br * 1.5, 0.45 * u, 0.3 * u, mix(body, 1.04), 0.05, 7, 4, 5); // chest
  m.limb([-sh, nk - 0.08 * u, 0], [-sh - 0.16 * u, 1.85 * u, sw], 0.14 * u, 0.11 * u, mix(body, 0.97)); m.limb([-sh - 0.16 * u, 1.85 * u, sw], [-sh - 0.1 * u, 1.22 * u, sw * 1.8], 0.11 * u, 0.08 * u, mix(body, 0.95)); m.blob(-sh - 0.1 * u, 1.17 * u, sw * 1.8, 0.1 * u, 0.1 * u, 0.1 * u, skin, 0.05, 6, 3, 6);
  m.limb([sh, nk - 0.08 * u, 0], [sh + 0.16 * u, 1.85 * u, -sw], 0.14 * u, 0.11 * u, mix(body, 0.97)); m.limb([sh + 0.16 * u, 1.85 * u, -sw], [sh + 0.1 * u, 1.22 * u, -sw * 1.8], 0.11 * u, 0.08 * u, mix(body, 0.95)); m.blob(sh + 0.1 * u, 1.17 * u, -sw * 1.8, 0.1 * u, 0.1 * u, 0.1 * u, skin, 0.05, 6, 3, 7);
  m.limb([lean, nk - 0.05 * u, 0], [lean, 2.72 * u, 0.02 * u], 0.12 * u, 0.1 * u, skin); // neck
  // Dress: only what the world has come to.
  if (wear === 'hide wrap' || wear === 'bark wrap') { m.box(-0.64 * u, 1.1 * u, -0.34 * u, 0.64 * u, 2.2 * u, 0.34 * u, cloth); m.box(-0.64 * u, 2.0 * u, -0.34 * u, 0.2 * u, 2.5 * u, 0.34 * u, mix(cloth, 0.9)); }
  else if (wear === 'fibre skirt') { m.cyl(0, 0.85 * u, 0, 0.78 * u, 0.58 * u, 0.7 * u, cloth, 8); }
  else if (wear === 'woven mantle') { m.box(-0.7 * u, 1.4 * u, -0.38 * u, 0.7 * u, 2.55 * u, 0.38 * u, cloth); for (let i = 0; i < 4; i++) m.box(-0.71 * u, (1.55 + i * 0.28) * u, -0.39 * u, 0.71 * u, (1.65 + i * 0.28) * u, 0.39 * u, mix(cloth, 0.62)); m.box(-0.4 * u, 0.7 * u, -0.28 * u, 0.4 * u, 1.4 * u, 0.28 * u, mix(cloth, 0.9)); }
  // Marks on the skin, in what the ground gave.
  if (paint) { m.box(-0.59 * u, 2.1 * u, 0.29 * u, 0.59 * u, 2.2 * u, 0.32 * u, paint); m.box(-0.35 * u, 0.2 * u, 0.2 * u, -0.1 * u, 0.55 * u, 0.24 * u, paint); m.box(0.1 * u, 0.2 * u, 0.2 * u, 0.35 * u, 0.55 * u, 0.24 * u, paint); }
  m.blob(0, 2.95 * u, 0, 0.4 * u, 0.42 * u, 0.4 * u, skin, 0.05, 7, 4, 1);
  if (paint) m.box(-0.38 * u, 2.9 * u, 0.3 * u, 0.38 * u, 3.0 * u, 0.42 * u, paint);
  // The coat on the head: how much the lineage grew, how long since it was cut, how tightly it curls.
  const grown = A.coat * A.length; if (grown > 0.08) { const hair = coatC, j = 0.06 + 0.3 * A.curl; m.blob(0, 3.08 * u, -0.04 * u, (0.43 + 0.22 * A.curl * grown) * u, (0.2 + 0.28 * grown) * u, (0.43 + 0.2 * A.curl * grown) * u, hair, j, 7, 3, 2);
    if (grown > 0.45 && A.curl < 0.6) m.box(-0.34 * u, (2.95 - 1.0 * grown) * u, -0.42 * u, 0.34 * u, 3.05 * u, -0.2 * u, mix(hair, 0.9)); }
}

function dim(s: Shelter) { const w = s.kind === 'hall' ? 13 : s.kind === 'workshop' ? 8 : Math.min(11, 5.5 + s.room * 0.55); return { w, d: Math.max(4.2, w * 0.78) }; }

function wallSlab(m: Mesh, x0: number, z0: number, x1: number, z1: number, h: number, mat: RGB, courses: boolean, vertical: boolean) {
  if (vertical) { const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = along ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(len / 0.55)); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, k = 0.82 + 0.34 * rnd(m.seed, i * 7 + Math.round(x0 * 3 + z0 * 5)); if (along) m.box(x0 + (x1 - x0) * t0, 0, z0, x0 + (x1 - x0) * t1 - 0.03, h, z1, mix(mat, k)); else m.box(x0, 0, z0 + (z1 - z0) * t0, x1, h, z0 + (z1 - z0) * t1 - 0.03, mix(mat, k)); } return; }
  if (courses) { const rows = 5; for (let i = 0; i < rows; i++) m.box(x0, h * i / rows, z0, x1, h * (i + 1) / rows - 0.04, z1, mix(mat, 0.82 + 0.34 * rnd(m.seed, i * 13 + Math.round(x0 * 7 + z1 * 3)))); return; }
  m.box(x0, 0, z0, x1, h, z1, mix(mat, 0.92 + 0.14 * rnd(m.seed, Math.round(x0 * 9 + z0 * 4))));
}

function building(m: Mesh, s: Shelter, features: string[]) {
  const has = (f: string) => features.includes(f), { w, d } = dim(s), hw = w / 2, hd = d / 2, H = 3.2, stone = s.materials.includes('stone'), wood = s.materials.includes('wood'), thatch = s.materials.includes('thatch');
  const wallMat = stone ? STONE : wood ? TIMBER : EARTH;
  if (!has('wall')) {
    if (has('roof')) { // a roof on posts
      for (const [px, pz] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]] as const) m.box(px - 0.2, 0, pz - 0.2, px + 0.2, H, pz + 0.2, TIMBER);
      m.gable(-hw - 0.7, -hd - 0.5, hw + 0.7, hd + 0.5, H, H + hd * 0.7, thatch ? THATCH : BOUND);
    } else { // leaning poles
      for (let i = 0; i < 5; i++) { const x = -hw + (w * i) / 4; m.box(x - 0.15, 0, -hd, x + 0.15, 0.2, -hd + 0.3, TIMBER); const top = hd * 0.2; m.centre(x, 1.5, 0); m.quad([x - 0.15, 0, hd], [x + 0.15, 0, hd], [x + 0.15, 2.8, top], [x - 0.15, 2.8, top], mix(TIMBER, 0.8 + 0.4 * rnd(s.id, i))); }
    }
    if (has('windbreak')) for (let i = 0; i < 9; i++) { const x = -hw - 1 + (w + 2) * i / 8, hh = 1.9 + 0.5 * rnd(s.id, 40 + i); m.box(x - 0.12, 0, hd + 1.2, x + 0.12, hh, hd + 1.4, mix(LEAF, 0.7 + 0.5 * rnd(s.id, 60 + i))); }
  } else {
    const courses = stone, vertical = wood, t = 0.5, door = 1.7;
    wallSlab(m, -hw, -hd, hw, -hd + t, H, wallMat, courses, vertical); wallSlab(m, -hw, -hd + t, -hw + t, hd - t, H, wallMat, courses, vertical); wallSlab(m, hw - t, -hd + t, hw, hd - t, H, wallMat, courses, vertical);
    wallSlab(m, -hw, hd - t, -door / 2, hd, H, wallMat, courses, vertical); wallSlab(m, door / 2, hd - t, hw, hd, H, wallMat, courses, vertical); m.box(-door / 2, 2.4, hd - t, door / 2, H, hd, mix(wallMat, 0.8));
    m.box(-door / 2 + 0.05, 0, -hd + t + 0.05, door / 2 - 0.05, 2.4, -hd + t + 0.1, DARK); // the dark inside seen through the door
    m.box(-hw + 0.5, 0, -hd + 0.5, hw - 0.5, 0.15, hd - 0.5, mix(EARTH, 0.6)); // floor
    if (has('roof')) m.gable(-hw - 0.6, -hd - 0.7, hw + 0.35, hd + 0.4, H, H + hd * 0.7, thatch ? THATCH : BOUND);
  }
  // A record kept here (native-keeps.ts): a marked post (pigment), a notched stone (notch), or a knotted cord on a peg (knot), standing by the door.
  for (const f of features) if (f.startsWith('keep:')) { const k = f.slice(5), px = -hw - 1.2, pz = hd * 0.4;
    if (k === 'pigment') { m.box(px - 0.12, 0, pz - 0.12, px + 0.12, 1.6, pz + 0.12, TIMBER); m.box(px - 0.14, 0.7, pz - 0.14, px + 0.14, 1.3, pz + 0.14, [176, 64, 48]); }
    else if (k === 'notch') { m.box(px - 0.35, 0, pz - 0.25, px + 0.35, 1.1, pz + 0.25, STONE); for (let i = 0; i < 5; i++) m.box(px - 0.3 + i * 0.14, 0.5, pz + 0.25, px - 0.24 + i * 0.14, 0.95, pz + 0.28, DARK); }
    else { m.box(px - 0.06, 0, pz - 0.06, px + 0.06, 1.4, pz + 0.06, TIMBER); for (let i = 0; i < 4; i++) m.box(px + 0.06, 1.3 - i * 0.3, pz - 0.04, px + 0.14, 1.36 - i * 0.3, pz + 0.04, BOUND); } }
  // A place for work (native-works.ts): a bench under a lean-to with what is made piled on it, coloured by the want; or a hall, a long low house on posts.
  for (const f of features) if (f.startsWith('work:')) { const k = f.slice(5), px = hw + 1.4, pz = -hd * 0.3;
    if (k === 'hall') { m.box(px - 0.2, 0, pz - 1.6, px + 1.6, 0.25, pz + 1.6, STONE); for (const dz of [-1.5, 0, 1.5]) for (const dx of [0, 1.4]) m.box(px + dx - 0.07, 0.25, pz + dz - 0.07, px + dx + 0.07, 1.5, pz + dz + 0.07, TIMBER); m.box(px - 0.3, 1.5, pz - 1.8, px + 1.8, 1.7, pz + 1.8, BOUND); }
    else { const tint: Record<string, [number, number, number]> = { draw: [96, 128, 160], gather: [128, 160, 80], hunt: [160, 96, 64], prepare: [176, 144, 80], mend: [150, 120, 100], ward: [120, 80, 80] }; m.box(px - 0.5, 0, pz - 0.9, px + 0.5, 0.7, pz + 0.9, TIMBER); m.box(px - 0.4, 0.7, pz - 0.8, px + 0.4, 0.9, pz + 0.8, DARK); for (let i = 0; i < 4; i++) m.box(px - 0.3, 0.9, pz - 0.7 + i * 0.4, px + 0.1, 1.1 + (i % 2) * 0.15, pz - 0.5 + i * 0.4, tint[k] ?? [140, 140, 140]); m.box(px - 0.55, 1.7, pz - 1.0, px + 0.55, 1.78, pz + 1.0, BOUND); m.box(px - 0.5, 0.7, pz - 0.95, px - 0.42, 1.7, pz - 0.87, TIMBER); m.box(px + 0.42, 0.7, pz + 0.87, px + 0.5, 1.7, pz + 0.95, TIMBER); } }
  if (has('bedding')) m.blob(-hw * 0.4, 0.15, 0, 1.6, 0.25, 1.0, [214, 196, 128], 0.1, 7, 2, 3);
  if (has('hearth')) { const fx = hw + 1.8, fz = hd * 0.2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; m.blob(fx + Math.cos(a) * 0.8, 0.25, fz + Math.sin(a) * 0.8, 0.28, 0.25, 0.28, mix(STONE, 0.8 + 0.4 * rnd(s.id, 90 + i)), 0.2, 5, 2, 10 + i); } m.cyl(fx, 0.1, fz, 0.5, 0.05, 1.1, [255, 150, 40], 6); }
}

function rock(m: Mesh, s: Shelter) {
  const k = s.kind;
  if (k === 'overhang') {
    m.blob(0, 1.6, -2, 5.2, 3.2, 3.2, STONE, 0.14, 8, 4, 1); m.box(-4.3, 2.4, -3.2, 4.3, 3.9, 1.2, mix(STONE, 1.08)); m.blob(-4.4, 0.9, -0.4, 1.6, 1.6, 1.8, mix(STONE, 0.9), 0.2, 6, 3, 2); m.blob(4.5, 0.8, -0.2, 1.5, 1.4, 1.6, mix(STONE, 0.95), 0.2, 6, 3, 3);
    m.box(-3.2, 0, -3, 3.2, 2.4, -1.4, DARK);
  } else if (k === 'cave') {
    m.blob(0, 2.2, 0, 6.4, 4.6, 5.4, STONE, 0.16, 9, 5, 1); m.blob(-4.5, 1, 3, 2, 1.5, 1.8, mix(STONE, 0.9), 0.2, 6, 3, 2);
    m.blob(0, 1.7, 4.3, 1.9, 2.1, 0.9, DARK, 0.04, 8, 4, 3);
  }
}

function plant(m: Mesh, s: Shelter) {
  if (s.kind === 'hollow') { m.cyl(0, 0, 0, 1.5, 1.0, 6.2, [96, 70, 44], 8); for (const [x, y, z, r] of [[0, 8.2, 0, 3.8], [-2.2, 7, 1, 2.8], [2.3, 7.2, -1, 3]] as const) m.blob(x, y, z, r, r * 0.8, r, LEAF, 0.2, 8, 4, Math.round(x * 3 + 7)); m.blob(0, 1.5, 1.05, 0.6, 1.1, 0.35, DARK, 0.03, 6, 3, 9); }
  else if (s.kind === 'thicket') for (let i = 0; i < 5; i++) { const a = i * 1.3, rr = 1.2 + 1.4 * (i % 2); m.blob(Math.cos(a) * rr, 1.3, Math.sin(a) * rr, 2.4, 1.8, 2.4, mix(LEAF, 0.7 + 0.5 * rnd(s.id, i)), 0.22, 7, 4, i + 1); }
  else if (s.kind === 'burrow') { m.blob(0, 0.5, 0, 4.4, 1.9, 3.6, EARTH, 0.16, 8, 3, 1); m.blob(0, 0.6, 3.0, 1.1, 0.9, 0.5, DARK, 0.03, 6, 3, 2); m.blob(2.2, 0.3, 2.6, 1.2, 0.5, 1.0, mix(EARTH, 1.1), 0.2, 6, 2, 3); }
}

const spiral = (i: number, step: number): [number, number] => { const a = i * 2.39996, r = step * Math.sqrt(i); return [Math.cos(a) * r, Math.sin(a) * r]; };

/** All the places and people of a territory as one mesh. `ground(gx, gz)` is the height of the land there; `sea` the water's height. */
export function buildModels(t: Territory, stands: PlaceIn[], folk: FolkIn[], ground: (gx: number, gz: number) => number, sea: number, groundCol: (gx: number, gz: number) => RGB, props: readonly Prop[] = []): Models {
  const m = new Mesh(), n = t.n, S = t.S, inside = (gx: number, gz: number) => gx > 6 && gz > 6 && gx < n - 6 && gz < n - 6;
  const tileOf = (a: { tx: number; ty: number }): [number, number] => [(a.tx + 0.5 - t.x0) * S, (a.ty + 0.5 - t.y0) * S];
  // Places stand at their tile; several made at one tile (a settlement) spread outward in the order they were made, the oldest at the middle.
  const byTile = new Map<string, PlaceIn[]>(); for (const p of stands) { const k = `${p.shelter.tx}:${p.shelter.ty}`; (byTile.get(k) ?? byTile.set(k, []).get(k)!).push(p); }
  const at = new Map<string, { gx: number; gz: number; yaw: number; d: number }>(), places: Models['places'] = [], seenBuilt: V3[] = [];
  for (const list of byTile.values()) {
    list.sort((a, b) => a.shelter.since - b.shelter.since || (a.shelter.id < b.shelter.id ? -1 : 1));
    list.forEach((p, i) => {
      const sl = p.shelter, [cx, cz] = tileOf(sl); let gx = cx, gz = cz;
      if (list.length > 1 || sl.kind === 'built' || isCivic(sl)) { for (let tryI = i; tryI < i + 12; tryI++) { const [ox, oz] = spiral(tryI, 6.5 * (sl.kind === 'built' || isCivic(sl) ? 1 : 0.5)); gx = cx + ox; gz = cz + oz; if (ground(gx, gz) > sea + 0.3 && inside(gx, gz) && seenBuilt.every(q => Math.hypot(q[0] - gx, q[2] - gz) > 7.5)) break; } }
      if (!inside(gx, gz)) return; seenBuilt.push([gx, 0, gz]);
      const e = 2, dxh = ground(gx + e, gz) - ground(gx - e, gz), dzh = ground(gx, gz + e) - ground(gx, gz - e), yaw = Math.hypot(dxh, dzh) > 0.4 ? Math.atan2(dxh, dzh) : rnd(sl.id, 1) * Math.PI * 2; // the door faces downhill
      at.set(sl.id, { gx, gz, yaw: sl.kind === 'built' || isCivic(sl) ? Math.round(yaw / (Math.PI / 12)) * (Math.PI / 12) : yaw, d: sl.kind === 'built' || isCivic(sl) ? dim(sl).d : 4 });
    });
  }
  const shadow = (x: number, y: number, z: number, r: number) => { const c = groundCol(x, z); m.at(x, y, z, 0, 'shadow'); m.centre(0, -1, 0); const k = 0.78, col: RGB = [c[0] * k, c[1] * k, c[2] * k]; for (let i = 0; i < 16; i++) { const a = 2 * Math.PI * i / 16, b = 2 * Math.PI * (i + 1) / 16; m.tri([0, 0.12, 0], [Math.cos(a) * r, 0.12, Math.sin(a) * r], [Math.cos(b) * r, 0.12, Math.sin(b) * r], col); } };
  for (const p of stands) {
    const a = at.get(p.shelter.id); if (!a) continue; const y = ground(a.gx, a.gz), sl = p.shelter; m.motion = [a.gx, y, a.gz, 5];
    if (sl.kind === 'built' || isCivic(sl)) { m.at(a.gx, y - 1.6, a.gz, a.yaw, sl.id); m.box(-dim(sl).w / 2 - 0.3, 0, -dim(sl).d / 2 - 0.3, dim(sl).w / 2 + 0.3, 1.7, dim(sl).d / 2 + 0.3, mix(EARTH, 0.7)); m.at(a.gx, y, a.gz, a.yaw, sl.id); shadow(a.gx, y, a.gz, dim(sl).w * 0.75); m.at(a.gx, y, a.gz, a.yaw, sl.id); building(m, sl, p.features); }
    else if (sl.kind === 'overhang' || sl.kind === 'cave') { m.at(a.gx, y - 1.2, a.gz, a.yaw, sl.id); rock(m, sl); }
    else { m.at(a.gx, y - 0.4, a.gz, a.yaw, sl.id); plant(m, sl); }
    // Older histories put real walls, roofs and work areas at natural shelters.
    // Keep the rock/tree and show the recorded construction at its entrance.
    if (sl.kind !== 'built' && !isCivic(sl) && p.features.length) {
      const offset = 5, gx = a.gx + Math.sin(a.yaw) * offset, gz = a.gz + Math.cos(a.yaw) * offset;
      m.at(gx, ground(gx, gz), gz, a.yaw, sl.id); building(m, sl, p.features);
    }
    places.push({ id: sl.id, gx: a.gx, gy: y + 2, gz: a.gz });
  }
  m.motion = [0, 0, 0, 0];
  // The ground between: plants, stone, animals and the works people have set up (territory-scenery.ts).
  for (const q of props) {
    const y = ground(q.gx, q.gz), c = q.col as RGB, sc = q.s; m.motion = [q.gx, y, q.gz, (q.kind === 'beast' ? 2 : q.kind === 'tree' || q.kind === 'bush' || q.kind === 'tuft' || q.kind === 'reed' || (q.organism && q.kind !== 'rock') ? 1 : q.kind === 'rock' ? 0 : 5) + rnd(q.seed, 77) * 0.98]; m.at(q.gx, y - 0.1, q.gz, q.heading !== undefined ? -q.heading : rnd(q.seed, 1) * 6.28, q.seed);
    if(q.organism) { meshOrganism(m,q.organism,sc,q.lean,q.fruit??true); }
    else if (q.kind === 'tree') {
      // A trunk with a lean, and a canopy of several lumps heaped in tiers: how wide and how many follow how branched the kind is, each lump lighter toward the top, so the light reads in steps.
      const br = q.shape ?? 0.5, grown = !!q.lean, cl = (v: number) => Math.max(-1.4, Math.min(1.4, v)),
        lx = (grown ? cl(q.lean![0] * 1.2) : (rnd(q.seed, 20) - 0.5) * 0.9) * sc, lz = (grown ? cl(q.lean![1] * 1.2) : (rnd(q.seed, 21) - 0.5) * 0.9) * sc, // a grown tree leans the way the wind that grew it blew
        cx0 = (q.crown?.[0] ?? 0) * 1.1 * sc, cz0 = (q.crown?.[1] ?? 0) * 1.1 * sc, // and its crown reaches away from what shaded it
        n = grown ? 3 + (q.forks ?? 0) + Math.round(2 * br) : 4 + Math.round(3 * br), tw = grown ? 0.3 + 0.25 * Math.min(1, (q.age ?? 0) / 80) : 0.55;
      m.limb([0, 0, 0], [lx, 4.6 * sc, lz], tw * sc, 0.3 * sc * (tw / 0.55), [96, 70, 44], 5); m.limb([lx, 4.6 * sc, lz], [lx * 1.6, 6.0 * sc, lz * 1.6], 0.3 * sc, 0.18 * sc, [88, 64, 40], 5);
      for (let k = 0; k < n; k++) { const a = 6.283 * k / n + rnd(q.seed, 30 + k) * 0.7, tier = k % 3, r = (0.6 + (1.1 + 1.5 * br) * rnd(q.seed, 40 + k)) * sc * (tier === 2 ? 0.5 : 1), h = (4.1 + 1.0 * tier + 0.5 * rnd(q.seed, 50 + k)) * sc, z = (1.35 + 0.75 * rnd(q.seed, 60 + k)) * sc;
        m.blob(lx + cx0 + Math.cos(a) * r, h, lz + cz0 + Math.sin(a) * r, z, z * 0.72, z, mix(c, 0.82 + 0.13 * tier), 0.3, 6, 3, 1 + k); }
      m.blob(lx * 1.5 + cx0, 6.5 * sc, lz * 1.5 + cz0, 1.5 * sc, 1.05 * sc, 1.5 * sc, mix(c, 1.08), 0.28, 6, 3, 20);
      if (q.fruit) m.blob(-0.8 * sc, 4.6 * sc, 1.5 * sc, 0.35, 0.35, 0.35, [196, 70, 52], 0.1, 5, 2, 3); }
    else if (q.kind === 'bush') { const n = 3 + Math.round(2 * (q.shape ?? 0.5)); for (let k = 0; k < n; k++) { const a = 6.283 * k / n + rnd(q.seed, 70 + k) * 0.8, r = (0.5 + 0.8 * rnd(q.seed, 80 + k)) * sc, z = (0.8 + 0.5 * rnd(q.seed, 90 + k)) * sc; m.blob(Math.cos(a) * r, 0.7 * sc + 0.3 * k * 0.3 * sc, Math.sin(a) * r, z, z * 0.7, z, mix(c, 0.86 + 0.07 * (k % 3)), 0.3, 6, 3, 1 + k); } if (q.fruit) m.blob(0.2, 1.3 * sc, 1.2 * sc, 0.3, 0.3, 0.3, [214, 160, 60], 0.1, 5, 2, 3); }
    else if (q.kind === 'tuft') for (let i = 0; i < 4; i++) { const a = i * 1.57 + rnd(q.seed, i); m.cyl(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, 0.18, 0.02, (1.3 + 0.6 * rnd(q.seed, i + 5)) * sc, mix(c, 0.9 + 0.3 * rnd(q.seed, i + 9)), 4); }
    else if (q.kind === 'reed') for (let i = 0; i < 3; i++) m.cyl(i * 0.35 - 0.3, 0, (i % 2) * 0.3, 0.1, 0.03, (2.6 + i * 0.5) * sc, c, 4);
    else if (q.kind === 'rock') { if(q.rock)meshRock(m,q.rock,sc);else m.blob(0, 0.5 * sc, 0, 1.4 * sc, 0.9 * sc, 1.2 * sc, c, 0.24, 6, 3, 1); }
    else if (q.kind === 'fire') { for (let i = 0; i < 7; i++) { const a = i * 0.9; m.blob(Math.cos(a) * 1.5, 0.3, Math.sin(a) * 1.5, 0.45, 0.35, 0.45, STONE, 0.2, 5, 2, i); } m.cyl(0, 0, 0, 0.9, 0.2, 1.4, [230, 120, 40], 6); m.cyl(0, 0, 0, 0.5, 0.1, 2, [250, 190, 70], 5); m.box(-0.9, 0, -0.2, 0.9, 0.25, 0.2, [50, 36, 26]); }
    else if (q.kind === 'rack') { for (const x of [-2, 2]) m.cyl(x, 0, 0, 0.18, 0.14, 3.2, TIMBER, 5); m.box(-2.1, 3, -0.12, 2.1, 3.2, 0.12, TIMBER); for (let i = 0; i < 6; i++) m.box(-1.8 + i * 0.7, 1.9, -0.05, -1.65 + i * 0.7, 3, 0.05, [186, 136, 74]); }
    else if (q.kind === 'mortar') { m.blob(0, 0.6, 0, 1.2, 0.8, 1.2, mix(STONE, 0.9), 0.14, 7, 3, 1); m.blob(0, 1.2, 0, 0.7, 0.3, 0.7, DARK, 0.05, 6, 2, 2); m.cyl(1.4, 0, 0.4, 0.2, 0.2, 1.6, mix(STONE, 1.1), 5); }
    else if (q.kind === 'trough') { m.box(-1.6, 0, -0.7, 1.6, 0.7, 0.7, TIMBER); m.box(-1.4, 0.45, -0.5, 1.4, 0.75, 0.5, [60, 88, 110]); }
    else if (q.kind === 'mound') { m.blob(0, 0.4, 0, 2.0, 0.9, 1.7, EARTH, 0.18, 7, 3, 1); m.cyl(1.2, 0.8, 0.2, 0.1, 0.1, 1.2, TIMBER, 4); }
    else if (q.kind === 'post') { m.cyl(0, 0, 0, 0.3, 0.26, 4.2, TIMBER, 5); for (let i = 0; i < 6; i++) m.box(-0.34, 1 + i * 0.5, 0.2, 0.34, 1.12 + i * 0.5, 0.34, DARK); }
    else if (q.kind === 'plot') { for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 1.5 * sc, z = (r - 0.5) * 2.0 * sc; m.blob(x, 0.22 * sc, z, 0.8 * sc, 0.32 * sc, 0.62 * sc, mix(EARTH, 0.85), 0.1, 6, 3, r * 4 + i); if(q.crop){m.at(q.gx+x,y+.25*sc,q.gz+z,0,q.seed);meshOrganism(m,q.crop,sc*.3,undefined,false);m.at(q.gx,y-.1,q.gz,0,q.seed);} } }
    else if (q.kind === 'jar') { for (let i = 0; i < 3; i++) { const x = (i - 1) * 1.3 * sc, z = (i % 2) * 0.8 * sc; m.blob(x, 0.8 * sc, z, 0.7 * sc, 0.85 * sc, 0.7 * sc, [176, 116, 78], 0.06, 7, 3, i + 1); m.cyl(x, 1.55 * sc, z, 0.38 * sc, 0.34 * sc, 0.14 * sc, DARK, 6); } }
    else if (q.kind === 'well') { for (let i = 0; i < 9; i++) { const a = i * 0.698; m.blob(Math.cos(a) * 1.3 * sc, 0.4 * sc, Math.sin(a) * 1.3 * sc, 0.55 * sc, 0.45 * sc, 0.55 * sc, mix(STONE, 0.9 + 0.2 * rnd(q.seed, 100 + i)), 0.16, 5, 2, i); } m.cyl(0, 0.2 * sc, 0, 1.0 * sc, 1.0 * sc, 0.1, [28, 44, 58], 8); }
    else if (q.kind === 'pen') { const R = 3.6 * sc, N = 12; for (let i = 0; i < N; i++) { const a = i * 6.283 / N, b = (i + 1) * 6.283 / N; m.cyl(Math.cos(a) * R, 0, Math.sin(a) * R, 0.16, 0.12, 1.7 * sc, TIMBER, 5); if (i !== 3) m.limb([Math.cos(a) * R, 1.15 * sc, Math.sin(a) * R], [Math.cos(b) * R, 1.15 * sc, Math.sin(b) * R], 0.07, 0.07, TIMBER, 4); } }
    // A beast without retained biology stays unresolved, never a stock dog.
  }
  m.motion = [0, 0, 0, 0];
  // People stand at their own door, or about the settlement's tile if they have no place of their own.
  const peopleOut: Models['people'] = [], used = new Map<string, number>();
  for (const q of folk) {
    const home = q.home ? at.get(q.home.id) : undefined, key = home ? q.home!.id : `${q.tx}:${q.ty}`, c = used.get(key) ?? 0; used.set(key, c + 1);
    let gx: number, gz: number, yaw: number, bend = 0;
    if (home) { const d = home.d / 2 + 2.4 + (c % 3) * 1.4, spread = (c - 1) * 1.6; gx = home.gx + Math.sin(home.yaw) * d + Math.cos(home.yaw) * spread; gz = home.gz + Math.cos(home.yaw) * d - Math.sin(home.yaw) * spread; yaw = home.yaw + Math.PI + (rnd(q.id, 3) - 0.5) * 0.8; }
    else { const [cx, cz] = tileOf(q), [ox, oz] = spiral(c + 1, 2.6); gx = cx + ox; gz = cz + oz; yaw = rnd(q.id, 3) * Math.PI * 2; }
    // Someone whose own record shows a way of working stands at the nearest work of that kind, facing it, bent to it, a little apart from whoever else works there.
    if (q.work) { let best: Prop | undefined, bd = 1e9; for (const o of props) if (o.kind === q.work) { const d = Math.hypot(o.gx - gx, o.gz - gz); if (d < bd) { bd = d; best = o; } }
      if (best && bd < 60) { const k = used.get('w:' + best.seed) ?? 0; used.set('w:' + best.seed, k + 1); const a = rnd(q.id, 4) * 6.283 + k * 2.1, r = 2.1 + 0.5 * k; gx = best.gx + Math.cos(a) * r; gz = best.gz + Math.sin(a) * r; yaw = Math.atan2(best.gx - gx, best.gz - gz); bend = q.work === 'post' ? 0.12 : 0.55; } }
    if (!inside(gx, gz)) continue; let y = ground(gx, gz); if (y < sea + 0.2) { const [cx, cz] = home ? [home.gx, home.gz] : tileOf(q); gx = cx + (gx - cx) * 0.4; gz = cz + (gz - cz) * 0.4; y = ground(gx, gz); }
    m.motion = [gx, y, gz, (bend ? 4 : 3) + rnd(q.id, 78) * 0.98];
    m.at(gx, y, gz, yaw, q.id); shadow(gx, y, gz, 0.9);
    if (!q.planar) { m.at(gx, y, gz, yaw, q.id); m.pitch = bend; m.pivot = 1.5; if (q.plan) creature(m, q.id, q.app, q.plan, q.show ?? { display: 0, investment: 0, female: false }, q.size ?? q.plan.size); else person(m, q.id, q.app); m.pitch = 0; }
    peopleOut.push({ id: q.id, gx, gy: y, gz, yaw });
  }
  m.motion = [0, 0, 0, 0];
  return { pos: Float32Array.from(m.pos), col: Uint8Array.from(m.col), mv: Float32Array.from(m.mv), count: m.pos.length / 6, people: peopleOut, places };
}
