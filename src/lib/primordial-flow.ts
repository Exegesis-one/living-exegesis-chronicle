// The opening division sequence, as fractal cleavage. One body forms a smaller body held unevenly
// inside it; the held body then cleaves (a visible furrow pinching it in two), and every daughter
// regrows and cleaves again on its own cycle, with its axis turned against its parent's, so the
// pattern propagates until it fills the field. Spin, momentum, viscosity and density differ per
// cell and are inherited with variation; crowding deforms neighbours; deeper generations carry more
// internal compartments, so the form both enlarges and gains detail. The camera follows furrows.
// Engine posit: seeded, deterministic toy cytokinesis, not a physical model.
import { hash, rng } from './library';

export interface Blob { id: number; parent: number; depth: number; x: number; y: number; vx: number; vy: number; r: number;
  spin: number; phase: number; viscosity: number; density: number; energy: number; born: number; flash: number;
  /** Division axis (radians), furrow progress 0..1 (0 = not dividing), uneven share of the first daughter. */
  axis: number; furrow: number; share: number; target: number; organelles: number }
export interface Flow { seed: number; time: number; blobs: Blob[]; next: number; stage: 0 | 1 | 2; random: () => number; focus: { x: number; y: number; width: number }; divisions: number }

export const PROLOGUE_SECONDS = 36;
export const MAX_CELLS = 384;

export function startFlow(seed: number): Flow {
  const random = rng(hash(`${seed}:primordial-flow`));
  const root: Blob = { id: 0, parent: -1, depth: 0, x: 0, y: 0, vx: 0, vy: 0, r: 60, spin: 0, phase: 0, viscosity: 1, density: 1, energy: 0, born: 0, flash: 0,
    axis: 0, furrow: 0, share: 0.5, target: 60, organelles: 0 };
  return { seed, time: 0, blobs: [root], next: 1, stage: 0, random, focus: { x: 0, y: 0, width: 220 }, divisions: 0 };
}

const make = (f: Flow, parent: number, depth: number, x: number, y: number, r: number, props: Partial<Blob> = {}): Blob => ({
  id: f.next++, parent, depth, x, y, vx: 0, vy: 0, r, spin: (f.random() - 0.5) * 2, phase: f.random() * Math.PI * 2,
  viscosity: 0.5 + f.random() * 1.5, density: 0.9 + f.random() * 0.2, energy: 0, born: f.time, flash: 1,
  axis: f.random() * Math.PI, furrow: 0, share: 0.5, target: r, organelles: 0, ...props });

const vary = (f: Flow, v: number, spread: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v + (f.random() - 0.5) * spread));

/** Complete one cytokinesis: two daughters, area conserved, axis turned, properties inherited with variation. */
function cleave(f: Flow, c: Blob) {
  const s = c.share, r1 = c.r * Math.sqrt(s), r2 = c.r * Math.sqrt(1 - s), ux = Math.cos(c.axis), uy = Math.sin(c.axis);
  const d1 = r2 * 0.9, d2 = r1 * 0.9;
  const daughter = (sign: number, r: number, d: number): Blob => make(f, c.parent, c.depth + 1, c.x + ux * d * sign, c.y + uy * d * sign, r, {
    vx: c.vx + ux * sign * 10, vy: c.vy + uy * sign * 10,
    spin: vary(f, c.spin * -0.8, 0.8, -2.5, 2.5), viscosity: vary(f, c.viscosity, 0.5, 0.3, 2.2), density: vary(f, c.density, 0.08, 0.8, 1.2),
    // Orthogonal-ish cleavage (as in early embryos): the next axis turns against the last.
    axis: c.axis + Math.PI / 2 + (f.random() - 0.5) * 0.7,
    // Daughters regrow toward a size slightly below their parent's: the pattern gets finer as it spreads.
    target: c.target * (0.86 + f.random() * 0.08),
    organelles: Math.min(7, c.organelles + (f.random() < 0.6 ? 1 : 0)), phase: c.phase });
  const a = daughter(-1, r1, d1), b = daughter(1, r2, d2);
  f.blobs.splice(f.blobs.indexOf(c), 1, a, b);
  f.divisions++;
}

