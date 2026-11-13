// The opening, replayed from the REAL glob cascade (glob-cascade.ts) instead of a toy: the same
// divisions, masses, densities, viscosities, spins and heats the substrate computed from the IAS,
// laid out in the plane so that the camera can watch each round divide. Layout is a visual posit
// (a daughter sits beside its parent along a seeded axis, then overlaps are relaxed); every size,
// ratio and colour input is the cascade's own. The final pieces become the ground cells of the
// terrain, so ridges and valleys come from the substrate's densities and viscosities.
import { hash } from './library';
import type { Cascade, Glob } from './glob-cascade';
import type { Blob, Flow } from './primordial-flow';
import { rng } from './library';

export interface RBlob { id: string; parent?: string; round: number; x: number; y: number; z: number; r: number; density: number; viscosity: number; heat: number; spin: number; sibling: number }
export interface Replay { rounds: RBlob[][]; bioId: string; final: Flow; steps: Cascade['steps']; heat: { lo: number; hi: number }; /** Seconds each division round takes, longer where the cascade did more than divide (pushes, expansions, ambient heat). */ durations: number[] }
export const ROUND_SECONDS = 3.2;
/** Round k (1-based) takes longer while few pieces make each division easy to follow and while the substrate acts on them, and goes quickly once the crowd is large and only dividing. */
export const roundSeconds = (steps: Cascade['steps'], k: number) => Math.min(4.2, Math.max(1.2, 3.6 - 0.4 * k + 0.5 * Math.min(4, steps.filter(s => s.round === k && s.kind !== 'divide').length)));

export function replayOf(c: Cascade, seed: number): Replay {
  const last = c.rounds[c.rounds.length - 1] ?? [], areaOf = (g: Glob) => Math.sqrt(g.mass / Math.max(1e-6, g.density));
  const sorted = last.map(areaOf).sort((a, b) => a - b), K = 7 / Math.max(1e-6, sorted[Math.floor(sorted.length / 2)] ?? 1);
  const rounds: RBlob[][] = []; const pos = new Map<string, RBlob>();
  const meanDensity = last.reduce((q, g) => q + g.density, 0) / Math.max(1, last.length);
  c.rounds.forEach((round, ri) => {
    const kids = new Map<string, number>();
    const blobs: RBlob[] = round.map(g => {
      const parent = g.parent ? pos.get(g.parent) : undefined, s = g.parent ? (kids.get(g.parent) ?? 0) : 0; if (g.parent) kids.set(g.parent, s + 1);
      const r = Math.max(1.5, areaOf(g) * K), az = ((hash(`${seed}:axis:${g.parent ?? g.id}`) % 1000) / 1000) * Math.PI * 2, side = s === 0 ? 1 : -1;
      // A daughter buds off its parent in a seeded 3D direction; early rounds bud upward (bubbles grow on top of one another), later ones lie flatter as they settle.
      const el = (((hash(`${seed}:lift:${g.parent ?? g.id}`) % 1000) / 1000) * 1.1 - 0.15) * (1 - 0.7 * ri / Math.max(1, c.rounds.length - 1)), d = (parent?.r ?? r) * 0.85;
      const lift = (meanDensity - g.density) / Math.max(1e-6, meanDensity);
      return { id: g.id, ...(g.parent ? { parent: g.parent } : {}), round: ri, x: (parent?.x ?? 0) + Math.cos(el) * Math.cos(az) * d * side, y: (parent?.y ?? 0) + Math.cos(el) * Math.sin(az) * d * side, z: (parent?.z ?? r) + Math.sin(el) * d + Math.max(-0.5, Math.min(0.8, lift)) * r * 0.6, r, density: g.density, viscosity: g.viscosity, heat: g.heat / Math.max(1e-6, g.mass), spin: g.spin, sibling: s };
    });
    // Relax overlaps in 3D (deterministic order), with a faint pull to the centre so the cluster stays one body, and a pull toward the resting plane that
    // strengthens as the rounds go: floating, stacked bubbles settle into one layer, which is the ground the terrain is made from.
    const settle = Math.pow(ri / Math.max(1, c.rounds.length - 1), 1.4);
    for (let it = 0; it < 28; it++) {
      for (let i = 0; i < blobs.length; i++) for (let j = i + 1; j < blobs.length; j++) {
        const a = blobs[i]!, b = blobs[j]!, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, dist = Math.hypot(dx, dy, dz) || 0.01, min = (a.r + b.r) * 1.02;
        if (dist < min) { const push = (min - dist) / 2 / dist; a.x -= dx * push; a.y -= dy * push; a.z -= dz * push; b.x += dx * push; b.y += dy * push; b.z += dz * push; }
      }
      const cx = blobs.reduce((q, b) => q + b.x, 0) / blobs.length, cy = blobs.reduce((q, b) => q + b.y, 0) / blobs.length;
      for (const b of blobs) { b.x += (cx - b.x) * 0.02; b.y += (cy - b.y) * 0.02; b.z += (b.r - b.z) * (0.02 + 0.2 * settle); if (b.z < b.r) b.z = b.r; }
    }
    if (ri === c.rounds.length - 1) for (const b of blobs) b.z = b.r; // the last round rests on the ground
    for (const b of blobs) pos.set(b.id, b);
    rounds.push(blobs);
  });
  const fin = rounds[rounds.length - 1] ?? [], heats = rounds.flat().map(b => b.heat), lo = Math.min(...heats, 0), hi = Math.max(...heats, 1e-6);
  const mn = (f: (b: RBlob) => number) => Math.min(...fin.map(f)), mx = (f: (b: RBlob) => number) => Math.max(...fin.map(f));
  const [dlo, dhi, vlo, vhi] = [mn(b => b.density), mx(b => b.density), mn(b => b.viscosity), mx(b => b.viscosity)];
  const norm = (v: number, a: number, b: number, from: number, to: number) => from + (to - from) * (b > a ? (v - a) / (b - a) : 0.5);
  const cx = fin.reduce((q, b) => q + b.x, 0) / Math.max(1, fin.length), cy = fin.reduce((q, b) => q + b.y, 0) / Math.max(1, fin.length);
  const radius = Math.max(20, ...fin.map(b => Math.hypot(b.x - cx, b.y - cy) + b.r));
  const mk = (id: number, b: Partial<Blob>): Blob => ({ id, parent: -1, depth: 0, x: 0, y: 0, vx: 0, vy: 0, r: 1, spin: 0, phase: 0, viscosity: 1, density: 1, energy: 0, born: 0, flash: 0, axis: 0, furrow: 0, share: 0.5, target: 1, organelles: 0, ...b });
  const blobs: Blob[] = [mk(0, { x: cx, y: cy, r: radius })];
  fin.forEach((b, i) => blobs.push(mk(i + 1, { x: b.x, y: b.y, r: b.r, depth: b.round, density: norm(b.density, dlo, dhi, 0.82, 1.18), viscosity: norm(b.viscosity, vlo, vhi, 0.4, 2), spin: Math.max(-2.5, Math.min(2.5, b.spin)), phase: (hash(`${seed}:ph:${b.id}`) % 628) / 100, axis: (hash(`${seed}:ax:${b.id}`) % 314) / 100, organelles: 2 })));
  const final: Flow = { seed, time: 0, blobs, next: blobs.length, stage: 2, random: rng(hash(`${seed}:replay`)), focus: { x: cx, y: cy, width: radius * 2.6 }, divisions: fin.length };
  return { rounds, bioId: c.bioSeed.id, final, steps: c.steps, heat: { lo, hi }, durations: rounds.slice(1).map((_, i) => roundSeconds(c.steps, i + 1)) };
}

