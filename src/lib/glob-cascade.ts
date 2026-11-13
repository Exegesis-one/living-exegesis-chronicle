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
import { groundVaried, landscapeOf } from './milestones';
import { hash, rng } from './library';
import type { PlanetaryAffordanceVector } from './planetary-affordance';

export interface Glob {
  id: string; parent?: string; round: number;
  /** The ball this piece belongs to: a two-piece body that divides, expands and pushes as one. */
  ball: string;
  mass: number;
  /** Mass per volume. Sets the piece's size, so its moment of inertia and how much medium it meets. */
  density: number;
  /** How strongly the piece couples to what it touches (pushes harder on spin with a viscous neighbour). */
  viscosity: number;
  vx: number; vy: number;
  /** Angular momentum. */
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
  /** Share of velocity lost to the medium each round, for a piece of unit mass at the medium's own density. */
  drag: number;
  /** 1 - restitution: how much of the pieces' relative motion a push turns to heat. */
  stick: number;
  /** How faithfully a division copies its parent's spin split, 0..1. */
  fidelity: number;
  /** Share of heat lost to the world each round. */
  cooling: number;
  /** Mass a glob draws from the medium when it expands, as a share of its own. */
  accretion: number;
  /** Density and viscosity of the medium a piece draws in when it expands. */
  mediumDensity: number; mediumViscosity: number;
  /** Heat per unit mass the driver feeds in at a round. */
  inject: (round: number, rnd: () => number) => number;
  why: Record<string, string>;
}

export function substrateOf(p: PAV): Substrate {
  const pick = <K extends string>(t: Record<K, number>, k: K) => t[k];
  const why: Record<string, string> = {};
  const coupling = pick({ 'aqueous-rapid': 0.8, 'viscous-hydrocarbon': 0.5, 'ammoniacal': 0.6, 'vapor-sparse': 0.2 }, p.fluidMedium); why['coupling'] = `${p.fluidMedium}: a fast solvent hands spin from piece to piece, a sparse vapor barely does`;
  const mediumViscosity = pick({ 'aqueous-rapid': 0.2, 'viscous-hydrocarbon': 1.0, 'ammoniacal': 0.5, 'vapor-sparse': 0.05 }, p.fluidMedium); why['mediumViscosity'] = `${p.fluidMedium}: what a piece draws in carries this viscosity with it`;
  const drag = pick({ 'thin-gaseous': 0.02, 'dense-supercritical': 0.15, 'shallow-marine': 0.1, 'deep-abyssal': 0.2 }, p.fluidDensity); why['drag'] = `${p.fluidDensity}: the denser the fluid the more of any motion it takes`;
  const accretion = pick({ 'thin-gaseous': 0.02, 'dense-supercritical': 0.12, 'shallow-marine': 0.08, 'deep-abyssal': 0.1 }, p.fluidDensity); why['accretion'] = `${p.fluidDensity}: a dense fluid has more to draw in as a piece expands`;
  const mediumDensity = pick({ 'thin-gaseous': 0.05, 'dense-supercritical': 0.9, 'shallow-marine': 0.6, 'deep-abyssal': 1.1 }, p.fluidDensity); why['mediumDensity'] = `${p.fluidDensity}: what a piece draws in carries this density with it`;
  const stick = pick({ 'carbon-neutral': 0.2, 'silica-heavy': 0.6, 'ferrous-alkaline': 0.4, 'evaporite-brine': 0.3 }, p.mineralPrecipitation); why['stick'] = `${p.mineralPrecipitation}: how much a meeting between pieces stays with them as heat instead of bouncing`;
  const fidelity = pick({ 'molecular-nucleic': 0.98, 'mineral-epitaxy': 0.9, 'hydrological-imprinting': 0.75, 'symbiotic-inoculation': 0.85 }, p.inheritanceChannel); why['fidelity'] = `${p.inheritanceChannel}: how exactly a division copies what the parent carried`;
  const cooling = pick({ 'rapid-weathering': 0.5, 'mineralizing-preservation': 0.2, 'glass-static': 0.05 }, p.dissipationRate); why['cooling'] = `${p.dissipationRate}: how fast what is unmaintained gives up its heat`;
  const inject = (round: number, rnd: () => number) => p.energyFlux === 'high-periodic' ? 0.5 * (1 + 0.8 * Math.sin((2 * Math.PI * round) / 3))
    : p.energyFlux === 'steady-thermal' ? 0.5 : p.energyFlux === 'chaotic-flaring' ? 0.15 + 1.5 * rnd() * rnd() : 0.15;
  why['inject'] = `${p.energyFlux}: ${p.energyFlux === 'high-periodic' ? 'feeds in on a beat' : p.energyFlux === 'steady-thermal' ? 'feeds in steadily' : p.energyFlux === 'chaotic-flaring' ? 'feeds in in irregular flares' : 'feeds in only a little, from below'}`;
  return { coupling, drag, stick, fidelity, cooling, accretion, mediumDensity, mediumViscosity, inject, why };
}

