// The opening division sequence: one body of matter divides unevenly into a contained body, which
// splits into four parts with their own spin, momentum, viscosity and density. Buoyancy against a
// slow heat cycle, drag, containment and spin then make the parts morph, divide and encapsulate
// while the whole form grows. Engine posit: a seeded, deterministic toy fluid, not a physical model.
import { hash, rng } from './library';

export interface Blob { id: number; parent: number; depth: number; x: number; y: number; vx: number; vy: number; r: number;
  spin: number; phase: number; viscosity: number; density: number; energy: number; born: number; flash: number }
export interface Flow { seed: number; time: number; blobs: Blob[]; next: number; stage: 0 | 1 | 2; random: () => number; focus: { x: number; y: number; width: number } }

export const PROLOGUE_SECONDS = 32;
const MAX_BLOBS = 56;

export function startFlow(seed: number): Flow {
  const random = rng(hash(`${seed}:primordial-flow`));
  const root: Blob = { id: 0, parent: -1, depth: 0, x: 0, y: 0, vx: 0, vy: 0, r: 60, spin: 0, phase: 0, viscosity: 1, density: 1, energy: 0, born: 0, flash: 0 };
  return { seed, time: 0, blobs: [root], next: 1, stage: 0, random, focus: { x: 0, y: 0, width: 260 } };
}

const child = (f: Flow, p: Blob, r: number, dx: number, dy: number, props: Partial<Blob> = {}): Blob => ({
  id: f.next++, parent: p.id, depth: p.depth + 1, x: p.x + dx, y: p.y + dy, vx: p.vx, vy: p.vy, r,
  spin: (f.random() - 0.5) * 3, phase: f.random() * Math.PI * 2, viscosity: 0.4 + f.random() * 1.6, density: 0.85 + f.random() * 0.3,
  energy: 0, born: f.time, flash: 1, ...props });

