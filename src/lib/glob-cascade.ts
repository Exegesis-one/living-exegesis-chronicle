// The physical substrate, grown from the IAS by one rule (Tony's): START WITH ONE GLOB. It divides
// unevenly; the two pieces are given physical traits (mass, momentum, spin, heat) and PUSH on each
// other, each changing the other by what it carries; both expand; then each piece divides the same
// way and its daughters push on each other, and so on. What the IAS fixes are the CONSTANTS of the
// pushing (how hard the medium couples, how much it drags, how sticky the pieces are, how faithfully
// a division copies its parent, how fast things cool, how the energy driver feeds in). What is
// POSITED, and so open to revision, is the first glob's state and how unevenly it divides.
//
// Every step is bookkept so the descent can be checked and replayed as it really ran:
//  - mass is conserved by division and grows only by accretion from the medium, tracked;
//  - linear momentum is conserved by division and by every push;
//  - angular momentum (spin) is conserved by division and by every push, and only drag removes it;
//  - energy (motion + rotation + heat) is conserved by division, pushing and expansion; drag turns
//    motion into heat; only cooling (lost to the world) and the driver (injected) change the total.
//    So  total energy + lost - injected  stays equal to the first glob's, to rounding.
// Nothing here is physics of any real planet. It is this engine's own posit of how a substrate might
// individuate, built to be internally consistent and checkable; the constants' values are
// approximations chosen per IAS field with the reason stated beside each.
//
// TELOS points GUESS features the substrate should come to have (a beat, a held hot core, a structure
// that keeps). A guess that does not come true revises the POSITED start (never the IAS constants),
// up to a small budget; every rejected posit is kept with the guess it failed. A need no feature is
// mapped to yet is reported as unmapped, never silently ignored.
//
// The most CONTAINED dynamic glob -- the one that kept spin and heat longest against drag and
// cooling -- is where the biological substrate is meant to begin (a later stage).
//
// Pure, read-time, nothing saved, wired into nothing.
import { telosOf, type Need } from './caf/telos';
import { hash, rng } from './library';
import type { PlanetaryAffordanceVector } from './planetary-affordance';

export interface Glob {
  id: string; parent?: string; round: number;
  mass: number; vx: number; vy: number;
  /** Angular momentum. Moment of inertia is taken as the mass (unit radius). */
  spin: number;
  heat: number;
  /** Consecutive rounds the glob kept both spin and heat above their floors. */
  held: number;
  /** Heat per unit mass at the end of each round it has lived. */
  heatSeries: number[];
}
export type PAV = Pick<PlanetaryAffordanceVector, 'energyFlux' | 'fluidMedium' | 'mineralPrecipitation' | 'fluidDensity' | 'inheritanceChannel' | 'dissipationRate'>;

/** The constants the IAS fixes, each with the reason it was set. */
export interface Substrate {
  /** Share of the difference in spin rate a push equalises, 0..1 (how hard the medium couples). */
  coupling: number;
  /** Share of velocity lost to the medium each round. */
  drag: number;
  /** 1 - restitution: how much of the pieces' relative motion a push turns to heat. */
  stick: number;
  /** How faithfully a division copies its parent's spin split, 0..1. */
  fidelity: number;
  /** Share of heat lost to the world each round. */
  cooling: number;
  /** Mass a glob draws from the medium when it expands, as a share of its own. */
  accretion: number;
  /** Heat per unit mass the driver feeds in at a round. */
  inject: (round: number, rnd: () => number) => number;
  why: Record<string, string>;
}