/** A piece is a sphere: its radius follows from its mass and density, and its moment of inertia from both. */
const radius = (g: Pick<Glob, 'mass' | 'density'>) => Math.cbrt(g.mass / g.density);
const inertia = (g: Pick<Glob, 'mass' | 'density'>) => g.mass * radius(g) ** 2;
const kin = (g: Glob) => 0.5 * g.mass * (g.vx * g.vx + g.vy * g.vy);
export const rot = (g: Glob) => (g.spin * g.spin) / (2 * inertia(g));
export const energyOf = (g: Glob) => kin(g) + rot(g) + g.heat;
const copy = (g: Glob): Glob => ({ ...g, heatSeries: [...g.heatSeries] });

export interface Step { round: number; kind: 'divide' | 'expand' | 'push' | 'ambient'; globs: string[]; note: string }

/** How one ball divides: drawn once per ball, so both of its pieces split along the same line and one
 *  half comes out different from the other in the same direction (volume, viscosity, spin share). */
export interface Split { f: number; dVolume: number; dViscosity: number; dSpin: number; angle: number; noise: number }
export function splitOf(r: () => number, skew: number, S: Substrate): Split {
  const sign = () => (r() < 0.5 ? -1 : 1);
  return { f: 0.5 - skew * 0.35 * r(), dVolume: sign() * skew * 0.5 * r(), dViscosity: sign() * skew * 0.8 * r(), dSpin: sign() * skew * 0.4 * r(), angle: r() * 2 * Math.PI, noise: (1 - S.fidelity) * (r() * 2 - 1) };
}

/** One glob becomes two, unevenly. Mass, volume, momentum, spin and viscosity-weighted-by-mass are split
 *  exactly; the heat the parent gives up becomes the motion that sends the pieces apart. Where the
 *  asymmetry would cost more heat than the parent has, it is halved until it can be paid for. */