/** Advance the flow by dt seconds (mutates and returns the same flow for animation speed). */
export function stepFlow(f: Flow, dt: number): Flow {
  const R = f.random, byId = new Map(f.blobs.map(b => [b.id, b])), root = f.blobs[0];
  if (!root) return f;
  f.time += dt;
  // Stage 1: the first, uneven division leaves a smaller body held inside the first.
  if (f.stage === 0 && f.time > 2.2) {
    f.blobs.push(child(f, root, root.r * 0.56, root.r * 0.22, -root.r * 0.12, { spin: 0.6, viscosity: 1.2, density: 1 }));
    f.stage = 1;
  }
  // Stage 2: the held body splits into four parts that differ in spin, momentum, viscosity, density.
  if (f.stage === 1 && f.time > 5.5) {
    const inner = f.blobs[1];
    if (inner) {
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + R() * 0.6, d = inner.r * 0.42;
        f.blobs.push(child(f, inner, inner.r * (0.3 + R() * 0.18), Math.cos(a) * d, Math.sin(a) * d,
          { vx: Math.cos(a) * (6 + R() * 18), vy: Math.sin(a) * (6 + R() * 18) }));
      }
      inner.flash = 1;
    }
    f.stage = 2;
  }
  const heat = Math.sin(f.time * 0.35);
  for (const b of f.blobs) {
    b.flash = Math.max(0, b.flash - dt * 0.8);
    const p = byId.get(b.parent);
    if (!p) continue;
    // Lava-lamp convection: density drifts with a slow heat cycle; light parts rise, heavy ones sink.
    const dens = b.density + 0.12 * Math.sin(f.time * (0.5 + b.viscosity * 0.2) + b.phase) * heat;
    b.vy += (dens - 1) * 60 * dt;
    // Spin carries a part around its container; momentum persists against viscous drag.
    const dx = b.x - p.x, dy = b.y - p.y, dist = Math.hypot(dx, dy) || 1;
    b.vx += (-dy / dist) * b.spin * 8 * dt; b.vy += (dx / dist) * b.spin * 8 * dt;
    const drag = Math.exp(-b.viscosity * 0.9 * dt); b.vx *= drag; b.vy *= drag;
    b.x += b.vx * dt; b.y += b.vy * dt;
    // Containment: the membrane pushes back and reflects momentum.
    const limit = p.r * 0.94 - b.r, nx = b.x - p.x, ny = b.y - p.y, nd = Math.hypot(nx, ny) || 1;
    if (nd > limit && limit > 0) {
      b.x = p.x + nx / nd * limit; b.y = p.y + ny / nd * limit;
      const vn = (b.vx * nx + b.vy * ny) / nd; if (vn > 0) { b.vx -= 1.6 * vn * nx / nd; b.vy -= 1.6 * vn * ny / nd; }
      b.energy += Math.abs(vn) * 0.01;
    }
    b.energy += (Math.abs(b.spin) * 0.08 + Math.hypot(b.vx, b.vy) * 0.004) * dt;
    b.phase += b.spin * dt;
  }
  // Siblings press on each other; pressure is energy.
  for (let i = 1; i < f.blobs.length; i++) for (let j = i + 1; j < f.blobs.length; j++) {
    const a = f.blobs[i], b = f.blobs[j];
    if (!a || !b || a.parent !== b.parent) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, overlap = a.r + b.r - d;
    if (overlap > 0) { const push = overlap * 0.5 / d; a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push; a.energy += overlap * 0.002; b.energy += overlap * 0.002; }
  }
  // Accumulated energy divides a part unevenly or encloses a new body inside it.
  if (f.stage === 2 && f.blobs.length < MAX_BLOBS) {
    for (const b of [...f.blobs]) {
      if (b.id < 2 || b.energy < 2.4 || f.blobs.length >= MAX_BLOBS) continue;
      const p = byId.get(b.parent); b.energy = 0;
      if (b.r > 10 && R() < 0.45) { b.flash = 1; f.blobs.push(child(f, b, b.r * (0.35 + R() * 0.2), 0, 0)); continue; }
      if (!p) continue;
      const share = 0.3 + R() * 0.4, a = R() * Math.PI * 2;
      const r1 = b.r * Math.sqrt(share) * 1.05, r2 = b.r * Math.sqrt(1 - share) * 1.05;
      b.r = r1; b.flash = 1;
      const d = f.blobs.push(child(f, p, r2, Math.cos(a) * (r1 + r2) * 0.5 + (b.x - p.x), Math.sin(a) * (r1 + r2) * 0.5 + (b.y - p.y),
        { vx: b.vx - Math.cos(a) * 12, vy: b.vy - Math.sin(a) * 12, spin: -b.spin + (R() - 0.5), depth: b.depth }));
      void d;
      // Material is not conserved strictly: the division draws on the medium, so the whole grows.
      root.r += 3.2;
    }
  }
  // Containers swell to hold what they contain.
  for (const b of [...f.blobs].reverse()) {
    const kids = f.blobs.filter(k => k.parent === b.id);
    if (!kids.length) continue;
    const need = Math.sqrt(kids.reduce((s, k) => s + k.r * k.r, 0)) * 1.35;
    if (need > b.r) b.r += (need - b.r) * Math.min(1, dt * 1.5);
  }
  root.r += dt * 1.4;
  // Camera: hold the most dynamic part (motion, spin, fresh division), widened to show its context.
  let best = root, score = -1;
  for (const b of f.blobs) { const s = Math.hypot(b.vx, b.vy) * 0.05 + Math.abs(b.spin) * 0.4 + b.flash * 3 + b.depth * 0.3; if (b.id > 0 && s > score) { score = s; best = b; } }
  const wide = f.time < 6 || Math.floor(f.time / 7) % 3 === 2;
  const target = wide ? { x: root.x, y: root.y, width: root.r * 2.8 } : (() => { const par = byId.get(best.parent) ?? root; return { x: best.x * 0.6 + par.x * 0.4, y: best.y * 0.6 + par.y * 0.4, width: Math.max(110, par.r * 2.6) }; })();
  const k = Math.min(1, dt * 1.2);
  f.focus = { x: f.focus.x + (target.x - f.focus.x) * k, y: f.focus.y + (target.y - f.focus.y) * k, width: f.focus.width + (target.width - f.focus.width) * k };
  return f;
}

/** A wobbling closed outline; low viscosity morphs more. */
export function blobPath(b: Blob, t: number) {
  const amp = 0.1 / (0.5 + b.viscosity), pts: [number, number][] = [], n = 24;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    const r = b.r * (1 + amp * Math.sin(3 * a + b.phase + t * 0.7) + amp * 0.6 * Math.sin(5 * a - b.phase * 1.3 + t));
    pts.push([b.x + Math.cos(a) * r, b.y + Math.sin(a) * r]);
  }
  // Smooth closed outline: quadratic curves through the midpoints of successive samples.
  const mid = (i: number) => { const p = pts[i % n] ?? [0, 0], q = pts[(i + 1) % n] ?? [0, 0]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
  const f = (v: number) => v.toFixed(1), m0 = mid(0);
  let d = `M ${f(m0[0] ?? 0)} ${f(m0[1] ?? 0)}`;
  for (let i = 1; i <= n; i++) { const c = pts[i % n] ?? [0, 0], m = mid(i); d += ` Q ${f(c[0])} ${f(c[1])} ${f(m[0] ?? 0)} ${f(m[1] ?? 0)}`; }
  return `${d} Z`;
}