export function substrateOf(p: PAV): Substrate {
  const pick = <K extends string>(t: Record<K, number>, k: K) => t[k];
  const why: Record<string, string> = {};
  const coupling = pick({ 'aqueous-rapid': 0.8, 'viscous-hydrocarbon': 0.5, 'ammoniacal': 0.6, 'vapor-sparse': 0.2 }, p.fluidMedium); why.coupling = `${p.fluidMedium}: a fast solvent hands spin from piece to piece, a sparse vapor barely does`;
  const drag = pick({ 'thin-gaseous': 0.02, 'dense-supercritical': 0.15, 'shallow-marine': 0.1, 'deep-abyssal': 0.2 }, p.fluidDensity); why.drag = `${p.fluidDensity}: the denser the fluid the more of any motion it takes`;
  const accretion = pick({ 'thin-gaseous': 0.02, 'dense-supercritical': 0.12, 'shallow-marine': 0.08, 'deep-abyssal': 0.1 }, p.fluidDensity); why.accretion = `${p.fluidDensity}: a dense fluid has more to draw in as a piece expands`;
  const stick = pick({ 'carbon-neutral': 0.2, 'silica-heavy': 0.6, 'ferrous-alkaline': 0.4, 'evaporite-brine': 0.3 }, p.mineralPrecipitation); why.stick = `${p.mineralPrecipitation}: how much a meeting between pieces stays with them as heat instead of bouncing`;
  const fidelity = pick({ 'molecular-nucleic': 0.98, 'mineral-epitaxy': 0.9, 'hydrological-imprinting': 0.75, 'symbiotic-inoculation': 0.85 }, p.inheritanceChannel); why.fidelity = `${p.inheritanceChannel}: how exactly a division copies what the parent carried`;
  const cooling = pick({ 'rapid-weathering': 0.5, 'mineralizing-preservation': 0.2, 'glass-static': 0.05 }, p.dissipationRate); why.cooling = `${p.dissipationRate}: how fast what is unmaintained gives up its heat`;
  const inject = (round: number, rnd: () => number) => p.energyFlux === 'high-periodic' ? 0.5 * (1 + 0.8 * Math.sin((2 * Math.PI * round) / 3))
    : p.energyFlux === 'steady-thermal' ? 0.5 : p.energyFlux === 'chaotic-flaring' ? 0.15 + 1.5 * rnd() * rnd() : 0.15;
  why.inject = `${p.energyFlux}: ${p.energyFlux === 'high-periodic' ? 'feeds in on a beat' : p.energyFlux === 'steady-thermal' ? 'feeds in steadily' : p.energyFlux === 'chaotic-flaring' ? 'feeds in in irregular flares' : 'feeds in only a little, from below'}`;
  return { coupling, drag, stick, fidelity, cooling, accretion, inject, why };
}

const kin = (g: Glob) => 0.5 * g.mass * (g.vx * g.vx + g.vy * g.vy);
const rot = (g: Glob) => (g.spin * g.spin) / (2 * g.mass);
export const energyOf = (g: Glob) => kin(g) + rot(g) + g.heat;
const copy = (g: Glob): Glob => ({ ...g, heatSeries: [...g.heatSeries] });

export interface Step { round: number; kind: 'divide' | 'expand' | 'push' | 'ambient'; globs: string[]; note: string }

/** One glob becomes two, unevenly. Mass, momentum and spin are split exactly; the heat the parent
 *  gives up becomes the motion that sends the pieces apart. */
export function divide(g: Glob, ids: [string, string], round: number, S: Substrate, rnd: () => number, skew: number): [Glob, Glob] {
  const f = 0.5 - skew * (0.5 - 0.15) * rnd(); // the smaller piece takes 0.15..0.5 of the mass, as far as `skew` lets it
  const m1 = f * g.mass, m2 = g.mass - m1, M = g.mass;
  const released = 0.3 * g.heat, mu = (m1 * m2) / M, wm = Math.sqrt((2 * released) / mu), a = rnd() * 2 * Math.PI;
  const wx = wm * Math.cos(a), wy = wm * Math.sin(a);
  let eps = (1 - S.fidelity) * (rnd() * 2 - 1);
  const split = (e: number) => { const L1 = g.spin * f * (1 + e), L2 = g.spin - L1; return { L1, L2, dRot: (L1 * L1) / (2 * m1) + (L2 * L2) / (2 * m2) - rot(g) }; };
  let sp = split(eps), remaining = g.heat - released - sp.dRot;
  if (remaining < 0) { eps = 0; sp = split(0); remaining = g.heat - released; } // an inexact copy must be paid for in heat
  const base = { round, held: g.held, heatSeries: [...g.heatSeries] };
  return [
    { ...base, id: ids[0], parent: g.id, mass: m1, vx: g.vx + (m2 / M) * wx, vy: g.vy + (m2 / M) * wy, spin: sp.L1, heat: remaining * f, heatSeries: [...g.heatSeries] },
    { ...base, id: ids[1], parent: g.id, mass: m2, vx: g.vx - (m1 / M) * wx, vy: g.vy - (m1 / M) * wy, spin: sp.L2, heat: remaining * (1 - f), heatSeries: [...g.heatSeries] },
  ];
}
/** A piece draws in a share of the medium at rest and grows. Momentum and spin are kept; the motion
 *  and rotation that the extra mass dilutes become heat. */
export function expand(g: Glob, S: Substrate): Glob {
  const before = kin(g) + rot(g), m = g.mass * (1 + S.accretion), k = 1 / (1 + S.accretion);
  const out = { ...copy(g), mass: m, vx: g.vx * k, vy: g.vy * k };
  out.heat = g.heat + before - (kin(out) + rot(out));
  return out;
}
/** Two pieces push on each other: relative motion is partly turned to heat (momentum kept), and their
 *  spin rates are drawn toward each other (spin kept), the heavier shaping the lighter more. */