export function divide(g: Glob, ids: [string, string], round: number, sp: Split, ball: [string, string], tally?: Ambient): [Glob, Glob] {
  const M = g.mass, V = M / g.density, m1 = sp.f * M, m2 = M - m1;
  const mu = (m1 * m2) / M;
  const build = (k: number) => {
    const V1 = Math.min(0.9 * V, Math.max(0.1 * V, V * sp.f * (1 + k * sp.dVolume))), V2 = V - V1;
    const d1 = m1 / V1, d2 = m2 / V2;
    const eta1 = Math.min((M * g.viscosity - 0.1 * g.viscosity * m2) / m1, Math.max(0.1 * g.viscosity, g.viscosity * (1 + k * sp.dViscosity)));
    const eta2 = (M * g.viscosity - m1 * eta1) / m2;
    const L1 = g.spin * sp.f * (1 + k * sp.dSpin + k * sp.noise), L2 = g.spin - L1;
    const A = { mass: m1, density: d1 }, B = { mass: m2, density: d2 };
    const dRot = (L1 * L1) / (2 * inertia(A)) + (L2 * L2) / (2 * inertia(B)) - rot(g);
    return { d1, d2, eta1, eta2, L1, L2, dRot };
  };
  // Two smaller spheres turning together hold more rotational energy than the one they came from, so
  // dividing can COST heat. The asymmetry is halved until the parent can pay; if even the even split
  // is too dear, the kick is dropped, and any shortfall is drawn from the driver (booked as injected).
  let k = 1, b = build(k);
  for (let i = 0; i < 6 && g.heat - 0.3 * g.heat - b.dRot < 0; i++) { k *= 0.5; b = build(k); }
  const avail = g.heat - b.dRot, released = Math.max(0, Math.min(0.3 * g.heat, avail)), shortfall = Math.max(0, -avail);
  if (shortfall > 0 && tally) tally.injected += shortfall;
  const remaining = Math.max(0, avail - released), wm = Math.sqrt((2 * released) / mu);
  const wx = wm * Math.cos(sp.angle), wy = wm * Math.sin(sp.angle);
  const base = { round, held: g.held };
  return [
    { ...base, id: ids[0], parent: g.id, ball: ball[0], mass: m1, density: b.d1, viscosity: b.eta1, vx: g.vx + (m2 / M) * wx, vy: g.vy + (m2 / M) * wy, spin: b.L1, heat: remaining * sp.f, heatSeries: [...g.heatSeries] },
    { ...base, id: ids[1], parent: g.id, ball: ball[1], mass: m2, density: b.d2, viscosity: b.eta2, vx: g.vx - (m1 / M) * wx, vy: g.vy - (m1 / M) * wy, spin: b.L2, heat: remaining * (1 - sp.f), heatSeries: [...g.heatSeries] },
  ];
}
/** A piece draws in a share of the medium at rest and grows, taking on the medium's density and
 *  viscosity in proportion. Momentum and spin are kept; the motion and rotation the extra mass dilutes
 *  become heat. */
export function expand(g: Glob, S: Substrate): Glob {
  const before = kin(g) + rot(g), dm = g.mass * S.accretion, m = g.mass + dm, k = g.mass / m;
  const out = { ...copy(g), mass: m, density: m / (g.mass / g.density + dm / S.mediumDensity), viscosity: (g.mass * g.viscosity + dm * S.mediumViscosity) / m, vx: g.vx * k, vy: g.vy * k };
  out.heat = g.heat + before - (kin(out) + rot(out));
  return out;
}
/** Two pieces of one ball push on each other: relative motion is partly turned to heat (momentum kept),
 *  and their spin rates are drawn together, harder the more viscous they are (spin kept). */
export function push(a: Glob, b: Glob, S: Substrate): [Glob, Glob] {
  const M = a.mass + b.mass, mu = (a.mass * b.mass) / M, e = 1 - S.stick;
  const Vx = (a.mass * a.vx + b.mass * b.vx) / M, Vy = (a.mass * a.vy + b.mass * b.vy) / M;
  const rx = a.vx - b.vx, ry = a.vy - b.vy;
  const motionHeat = 0.5 * mu * (1 - e * e) * (rx * rx + ry * ry);
  const Ia = inertia(a), Ib = inertia(b), c = Math.min(0.95, S.coupling * Math.min(1.5, Math.max(0.2, (a.viscosity + b.viscosity) / 2 / S.mediumViscosity)));
  const dL = c * ((Ia * Ib) / (Ia + Ib)) * (b.spin / Ib - a.spin / Ia);
  const A = copy(a), B = copy(b);
  A.vx = Vx + (b.mass / M) * e * rx; A.vy = Vy + (b.mass / M) * e * ry; B.vx = Vx - (a.mass / M) * e * rx; B.vy = Vy - (a.mass / M) * e * ry;
  A.spin = a.spin + dL; B.spin = b.spin - dL;
  const spinHeat = rot(a) + rot(b) - rot(A) - rot(B);
  A.heat = a.heat + (motionHeat + spinHeat) * (a.mass / M); B.heat = b.heat + (motionHeat + spinHeat) * (b.mass / M);
  return [A, B];
}
/** Two balls push on each other as whole bodies. Each ball's motion changes as one (every piece shifts
 *  by the same velocity), the spin passed between them is shared among a ball's pieces by their moments
 *  of inertia, and whatever the pieces lose in motion and rotation becomes heat spread by mass. */
