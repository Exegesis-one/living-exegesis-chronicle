// The biological stage: organisms grown from the substrate's most contained piece (glob-cascade.ts
// `bioSeed`), dividing as clones, copying their pattern with error, and being selected against the
// substrate they live in. Sexual reproduction is NOT switched on at a chosen generation: it is allowed
// to ARISE the way the real accounts say it did, and the same population is also run without it, as a
// control, to see whether the trigger is what did the work.
//
// The trigger copied from the biology of real origins (labelled working theories, never in-world fact):
//  - DAMAGE, and a ratchet. A clone passes on its pattern with damage the copy cannot undo; with no
//    mixing the damage only accumulates (Muller 1964, "The relation of recombination to mutational
//    advance": Muller's ratchet).
//  - STRESS drives it. Damage comes from the energy and wear of the environment, and sex-like exchange
//    is switched ON by that same stress in living cells: UV makes Sulfolobus archaea aggregate and swap
//    DNA through pili (Ajon et al. 2011, Mol Microbiol), and starvation or damage triggers fusion and
//    recombination in many protists and yeasts.
//  - REPAIR is what exchange is FOR. The DNA-repair account of sex's origin holds that recombination
//    began as a way to mend damage using an intact partner as the template (Bernstein, Byerly, Hopf &
//    Michod 1985, Science; Bernstein & Bernstein, "DNA repair as the primary adaptive function of sex in
//    bacteria and eukaryotes"). Mixing alleles, and so the Fisher-Muller advantage of combining good
//    ones, comes along with it.
//  - A fusion-competence trait costs something to keep and can pass sideways like a selfish element
//    (Hickey 1982, Genetics) -- here it rides the recombination, so it can spread to cells that lacked it.
//  (Ajon 2011 and the Bernstein title were confirmed by search while building this; the others are cited
//  from memory and were not re-checked.) The structure above is from those accounts; every RATE and COST
//  below is this engine's own posit, stated where it is set, and is not tuned to make sex appear.
//
// The environment each organism must fit is read from the bio seed itself: six features of its glob and
// its world (heat, density, viscosity, spin, drag, how much the driver swings), each one a locus whose
// best value is that feature. A locus is also damaged by the world, and a damaged locus misses its best
// value by more.
//
// Pure, read-time, nothing saved, wired into nothing.
import { hash, rng } from './library';
import { rot as rotationOf, type Cascade } from './glob-cascade';

export const FEATURES = ['heat', 'density', 'viscosity', 'spin', 'drag', 'variability'] as const;
const sq = (x: number, k: number) => x / (x + k);
export interface Env { optimum: number[]; names: readonly string[]; pulse: number[]; baseDamage: number; why: string }

export function envOf(c: Cascade): Env {
  const g = c.bioSeed, S = c.substrate, mean = g.heatSeries.reduce((a, b) => a + b, 0) / Math.max(1, g.heatSeries.length);
  const sd = Math.sqrt(g.heatSeries.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, g.heatSeries.length));
  const optimum = [sq(g.heat / g.mass, 1), sq(g.density, 1), sq(g.viscosity, 1), sq(rotationOf(g) / g.mass, 0.05), sq(S.drag, 0.15), sq(mean > 0 ? sd / mean : 0, 0.2)];
  // How hard the driver swings from one generation to the next: stress comes in pulses (this engine's own posit).
  const pulse = Array.from({ length: 24 }, (_, i) => S.inject(i, rng(hash(`pulse:${i}`))));
  const avg = pulse.reduce((a, b) => a + b, 0) / pulse.length;
  // Damage per locus per division comes only from agents the IAS FIXES (so a calm world stays calm and
  // the posited start of the first glob cannot leak in): how much energy the driver feeds in, how fast
  // what is unmaintained weathers (cooling), and how hard the medium shears (drag). This engine's own
  // posit; the 0.25 and the 0.1 floor are the two numbers in it.
  const feed = avg;
  const baseDamage = 0.25 * feed * (0.1 + S.cooling) * (1 + 2 * S.drag);
  return { optimum, names: FEATURES, pulse: pulse.map(p => p / avg), baseDamage, why: 'damage per locus per division = 0.25 x the driver\'s mean feed x (0.1 + weathering) x (1 + 2 shear), swung by the driver\'s pulses' };
}

// Posited rates and costs (all this engine's own; see the header).
const N = 64, G = 300, MU_V = 0.03, MU_F = 0.002, MU_FBACK = 0.01, K = 6, FUSE_K = 3, REPAIR = 0.7, FAIL = 0.05, COST = 0.03, DAMAGE_STEP = 0.2, DMG_CAP = 5;
interface Org { v: number[]; dmg: number[]; f: 0 | 1 }
const clone = (o: Org): Org => ({ v: [...o.v], dmg: [...o.dmg], f: o.f });
const fitness = (o: Org, opt: number[]) => (o.f ? 1 - COST : 1) * Math.exp(-K * (o.v.reduce((a, v, i) => a + Math.min(1, Math.abs(v - opt[i]!) + DAMAGE_STEP * o.dmg[i]!) ** 2, 0) / opt.length));
const gauss = (r: () => number) => r() + r() + r() - 1.5;