const ease = (t: number) => t * t * (3 - 2 * t);
export interface Frame { blobs: (Blob & { z: number; color: string; gid: string; bio: boolean })[]; cam: { x: number; y: number; width: number }; round: number; caption: string; done: boolean }
/** The state of the replay at time t (seconds): each round furrows, then the daughters part and grow into their places. */
export function frameAt(rp: Replay, t: number): Frame {
  const total = rp.durations.reduce((a, b) => a + b, 0), tail = 2.2;
  let k = 1, from = 0; while (k < rp.rounds.length - 1 && t >= from + (rp.durations[k - 1] ?? ROUND_SECONDS)) { from += rp.durations[k - 1] ?? ROUND_SECONDS; k++; }
  const f = Math.min(1, Math.max(0, (t - from) / (rp.durations[k - 1] ?? ROUND_SECONDS)));
  const finished = t >= total, parents = rp.rounds[k - 1] ?? [], kids = rp.rounds[k] ?? [];
  const heatColor = (h: number) => { const u = Math.max(0, Math.min(1, (h - rp.heat.lo) / Math.max(1e-6, rp.heat.hi - rp.heat.lo))); return `oklch(${(0.8 - u * 0.12).toFixed(3)} ${(0.04 + u * 0.12).toFixed(3)} ${Math.round(250 - u * 215)})`; };
  const make = (b: RBlob, over: Partial<Blob> & { z?: number }, bio = false) => ({ id: 0, parent: -1, depth: b.round, x: b.x, y: b.y, z: b.z, vx: 0, vy: 0, r: b.r, spin: b.spin, phase: (hash(`ph:${b.id}`) % 628) / 100, viscosity: Math.min(2, Math.max(0.4, b.viscosity)), density: b.density, energy: b.heat, born: 0,
    flash: 0, axis: (hash(`ax:${b.parent ?? b.id}`) % 314) / 100, furrow: 0, share: 0.5, target: b.r, organelles: b.round >= 5 ? Math.min(4, b.round - 4) : 0, ...over, color: heatColor(b.heat), gid: b.id, bio });
  let blobs: Frame['blobs'];
  if (f < 0.35 && !finished) blobs = parents.map(p => make(p, { furrow: ease(f / 0.35) * 0.85, flash: f < 0.1 ? 1 - f * 10 : 0 }));
  else {
    const u = finished ? 1 : ease((f - 0.35) / 0.65);
    blobs = kids.map(c => { const p = parents.find(q => q.id === c.parent) ?? c; return make({ ...c, x: p.x + (c.x - p.x) * u, y: p.y + (c.y - p.y) * u, z: p.z + (c.z - p.z) * u, r: p.r * 0.75 + (c.r - p.r * 0.75) * u }, { flash: u < 0.5 ? 0.5 - u : 0 }, finished && c.id === rp.bioId); });
  }
  const xs = blobs.map(b => b.x), ys = blobs.map(b => b.y), ex = Math.max(...blobs.map(b => b.r), 1);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, ext = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + ex * 2.5;
  let cam = { x: cx, y: cy, width: Math.max(60, ext * 1.15) };
  if (finished) { const bio = kids.find(b => b.id === rp.bioId); if (bio) { const z = ease(Math.min(1, (t - total) / tail)); cam = { x: cx + (bio.x - cx) * z, y: cy + (bio.y - cy) * z, width: cam.width + (bio.r * 9 - cam.width) * z }; } }
  const step = rp.steps.find(s => s.round === k && s.kind === 'divide');
  const caption = finished ? `${rp.bioId} held its contents best: where biology begins` : f < 0.35 ? `Round ${k}: ${step?.note.split(';')[0] ?? 'a body divides'}` : `Round ${k}: the pieces part, draw in the medium and grow`;
  return { blobs, cam, round: k, caption, done: t >= total + tail };
}