export function pushBalls(X: Glob[], Y: Glob[], S: Substrate): [Glob[], Glob[]] {
  const mass = (b: Glob[]) => b.reduce((n, g) => n + g.mass, 0), mom = (b: Glob[], k: 'vx' | 'vy') => b.reduce((n, g) => n + g.mass * g[k], 0);
  const Mx = mass(X), My = mass(Y), M = Mx + My, e = 1 - S.stick;
  const vx = [mom(X, 'vx') / Mx, mom(X, 'vy') / Mx], vy = [mom(Y, 'vx') / My, mom(Y, 'vy') / My];
  const Vx = (Mx * vx[0]! + My * vy[0]!) / M, Vy = (Mx * vx[1]! + My * vy[1]!) / M, rx = vx[0]! - vy[0]!, ry = vx[1]! - vy[1]!;
  const dvX = [Vx + (My / M) * e * rx - vx[0]!, Vy + (My / M) * e * ry - vx[1]!], dvY = [Vx - (Mx / M) * e * rx - vy[0]!, Vy - (Mx / M) * e * ry - vy[1]!];
  const Ix = X.reduce((n, g) => n + inertia(g), 0), Iy = Y.reduce((n, g) => n + inertia(g), 0), Lx = X.reduce((n, g) => n + g.spin, 0), Ly = Y.reduce((n, g) => n + g.spin, 0);
  const visc = (X.reduce((n, g) => n + g.mass * g.viscosity, 0) + Y.reduce((n, g) => n + g.mass * g.viscosity, 0)) / M;
  const c = Math.min(0.95, S.coupling * Math.min(1.5, Math.max(0.2, visc / S.mediumViscosity)));
  const dLfull = c * ((Ix * Iy) / (Ix + Iy)) * (Ly / Iy - Lx / Ix);
  const before = [...X, ...Y].reduce((n, g) => n + kin(g) + rot(g), 0);
  const apply = (dL: number) => {
    const mk = (b: Glob[], dv: number[], dl: number, I: number) => b.map(g => ({ ...copy(g), vx: g.vx + dv[0]!, vy: g.vy + dv[1]!, spin: g.spin + (dl * inertia(g)) / I }));
    const nx = mk(X, dvX, dL, Ix), ny = mk(Y, dvY, -dL, Iy);
    return { nx, ny, gain: before - [...nx, ...ny].reduce((n, g) => n + kin(g) + rot(g), 0) };
  };
  let dL = dLfull, r = apply(dL);
  for (let i = 0; i < 8 && r.gain < 0; i++) { dL *= 0.5; r = apply(dL); } // spin may not be handed on in a way that makes energy
  if (r.gain < 0) r = apply(0);
  const spread = (b: Glob[]) => b.map(g => { g.heat += r.gain * (g.mass / M); return g; });
  return [spread(r.nx), spread(r.ny)];
}

export interface Ambient { injected: number; lost: number }
/** The world acts on a piece: the driver feeds heat in, the medium drags motion and spin into heat (more
 *  on a small or light-for-its-size piece, which meets more medium for its mass), and the piece gives up
 *  some heat to the world. */