export interface Generation { gen: number; fitness: number; load: number; competence: number; fusions: number; damageRate: number }
export interface Origin { first: number; established?: number; at: { damageRate: number; load: number; competence: number } }
export interface Biology {
  env: Env;
  trace: Generation[];
  /** The generation sex-like exchange first happened, and when it took hold (held at half the population or more for ten generations). */
  origin?: Origin;
  /** The same population with fusion switched off from the start: clones only. */
  control: Generation[];
  /** Mean fitness over the last 50 generations, with exchange and without. */
  advantage: { withSex: number; clonal: number };
  final: { competence: number; load: number; deviation: number };
}

function run(seed: string | number, env: Env, allowSex: boolean): { trace: Generation[]; pop: Org[] } {
  let pop: Org[] = Array.from({ length: N }, () => ({ v: env.optimum.map(() => 0.5), dmg: env.optimum.map(() => 0), f: 0 }));
  const trace: Generation[] = [];
  for (let gen = 1; gen <= G; gen++) {
    const r = rng(hash(`${seed}:bio:${gen}`)), rate = Math.min(0.4, env.baseDamage * (0.5 + env.pulse[gen % env.pulse.length]!));
    const w = pop.map(o => fitness(o, env.optimum)), total = w.reduce((a, b) => a + b, 0);
    const next: Org[] = [];
    for (let i = 0; i < N; i++) { let x = r() * total, k = 0; while (k < N - 1 && x > w[k]!) { x -= w[k]!; k++; } next.push(clone(pop[k]!)); }
    for (const o of next) {
      for (let l = 0; l < o.v.length; l++) { if (r() < MU_V) o.v[l] = Math.min(1, Math.max(0, o.v[l]! + gauss(r) * 0.2)); if (r() < rate) o.dmg[l] = Math.min(DMG_CAP, o.dmg[l]! + 1); }
      if (allowSex) { if (o.f === 0 && r() < MU_F) o.f = 1; else if (o.f === 1 && r() < MU_FBACK) o.f = 0; }
    }
    let fusions = 0;
    if (allowSex) {
      const p = Math.min(1, FUSE_K * rate);
      for (let i = 0; i < N; i++) {
        if (next[i]!.f !== 1 || r() >= p) continue;
        const j = Math.floor(r() * N); if (j === i) continue;
        fusions++;
        if (r() < FAIL) { next[i] = clone(next[j]!); continue; } // a fusion can kill
        const A = next[i]!, B = next[j]!, P = clone(A), Q = clone(B);
        for (let l = 0; l < A.v.length; l++) {
          const fromA = r() < 0.5, [x, y] = fromA ? [A, B] : [B, A]; // product P takes this locus from x, product Q from y
          const take = (src: Org, other: Org, into: Org) => { // repair: a damaged allele is mended from the other parent's intact one
            if (src.dmg[l]! > other.dmg[l]! && r() < REPAIR) { into.v[l] = other.v[l]!; into.dmg[l] = other.dmg[l]!; } else { into.v[l] = src.v[l]!; into.dmg[l] = src.dmg[l]!; }
          };
          take(x, y, P); take(y, x, Q);
        }
        P.f = r() < 0.5 ? A.f : B.f; Q.f = r() < 0.5 ? A.f : B.f; // competence rides the exchange and can spread sideways
        next[i] = P; next[j] = Q;
      }
    }
    pop = next;
    const fit = pop.reduce((a, o) => a + fitness(o, env.optimum), 0) / N;
    trace.push({ gen, fitness: fit, load: pop.reduce((a, o) => a + o.dmg.reduce((x, y) => x + y, 0), 0) / N, competence: pop.reduce((a, o) => a + o.f, 0) / N, fusions, damageRate: rate });
  }
  return { trace, pop };
}

/** `damageScale` multiplies the world's damage rate; 1 is the world's own. It exists to ask whether the
 *  origin of exchange really depends on stress, by turning the stress down and up. */
export function biology(worldSeed: string | number, cascade: Cascade, damageScale = 1): Biology {
  const e0 = envOf(cascade), env = { ...e0, baseDamage: e0.baseDamage * damageScale }, live = run(worldSeed, env, true), ctl = run(worldSeed, env, false);
  const first = live.trace.find(t => t.fusions > 0);
  let established: number | undefined, held = 0;
  for (const t of live.trace) { held = t.competence >= 0.5 ? held + 1 : 0; if (held >= 10 && established === undefined) { established = t.gen - 9; break; } }
  const mark = first ? { damageRate: first.damageRate, load: first.load, competence: first.competence } : undefined;
  const last = (tr: Generation[]) => tr.slice(-50).reduce((a, t) => a + t.fitness, 0) / 50;
  const pop = live.pop;
  return {
    env, trace: live.trace, control: ctl.trace,
    ...(first && mark ? { origin: { first: first.gen, ...(established !== undefined ? { established } : {}), at: mark } } : {}),
    advantage: { withSex: last(live.trace), clonal: last(ctl.trace) },
    final: { competence: live.trace.at(-1)!.competence, load: live.trace.at(-1)!.load, deviation: pop.reduce((a, o) => a + o.v.reduce((x, v, i) => x + Math.abs(v - env.optimum[i]!), 0) / env.optimum.length, 0) / N },
  };
}