/** Advance the flow by dt seconds (mutates and returns the same flow for animation speed). */
export function stepFlow(f: Flow, dt: number): Flow {
  const R = f.random, root = f.blobs[0];
  if (!root) return f;
  f.time += dt;
  // Stage 1: an uneven bud forms inside the first body and is held there.
  if (f.stage === 0 && f.time > 2) {
    f.blobs.push(make(f, 0, 1, root.r * 0.22, -root.r * 0.14, root.r * 0.5, { target: root.r * 0.56, share: 0.42, axis: 0.3, spin: 0.6 }));
    f.stage = 1;
  }
  // Stage 2: once grown, the held body begins its first cleavage; from here every cell cycles itself.
  if (f.stage === 1 && f.time > 4.5) f.stage = 2;
  const cells = f.blobs.slice(1); let committed = f.blobs.length + cells.filter(c => c.furrow > 0).length; const heat = Math.sin(f.time * 0.35);
  for (const c of cells) {
    c.flash = Math.max(0, c.flash - dt * 0.8);
    if (c.r < c.target) c.r = Math.min(c.target, c.r + dt * c.target * 0.35);
    // A grown cell begins a furrow; low viscosity cells cycle faster.
    if (f.stage === 2 && c.furrow === 0 && c.r >= c.target * 0.98 && committed < MAX_CELLS + 1) {
      c.energy += dt * (0.55 + 0.5 / c.viscosity) * (0.7 + R() * 0.6);
      if (c.energy > 1.2) { c.furrow = 0.001; c.energy = 0; c.share = 0.38 + R() * 0.24; committed++; }
    }
    if (c.furrow > 0) {
      c.furrow += dt * (0.45 + 0.25 / c.viscosity);
      if (c.furrow >= 1) { cleave(f, c); continue; }
    }
    // Lava-lamp convection, spin around the envelope centre and viscous drag.
    const dens = c.density + 0.1 * Math.sin(f.time * (0.5 + c.viscosity * 0.2) + c.phase) * heat;
    c.vy += (dens - 1) * 40 * dt;
    const dx = c.x - root.x, dy = c.y - root.y, dist = Math.hypot(dx, dy) || 1;
    c.vx += (-dy / dist) * c.spin * 4 * dt - dx * 0.02 * dt; c.vy += (dx / dist) * c.spin * 4 * dt - dy * 0.02 * dt;
    const drag = Math.exp(-c.viscosity * 1.4 * dt); c.vx *= drag; c.vy *= drag;
    c.x += c.vx * dt; c.y += c.vy * dt; c.phase += c.spin * dt;
  }
  // Crowding: neighbours press each other apart (a spatial grid keeps this cheap at hundreds of cells).
  const live = f.blobs.slice(1), cell = 24, grid = new Map<string, Blob[]>();
  for (const c of live) { const k = `${Math.floor(c.x / cell)},${Math.floor(c.y / cell)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(c); }
  for (const a of live) {
    const gx = Math.floor(a.x / cell), gy = Math.floor(a.y / cell), reach = Math.ceil((a.r * 2) / cell);
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) for (const b of grid.get(`${gx + i},${gy + j}`) ?? []) {
      if (b.id <= a.id) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, ra = a.r * (1 + a.furrow * 0.4), rb = b.r * (1 + b.furrow * 0.4), overlap = ra + rb - d;
      if (overlap > 0) { const push = Math.min(overlap, 6) * 0.35 / d; a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push; }
    }
  }
  // The envelope swells to hold everything it contains, so the whole form enlarges.
  let need = 60;
  for (const c of live) need = Math.max(need, Math.hypot(c.x - root.x, c.y - root.y) + c.r * (1 + c.furrow * 0.4) + 6);
  root.r += (need * 1.04 - root.r) * Math.min(1, dt * 1.2);
  root.phase += dt * 0.1;
  // Camera: hold the most dynamic region -- furrows mid-pinch, motion, fresh births, finer depth.
  let best: Blob | undefined, score = -1;
  for (const c of live) {
    const s = c.furrow * (1 - c.furrow) * 6 + c.flash * 2 + Math.hypot(c.vx, c.vy) * 0.05 + c.depth * 0.15;
    if (s > score) { score = s; best = c; }
  }
  const cycle = Math.floor(f.time / 6) % 4, wide = f.time < 5 || cycle === 3 || !best;
  const target = wide || !best ? { x: root.x, y: root.y, width: root.r * 2.6 }
    : { x: best.x, y: best.y, width: Math.max(60, best.r * (cycle === 1 ? 7 : 14), Math.min(root.r * 2.6, root.r * (cycle === 0 ? 1.4 : 0.9))) };
  const k = Math.min(1, dt * 0.9);
  f.focus = { x: f.focus.x + (target.x - f.focus.x) * k, y: f.focus.y + (target.y - f.focus.y) * k, width: f.focus.width + (target.width - f.focus.width) * k };
  return f;
}

const fmt = (v: number) => v.toFixed(1);
function smooth(pts: [number, number][]) {
  const n = pts.length, mid = (i: number) => { const p = pts[i % n]!, q = pts[(i + 1) % n]!; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const; };
  const m0 = mid(0); let d = `M ${fmt(m0[0])} ${fmt(m0[1])}`;
  for (let i = 1; i <= n; i++) { const c = pts[i % n]!, m = mid(i); d += ` Q ${fmt(c[0])} ${fmt(c[1])} ${fmt(m[0])} ${fmt(m[1])}`; }
  return `${d} Z`;
}

/** Outline: a wobbling membrane that, while furrowing, elongates along its axis and pinches at an uneven waist. */
export function blobPath(b: Blob, t: number) {
  const amp = 0.06 / (0.5 + b.viscosity), n = 28, pts: [number, number][] = [], f = b.furrow, waist = (b.share - 0.5) * 0.9;
  const ca = Math.cos(b.axis), sa = Math.sin(b.axis);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, w = 1 + amp * Math.sin(3 * a + b.phase + t * 0.7) + amp * 0.6 * Math.sin(5 * a - b.phase * 1.3 + t);
    let u = Math.cos(a) * w, v = Math.sin(a) * w;
    u *= 1 + 0.45 * f;
    v *= 1 - 0.88 * f * Math.exp(-((u - waist) ** 2) / 0.14);
    pts.push([b.x + (u * ca - v * sa) * b.r, b.y + (u * sa + v * ca) * b.r]);
  }
  return smooth(pts);
}

/** Interior detail: nucleus (doubling during the furrow) and inherited compartments. */
export function cellInterior(b: Blob) {
  const ca = Math.cos(b.axis), sa = Math.sin(b.axis), nuclei: { x: number; y: number; r: number }[] = [];
  const sep = b.furrow > 0.3 ? (b.furrow - 0.3) * b.r * 0.9 : 0;
  for (const s of sep ? [-1, 1] : [0]) nuclei.push({ x: b.x + ca * sep * s, y: b.y + sa * sep * s, r: b.r * (sep ? 0.2 : 0.28) });
  const bodies = Array.from({ length: b.organelles }, (_, i) => {
    const a = b.phase * 0.3 + i * 2.4, d = b.r * (0.45 + ((i * 37) % 10) / 40);
    return { x: b.x + Math.cos(a) * d, y: b.y + Math.sin(a) * d, r: b.r * (0.07 + ((i * 13) % 5) / 80) };
  });
  return { nuclei, bodies };
}