function ambient(g: Glob, round: number, S: Substrate, rnd: () => number, tally: Ambient): Glob {
  const out = copy(g), inj = S.inject(round, rnd) * g.mass; tally.injected += inj; out.heat += inj;
  const before = kin(out) + rot(out), d = S.drag * Math.min(3, (S.mediumDensity / g.density) ** (2 / 3) * g.mass ** (-1 / 3));
  out.vx *= 1 - d; out.vy *= 1 - d; out.spin *= 1 - d * 0.5;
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
  const root: Glob = { id: 'g0', round: 0, ball: 'b0', mass: 1, density: 1, viscosity: 0.5, vx: 0, vy: 0, spin: posit.spin0, heat: posit.heat0, held: 0, heatSeries: [] };
  const tally: Ambient = { injected: 0, lost: 0 }, steps: Step[] = [];
  let n = 1, nb = 1; const rounds: Glob[][] = [[root]];
  const settle = (ball: Glob[], round: number, r: () => number) => ball.map(g => ambient(g, round, S, r, tally));
  // Round 1: the first glob divides unevenly into the first two-piece ball.
  const r0 = rng(hash(`${seed}:glob:1:g0`)), ids: [string, string] = [`g${n++}`, `g${n++}`], b1 = `b${nb++}`;
  const first = divide(root, ids, 1, splitOf(r0, posit.skew, S), [b1, b1], tally);
  steps.push({ round: 1, kind: 'divide', globs: [root.id, ...ids], note: `g0 divided unevenly into ${ids[0]} and ${ids[1]}, one ball` });
  let ball = first.map(g => expand(g, S)); steps.push({ round: 1, kind: 'expand', globs: ids, note: 'both pieces drew in the medium and grew' });
  for (let k = 0; k < 3; k++) { const [a, b] = push(ball[0]!, ball[1]!, S); ball = [a, b]; }
  steps.push({ round: 1, kind: 'push', globs: ids, note: `${ids[0]} and ${ids[1]} pushed on each other three times` });
  let balls: Glob[][] = [settle(ball, 1, r0)]; rounds.push(balls.flat().map(copy));
  for (let round = 2; round <= ROUNDS; round++) {
    const next: Glob[][] = [];
    for (const ballOf of balls) {
      const bid = ballOf[0]!.ball, r = rng(hash(`${seed}:glob:${round}:${bid}`)), sp = splitOf(r, posit.skew, S), x = `b${nb++}`, y = `b${nb++}`;
      // The two-piece ball divides as ONE body: both pieces split along the same line, so the daughter
      // balls each inherit the two-piece structure and one daughter is the different half.
      const [p1, p2] = divide(ballOf[0]!, [`g${n++}`, `g${n++}`], round, sp, [x, y], tally), [q1, q2] = divide(ballOf[1]!, [`g${n++}`, `g${n++}`], round, sp, [x, y], tally);
      steps.push({ round, kind: 'divide', globs: [bid, x, y], note: `${bid} divided as one body into ${x} (${p1.id}, ${q1.id}) and ${y} (${p2.id}, ${q2.id}); ${x} took ${(sp.f * 100).toFixed(0)}% of the mass and ${sp.dVolume > 0 ? 'more' : 'less'} of the volume` });
      let X = [expand(p1, S), expand(q1, S)], Y = [expand(p2, S), expand(q2, S)];
      steps.push({ round, kind: 'expand', globs: [x, y], note: `${x} and ${y} drew in the medium and grew` });
      for (let k = 0; k < 3; k++) {
        const [a, b] = push(X[0]!, X[1]!, S), [c, d] = push(Y[0]!, Y[1]!, S); X = [a, b]; Y = [c, d];
        [X, Y] = pushBalls(X, Y, S);
      }
      steps.push({ round, kind: 'push', globs: [x, y], note: `inside each ball the two pieces pushed on each other, and ${x} and ${y} pushed on each other as whole bodies, three times` });
      X = settle(X, round, r); Y = settle(Y, round, r);
      steps.push({ round, kind: 'ambient', globs: [x, y], note: `the world fed, dragged and cooled ${x} and ${y}` });
      next.push(X, Y);
    }
    balls = next; rounds.push(balls.flat().map(copy));
  }
  const standing = balls.flat();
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
    // Milestone telos: the hidden telos always wants varied ground (different places for different lives). A posit that settles flat is revised like any failed guess.
    const land = landscapeOf(run), varied = groundVaried(run);
    guesses.push({ need: 'varied-ground', feature: 'ground classes', why: `${land.classes} of 4 density x viscosity classes occupied, density spread ${land.spread.toFixed(2)} (needs 3 classes and 0.15)`, met: varied });
    const failed = guesses.filter(g => !g.met).map(g => g.need);
    const score = guesses.filter(g => g.met).length;
    if (!best || score > best.guesses.filter(g => g.met).length) best = { run, posit, guesses };
    if (!failed.length) return { substrate: S, posit, rejected, settled: true, ...run, guesses };
    rejected.push({ posit, failed });
  }
  void mapped;
  return { substrate: S, posit: best!.posit, rejected, settled: false, ...best!.run, guesses: best!.guesses };
}
