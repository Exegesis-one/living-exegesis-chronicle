// R0 force laboratory: engine posit, NOT molecular dynamics calibrated to chemistry.
// Charged point particles plus short-range repulsion/dispersion in a periodic 2D box.
// No molecule types, bonding rules, copying, or biological fitness are defined.
import { hash, rng } from './library';
export interface Particle { id: number; x: number; y: number; vx: number; vy: number; mass: number; charge: number }
export interface ParticleWorld { size: number; particles: Particle[] }
export interface ForceRules { dt: number; softening: number; coulomb: number; repulsion: number; attraction: number }
export const R0_RULES: ForceRules = { dt: 0.002, softening: 0.25, coulomb: 0.3, repulsion: 0.01, attraction: 0.02 };
const wrap = (x: number, L: number) => ((x % L) + L) % L;
const delta = (a: number, b: number, L: number) => { const d = a - b; return d - L * Math.round(d / L); };

function forces(w: ParticleWorld, r: ForceRules) {
  const f = w.particles.map(() => ({ x: 0, y: 0 }));
  for (let i = 0; i < w.particles.length; i++) for (let j = i + 1; j < w.particles.length; j++) {
    const a = w.particles[i]!, b = w.particles[j]!;
    const dx = delta(a.x, b.x, w.size), dy = delta(a.y, b.y, w.size);
    const d2 = dx * dx + dy * dy + r.softening * r.softening;
    const inv = 1 / Math.sqrt(d2);
    // Force = -grad U; softened Coulomb plus an effective short-range pair potential.
    // U = k qa qb / sqrt(d2) + A / d2^6 - B / d2^3.
    const radial = r.coulomb * a.charge * b.charge * inv ** 3 +
      12 * r.repulsion / d2 ** 7 - 6 * r.attraction / d2 ** 4;
    const fx = radial * dx, fy = radial * dy;
    f[i]!.x += fx; f[i]!.y += fy; f[j]!.x -= fx; f[j]!.y -= fy;
  }
  return f;
}
export function stepParticles(w: ParticleWorld, r: ForceRules = R0_RULES): ParticleWorld {
  if (!(w.size > 0) || !Number.isFinite(w.size) || !(r.dt > 0) || !(r.softening > 0) ||
      !Object.values(r).every(v => Number.isFinite(v) && v >= 0) ||
      w.particles.some(p => !(p.mass > 0) || ![p.x, p.y, p.vx, p.vy, p.charge, p.mass].every(Number.isFinite))) throw new Error('Invalid R0 state');
  const f0 = forces(w, r);
  const moved = w.particles.map((p, i) => ({ ...p,
    vx: p.vx + 0.5 * r.dt * f0[i]!.x / p.mass,
    vy: p.vy + 0.5 * r.dt * f0[i]!.y / p.mass,
  })).map(p => ({ ...p, x: wrap(p.x + r.dt * p.vx, w.size), y: wrap(p.y + r.dt * p.vy, w.size) }));
  const f1 = forces({ size: w.size, particles: moved }, r);
  return { size: w.size, particles: moved.map((p, i) => ({ ...p,
    vx: p.vx + 0.5 * r.dt * f1[i]!.x / p.mass,
    vy: p.vy + 0.5 * r.dt * f1[i]!.y / p.mass,
  })) };
}
export function particleEnergy(w: ParticleWorld, r: ForceRules = R0_RULES) {
  let kinetic = 0, potential = 0;
  for (const p of w.particles) kinetic += 0.5 * p.mass * (p.vx ** 2 + p.vy ** 2);
  for (let i = 0; i < w.particles.length; i++) for (let j = i + 1; j < w.particles.length; j++) {
    const a = w.particles[i]!, b = w.particles[j]!;
    const dx = delta(a.x, b.x, w.size), dy = delta(a.y, b.y, w.size);
    const d2 = dx * dx + dy * dy + r.softening * r.softening;
    potential += r.coulomb * a.charge * b.charge / Math.sqrt(d2) + r.repulsion / d2 ** 6 - r.attraction / d2 ** 3;
  }
  return { kinetic, potential, total: kinetic + potential };
}
export function startParticles(seed: number, n = 12): ParticleWorld {
  if (!Number.isSafeInteger(seed) || !Number.isSafeInteger(n) || n < 1 || n > 256) throw new Error('Invalid R0 seed/count');
  const random = rng(hash(`r0:${seed}`)), size = 12;
  return { size, particles: Array.from({ length: n }, (_, id) => ({ id, x: random() * size, y: random() * size,
    vx: (random() - 0.5) * 0.2, vy: (random() - 0.5) * 0.2,
    mass: 1, charge: id % 2 ? -1 : 1 })) };
}
export function runParticles(seed: number, steps = 1000, rules: ForceRules = R0_RULES) {
  if (!Number.isSafeInteger(steps) || steps < 0 || steps > 100000) throw new Error('Invalid R0 steps');
  let world = startParticles(seed);
  const initial = particleEnergy(world, rules);
  let closePairs = 0;
  for (let t = 0; t < steps; t++) {
    world = stepParticles(world, rules);
    for (let i = 0; i < world.particles.length; i++) for (let j = i + 1; j < world.particles.length; j++) {
      const a = world.particles[i]!, b = world.particles[j]!;
      if (Math.hypot(delta(a.x, b.x, world.size), delta(a.y, b.y, world.size)) < 1) closePairs++;
    }
  }
  const final = particleEnergy(world, rules);
  return { seed, steps, initial, final, energyDrift: final.total - initial.total, closePairFrames: closePairs, world };
}