export function push(a: Glob, b: Glob, S: Substrate): [Glob, Glob] {
  const M = a.mass + b.mass, mu = (a.mass * b.mass) / M, e = 1 - S.stick;
  const Vx = (a.mass * a.vx + b.mass * b.vx) / M, Vy = (a.mass * a.vy + b.mass * b.vy) / M;
  const rx = a.vx - b.vx, ry = a.vy - b.vy;
  const motionHeat = 0.5 * mu * (1 - e * e) * (rx * rx + ry * ry);
  const dL = S.coupling * mu * (b.spin / b.mass - a.spin / a.mass);
  const A = copy(a), B = copy(b);
  A.vx = Vx + (b.mass / M) * e * rx; A.vy = Vy + (b.mass / M) * e * ry; B.vx = Vx - (a.mass / M) * e * rx; B.vy = Vy - (a.mass / M) * e * ry;
  A.spin = a.spin + dL; B.spin = b.spin - dL;
  const spinHeat = rot(a) + rot(b) - rot(A) - rot(B);
  A.heat = a.heat + (motionHeat + spinHeat) * (a.mass / M); B.heat = b.heat + (motionHeat + spinHeat) * (b.mass / M);
  return [A, B];
}

export interface Ambient { injected: number; lost: number }
/** The world acts on a piece: the driver feeds heat in, the medium drags motion and spin into heat,
 *  and the piece gives up some heat to the world. */
function ambient(g: Glob, round: number, S: Substrate, rnd: () => number, tally: Ambient): Glob {
  const out = copy(g), inj = S.inject(round, rnd) * g.mass; tally.injected += inj; out.heat += inj;
  const before = kin(out) + rot(out);
  out.vx *= 1 - S.drag; out.vy *= 1 - S.drag; out.spin *= 1 - S.drag * 0.5;
  out.heat += before - (kin(out) + rot(out));
  const lost = out.heat * S.cooling; out.heat -= lost; tally.lost += lost;
  out.held = rot(out) > 0.02 * out.mass && out.heat > 0.05 * out.mass ? out.held + 1 : 0;
  out.heatSeries.push(out.heat / out.mass);
  return out;
}

/** A guess about a feature the substrate should come to have, from the need a telos point rests on. */
export interface Feature { id: string; why: string; test: (g: Glob, rounds: number) => boolean;
  /** Share of the final globs that must show it. A beat must belong to the substrate as a whole: searching 256 noisy series for one that happens to be regular finds a 'cycle' in any noise. */
  share?: number }
const peakAt = (xs: number[]) => xs.map((x, i) => ((i === 0 || x > xs[i - 1]!) && i < xs.length - 1 && x > xs[i + 1]! ? i : -1)).filter(i => i >= 0);
/** A beat is a rise and fall that RECURS AT EQUAL SPACING: at least three peaks, evenly spaced. Random
 *  flaring also rises and falls, and must not pass for a cycle (found by surveying real worlds). */
const beats = (xs: number[]) => { const p = peakAt(xs); return p.length >= 3 && p.every((v, i) => i === 0 || v - p[i - 1]! === p[1]! - p[0]!); };
export const FEATURES: Partial<Record<Need, Feature>> = {
  'regular-cycle': { id: 'beat', why: 'a regular cycle needs something in the substrate whose heat rises and falls at equal spacing, at least three times', test: g => beats(g.heatSeries), share: 0.5 },
  'open-fire': { id: 'held-heat', why: 'an open fire needs a glob that kept a hot core for several rounds', test: g => g.held >= 3 && g.heat / g.mass >= 0.5 },
  'lasting-marks': { id: 'keeps-structure', why: 'marks that last need a structure that kept its spin and heat for most of the descent', test: (g, r) => g.held >= r - 1 },
  'lasting-route': { id: 'keeps-structure', why: 'a way that lasts needs a structure that kept its spin and heat for most of the descent', test: (g, r) => g.held >= r - 1 },
};
export interface Guess { need: Need; feature?: string; why: string; met: boolean; by?: string }

/** How contained and dynamic a glob is: how long it has kept spin and heat, and how much it holds. */
export const containment = (g: Glob) => g.held * ((g.heat + rot(g)) / g.mass);

export interface Posit { spin0: number; heat0: number; skew: number }
export interface Cascade {
  substrate: Substrate;
  posit: Posit;
  /** Every posit that was tried and revised, with the guess it failed. */
  rejected: { posit: Posit; failed: Need[] }[];
  settled: boolean;
  rounds: Glob[][];
  steps: Step[];
  tally: Ambient;
  initialEnergy: number;
  /** The most contained glob at the end: where the biological substrate is meant to begin. */
  bioSeed: Glob;
  guesses: Guess[];
}

const ROUNDS = 8;
const BUDGET = 8;
const drawPosit = (seed: string | number, attempt: number): Posit => {
  const r = rng(hash(`${seed}:glob:posit:${attempt}`));
  return { spin0: 0.1 + 0.9 * r(), heat0: 0.8 + 1.2 * r(), skew: 0.3 + 0.7 * r() };
};

function runOnce(seed: string | number, S: Substrate, posit: Posit): Omit<Cascade, 'rejected' | 'settled' | 'guesses' | 'substrate' | 'posit'> {
  const root: Glob = { id: 'g0', round: 0, mass: 1, vx: 0, vy: 0, spin: posit.spin0, heat: posit.heat0, held: 0, heatSeries: [] };
  const tally: Ambient = { injected: 0, lost: 0 }, steps: Step[] = [];
  let standing = [root]; const rounds: Glob[][] = [[root]]; let n = 1;
  for (let round = 1; round <= ROUNDS; round++) {
    const next: Glob[] = [];
    for (const g of standing) {
      const r = rng(hash(`${seed}:glob:${round}:${g.id}`));
      let [a, b] = divide(g, [`g${n++}`, `g${n++}`], round, S, r, posit.skew);
      steps.push({ round, kind: 'divide', globs: [g.id, a.id, b.id], note: `${g.id} divided unevenly: ${a.id} took ${(a.mass / g.mass * 100).toFixed(0)}% of its mass` });
      a = expand(a, S); b = expand(b, S);
      steps.push({ round, kind: 'expand', globs: [a.id, b.id], note: `${a.id} and ${b.id} drew in the medium and grew` });
      for (let k = 0; k < 3; k++) [a, b] = push(a, b, S);
      steps.push({ round, kind: 'push', globs: [a.id, b.id], note: `${a.id} and ${b.id} pushed on each other three times: spin rates drawn together, motion turned partly to heat` });
      a = ambient(a, round, S, r, tally); b = ambient(b, round, S, r, tally);
      steps.push({ round, kind: 'ambient', globs: [a.id, b.id], note: `the world fed, dragged and cooled ${a.id} and ${b.id}` });
      next.push(a, b);
    }
    standing = next; rounds.push(next.map(copy));
  }
  const bioSeed = [...standing].sort((x, y) => containment(y) - containment(x) || (x.id < y.id ? -1 : 1))[0]!;
  return { rounds, steps, tally, initialEnergy: energyOf(root), bioSeed };
}

/** Grow this world's substrate. Posit a first glob, run the cascade, check what the telos point
 *  guessed, and revise only the posited start (never the IAS constants) until the guesses hold. */
export function globCascade(worldSeed: string | number, pav: PAV, telosId?: string): Cascade {
  const S = substrateOf(pav), t = telosId ? telosOf(telosId) : undefined;
  const mapped = (t?.needs ?? []).filter(n => FEATURES[n]);
  const rejected: Cascade['rejected'] = [];
  let best: { run: ReturnType<typeof runOnce>; posit: Posit; guesses: Guess[] } | undefined;
  for (let attempt = 0; attempt < BUDGET; attempt++) {
    const posit = drawPosit(worldSeed, attempt), run = runOnce(worldSeed, S, posit), finals = run.rounds[run.rounds.length - 1]!;
    const guesses: Guess[] = (t?.needs ?? []).map(need => {
      const f = FEATURES[need]; if (!f) return { need, why: `no substrate feature is mapped to "${need}" yet`, met: true };
      const hits = finals.filter(g => f.test(g, ROUNDS)), hit = hits.length >= Math.max(1, Math.ceil((f.share ?? 0) * finals.length)) ? hits[0] : undefined;
      return { need, feature: f.id, why: f.why, met: !!hit, ...(hit ? { by: hit.id } : {}) };
    });
    const failed = guesses.filter(g => !g.met).map(g => g.need);
    const score = guesses.filter(g => g.met).length;
    if (!best || score > best.guesses.filter(g => g.met).length) best = { run, posit, guesses };
    if (!failed.length) return { substrate: S, posit, rejected, settled: true, ...run, guesses };
    rejected.push({ posit, failed });
  }
  void mapped;
  return { substrate: S, posit: best!.posit, rejected, settled: false, ...best!.run, guesses: best!.guesses };
}
