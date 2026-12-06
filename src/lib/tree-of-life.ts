// Tree of life from a single common ancestor, simulated forward under a given environment, to find out which
// environments let complexity accumulate (eukaryote-grade cells, multicellularity, trophic depth, parasites,
// defended producers) and so what pressure a human-scale world must inherit to reward problem-solving.
// Independent of the other evolution modules; pure and deterministic from (env, seed). Engine posits, not planetary science.
// Cited constraints: Lane & Martin 2010 (energy per gene needs internalised respiration => oxygen + compartments),
// Margulis (endosymbiosis as merger), Ohno 1970 (duplication), MacArthur (niche bins), Holling (type II predation),
// Van Valen (Red Queen: parasites and predators open niches), Kauffman (diversity begets niches).
/** Per-lineage abundance every 4 epochs over the last 40% of a run (default off), for finding lagged structure. */
export const POPTRACE: { on: boolean; rows: Map<number, number[]> } = { on: false, rows: new Map() };
export interface TolEnv { light: number; vent: number; supply: number; patch: number; seasonAmp: number; seasonPeriod: number; seasonNoise: number; disturb: number; mu: number; hgt: number; esym: number; oxSink: number; disperse: number; kill?: 'pred' | 'par' | 'oxy'; }
export const ENV_RANGE: Record<Exclude<keyof TolEnv, 'kill'>, [number, number]> = {
  light: [0.3, 3], vent: [0.1, 2], supply: [0.2, 0.9], patch: [0, 1], seasonAmp: [0, 1], seasonPeriod: [20, 400], seasonNoise: [0, 1],
  disturb: [0, 0.15], mu: [0.07, 0.09], hgt: [0, 0.03], esym: [0, 0.02], oxSink: [0.0005, 0.02], disperse: [0.01, 0.3],
};
export const ENV_KEYS = Object.keys(ENV_RANGE) as (keyof TolEnv)[];
export const DEFAULT_ENV: TolEnv = { light: 1.2, vent: 0.8, supply: 0.5, patch: 0.5, seasonAmp: 0.3, seasonPeriod: 100, seasonNoise: 0.3, disturb: 0.03, mu: 0.05, hgt: 0.01, esym: 0.006, oxSink: 0.004, disperse: 0.08 };

/** `sizeSelect` (default 0, off): small bodies are removed at a rate `sizeSelect * exp(-effective size)` (grazing, sedimentation, filtering by things not modelled), as in the experiments that select yeast clusters for settling speed. */
/** `diffLimit` (default 0, off): a single cell's upkeep rises steeply with size past ~1.5 (surface to volume: a cell cannot feed a large interior by diffusion); a multicellular body, with internal transport, is spared in proportion to its multicellularity. */
/** `bigNiche` (default 0, off): a resource pool of `bigSupply` per patch that only large bodies (effective size past ~2.5) can use; shared among them only. */
export const TUNE = { genecost: 0.025, mcUptake: 0, mcCost: 1, bigNiche: 0, bigSupply: 0.6, diffLimit: 0, diffFrom: 1.5, sizeSelect: 0, facultative: 0, gape: 0, sex: 0, sexCost: 0.015 };
/** `sex` (default 0, off): eukaryotes (cmp > 0.5, a nucleus) carry a heritable propensity `sx` (starts 0, drifts by mutation); a daughter of a lineage with sx > 0 is a recombinant of it and a co-occurring eukaryote partner when one exists. Upkeep `sexCost * sx` (mate search, meiosis). Nothing says sex pays; selection decides. */
/** `gape` (default 0, off): prey past the big-body threshold (szE ~2.5) are shielded from attack by a fraction `gape` (too large to swallow) unless the attacker is itself big. */
/** `facultative` (default 0, off): a body-forming lineage is colonial only while the big-body pool pays more than the colony costs (fraction u of the time = sigmoid of that margin / facultative); otherwise it lives as single cells. Colony cost, diffusion relief and pool share all scale with u. */
const GRID = 8, S = GRID * GRID, B = 8, MAXSP = 90, EPS = 0.003;
const TRAITS: (keyof Omit<Tr, 'sx'>)[] = ['auto', 'chemo', 'het', 'pred', 'par', 'ox', 'cmp', 'mc', 'mot', 'def'];
interface Sp extends Tr { big: number; nf: number; mcE: number; ex: number; szE: number; id: number; parent: number; born: number; sym: number; depth: number; pop: Float32Array; w: Float32Array; alive: boolean; tot: number; kind: string }
export interface TolEvent { t: number; what: string; id: number; }
export interface TolResult {
  env: TolEnv; seed: number; epochs: number; score: number; parts: Record<string, number>; pressure: Record<string, number>;
  completedEpochs: number;
  /** Set when `inject` was used: the lineage's founding and final biomass (the founder and every descendant). */ injected?: { id: number; from: number; tot0: number; totEnd: number } | undefined;
  events: TolEvent[]; series: { t: number; rich: number; maxC: number; O: number; depth: number }[]; roster: Record<string, number | string>[];
  checkpoint?: TreeCheckpoint;
}

export interface TreeTraits { auto: number; chemo: number; het: number; pred: number; par: number; ox: number; cmp: number; mc: number; mot: number; def: number; size: number; niche: number; tOpt: number; tW: number; gl: number; sx?: number }
type Tr = TreeTraits;
export interface TreeCheckpointSpecies extends TreeTraits { big: number; nf: number; mcE: number; ex: number; szE: number; id: number; parent: number; born: number; sym: number; depth: number; pop: number[]; w: number[]; alive: boolean; tot: number; kind: string }
export interface TreeCheckpoint {
  version: 1;
  env: TolEnv;
  seed: number;
  epochs: number;
  keepRoster: boolean;
  inject?: { t: number; mc: number; empty?: boolean };
  tune: TreeTuning;
  currentEpoch: number;
  randomState: number;
  species: (TreeCheckpointSpecies | null)[];
  nextId: number;
  mark: string[];
  events: TolEvent[];
  field: number[];
  vmask: number[];
  bias: number[];
  detritus: number[];
  oxygen: number;
  noise: number;
  flow: [number, number][];
  series: TolResult['series'];
  richHist: number[];
  herbHist: number[];
  spec: number;
  specLate: number;
  predLoss: number;
  otherLoss: number;
  parBio: number;
  totBio: number;
  prodSum: number;
  prodN: number;
  injection: { id: number; from: number; tot0: number };
  popTraceOn: boolean;
  popTraceRows: [number, number[]][];
}
export type TreeTuning = typeof TUNE;
export interface TreeRunOptions {
  checkpointAt?: number;
  resumeFrom?: TreeCheckpoint;
  envOverrides?: Partial<TolEnv>;
  tuneOverrides?: Partial<TreeTuning>;
}

function mulberry(initialState: number) {
  let state = initialState | 0;
  return {
    next: () => { state = state + 0x6D2B79F5 | 0; let t = Math.imul(state ^ state >>> 15, 1 | state); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; },
    getState: () => state,
  };
}
const clamp = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const gauss = (r: () => number) => { let u = 0; for (let i = 0; i < 4; i++) u += r(); return (u - 2) * 1.732; };
const cOf = (s: Tr & { sym: number }) => 0.5 * s.gl + 2 * s.cmp + 2 * s.mc * Math.min(1, s.cmp / 0.4) + 1.5 * Math.min(s.sym, 3) + 0.25 * s.size;

export function runTree(env: TolEnv, seed: number, epochs = 2400, keepRoster = false, inject?: { t: number; mc: number; empty?: boolean }, options: TreeRunOptions = {}): TolResult {
  const resume = options.resumeFrom;
  if (resume) assertTreeCheckpoint(resume);
  const runEnv: TolEnv = resume ? { ...resume.env, ...options.envOverrides } : { ...env };
  const runSeed = resume?.seed ?? seed, runEpochs = resume?.epochs ?? epochs, runKeepRoster = resume?.keepRoster ?? keepRoster;
  const runInject = resume?.inject ?? inject;
  const tune: TreeTuning = { ...(resume?.tune ?? TUNE), ...options.tuneOverrides };
  const startEpoch = resume?.currentEpoch ?? 0;
  if (!Number.isInteger(runEpochs) || runEpochs < 1) throw new RangeError('epochs must be a positive integer');
  const stopAt = options.checkpointAt ?? runEpochs;
  if (!Number.isInteger(stopAt) || stopAt <= startEpoch || stopAt > runEpochs) throw new RangeError(`checkpointAt must be an integer after epoch ${startEpoch} and at or before ${runEpochs}`);
  const random = mulberry(resume?.randomState ?? runSeed * 7919 + 13);
  const r = random.next;
  let injId = resume?.injection.id ?? -1, injFrom = resume?.injection.from ?? -1, injTot0 = resume?.injection.tot0 ?? 0;
  const sp: (Sp | undefined)[] = resume ? resume.species.map(x => x ? { ...x, pop: new Float32Array(x.pop), w: new Float32Array(x.w) } : undefined) : [];
  const events: TolEvent[] = resume ? resume.events.map(event => ({ ...event })) : [];
  let nid = resume?.nextId ?? 0;
  const mark = new Set(resume?.mark ?? []);
  const ev = (t: number, what: string, id: number, once = true) => { if (once) { if (mark.has(what)) return; mark.add(what); } if (events.length < 120) events.push({ t, what, id }); };
  const weights = (s: Sp) => { s.nf = 0; for (const k of TRAITS) if (s[k] > 0.15) s.nf++; s.mcE = s.mc * Math.min(1, s.cmp / 0.4); s.ex = 1 + 0.5 * s.cmp + tune.mcUptake * s.mcE; s.szE = s.size + 2.2 * s.mcE; s.big = 1 / (1 + Math.exp(-(s.szE - 2.5) / 0.4)); let z = 0; for (let b = 0; b < B; b++) { const d = (s.niche - (b + 0.5) / B) / 0.14; s.w[b] = Math.exp(-d * d); z += s.w[b]!; } for (let b = 0; b < B; b++) s.w[b]! /= z; };
  const make = (tr: Tr, parent: number, t: number, sym: number, depth: number, kind: string): Sp | null => {
    let slot = sp.findIndex(x => !x || !x.alive);
    if (slot < 0) { if (sp.length < MAXSP) slot = sp.length; else { let lo = 0.05, li = -1; for (let i = 0; i < sp.length; i++) if (sp[i] && sp[i]!.tot < lo) { lo = sp[i]!.tot; li = i; } if (li < 0) return null; slot = li; } }
    const s: Sp = { ...tr, big: 0, nf: 0, mcE: 0, ex: 1, szE: 0, id: nid++, parent, born: t, sym, depth, pop: new Float32Array(S), w: new Float32Array(B), alive: true, tot: 0, kind };
    weights(s); sp[slot] = s; return s;
  };
  if (resume && options.tuneOverrides && Object.keys(options.tuneOverrides).length > 0) for (const x of sp) if (x) weights(x);
  if (!resume) {
    const luca: Tr = { auto: 0, chemo: 0.3, het: 0.6, pred: 0, par: 0, ox: 0, cmp: 0, mc: 0, mot: 0, def: 0, size: 0, niche: 0.5, tOpt: 0.5, tW: 0.45, gl: 1 };
    const first = make(luca, -1, 0, 0, 0, 'luca')!; for (let s = 0; s < S; s++) first.pop[s] = 0.3; first.tot = 0.3 * S;
  }
  // landscape: smooth field and vent mask, fixed by the seed
  const field = resume ? new Float32Array(resume.field) : new Float32Array(S);
  const vmask = resume ? new Float32Array(resume.vmask) : new Float32Array(S);
  const bias = resume ? new Float32Array(resume.bias) : new Float32Array(S);
  if (!resume) { const ph = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28]; for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) { const i = y * GRID + x; field[i] = 0.5 + 0.25 * Math.sin(x * 0.8 + ph[0]!) * Math.cos(y * 0.7 + ph[1]!) + 0.25 * Math.sin((x + y) * 0.5 + ph[2]!); vmask[i] = r() < 0.12 ? 1 : 0; bias[i] = Math.cos(x * 0.6 + ph[3]!) * 0.5 + (r() - 0.5) * 0.4; } }
  const nbr: number[][] = []; for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) nbr.push([y * GRID + (x + 1) % GRID, y * GRID + (x + GRID - 1) % GRID, ((y + 1) % GRID) * GRID + x, ((y + GRID - 1) % GRID) * GRID + x]);
  const D = resume ? new Float32Array(resume.detritus) : new Float32Array(S).fill(0.6); let O = resume?.oxygen ?? 0, noise = resume?.noise ?? 0;
  const flow = new Map<number, number>(resume?.flow); // predator*1000+prey -> energy transferred (rolling)
  const series: TolResult['series'] = resume ? resume.series.map(row => ({ ...row })) : [];
  const richHist = resume ? [...resume.richHist] : []; const herbHist = resume ? [...resume.herbHist] : [];
  let spec = resume?.spec ?? 0, specLate = resume?.specLate ?? 0, predLoss = resume?.predLoss ?? 0, otherLoss = resume?.otherLoss ?? 0, parBio = resume?.parBio ?? 0, totBio = resume?.totBio ?? 0, prodSum = resume?.prodSum ?? 0, prodN = resume?.prodN ?? 0;
  let currentEpoch = resume?.currentEpoch ?? 0;
  const popTraceOn = resume?.popTraceOn ?? POPTRACE.on;
  const popTraceRows = new Map<number, number[]>(resume ? resume.popTraceRows.map(([id, values]) => [id, [...values]]) : [...POPTRACE.rows].map(([id, values]) => [id, [...values]]));
  const disp = new Float32Array(S), demand = new Float32Array(3 * B), supplyC = new Float32Array(3 * B);
  const scratch: number[] = [], act: number[] = [], eIn = new Float32Array(MAXSP), mortA = new Float32Array(MAXSP), gainA = new Float32Array(MAXSP);

  for (let t = startEpoch + 1; t <= stopAt; t++) {
    noise = noise * 0.9 + gauss(r) * 0.3 * runEnv.seasonNoise;
    const season = (1 - runEnv.seasonNoise) * Math.sin(2 * Math.PI * t / runEnv.seasonPeriod) + noise; // cue and outcome share this
    let autoProd = 0, aerobUse = 0;
    const lateStart = t > runEpochs * 0.66;
    for (let s = 0; s < S; s++) {
      act.length = 0; for (let i = 0; i < sp.length; i++) { const x = sp[i]; if (x && x.alive && x.pop[s]! > 1e-4) act.push(i); }
      if (!act.length) continue;
      const T = 0.5 + bias[s]! * runEnv.patch * 0.3 + runEnv.seasonAmp * 0.4 * season;
      const lt = Math.max(0, runEnv.light * (1 + runEnv.patch * (field[s]! - 0.5) * 2)) * (0.75 + 0.25 * Math.cos(2 * Math.PI * t / runEnv.seasonPeriod));
      const vt = runEnv.vent * (vmask[s] ? 4 : 0.15 * (1 - runEnv.patch * 0.8));
      const soup = 0.02 * Math.exp(-t / 500);
      // supply per channel per niche bin
      for (let b = 0; b < B; b++) { supplyC[b] = lt / B; supplyC[B + b] = vt / B; supplyC[2 * B + b] = (D[s]! * 0.15 + soup) / B; }
      demand.fill(0); let dBig = 0; if (tune.bigNiche) for (const i of act) { const x = sp[i]!; dBig += x.big * x.pop[s]!; }
      const aer = 1 + 1.2 * O;
      for (const i of act) { const x = sp[i]!, p = x.pop[s]!; const ex = x.ex; for (let b = 0; b < B; b++) { const w = x.w[b]! * p; demand[b] += x.auto * ex * w; demand[B + b] += x.chemo * w; demand[2 * B + b] += x.het * (1 + 1.4 * x.ox * O * (1 + x.cmp)) * w; } }
      for (const i of act) {
        const x = sp[i]!; let e = 0; const ex = x.ex;
        for (let b = 0; b < B; b++) { const w = x.w[b]!; e += x.auto * ex * w * supplyC[b]! / (demand[b]! + 0.05) + x.chemo * w * supplyC[B + b]! / (demand[B + b]! + 0.05) + x.het * (1 + 1.4 * x.ox * O * (1 + x.cmp)) * w * supplyC[2 * B + b]! / (demand[2 * B + b]! + 0.05); }
        // functions beyond what the genome pays for are inefficient
        let u = 1; if (tune.facultative && x.mcE > 0.05) { const gain = tune.bigNiche * x.big * tune.bigSupply / (dBig + 0.05), price = tune.mcCost * 0.02 * x.mcE * (1 + x.size * 0.2); u = 1 / (1 + Math.exp(-(gain - price) / tune.facultative)); }
        if (tune.bigNiche) e += tune.bigNiche * x.big * u * tune.bigSupply / (dBig + 0.05);
        const over = Math.max(0, x.nf - (x.gl + 1.5)) * 0.12;
        const tf = Math.exp(-(((T - x.tOpt) / x.tW) ** 2));
        const epg = Math.min(0.9, 1.1 * x.cmp * x.ox * O);
        const mcE = x.mcE * u;
        const cost = 0.02 + tune.genecost * x.gl * x.gl * (1 - epg) + 0.006 * x.size + 0.02 * x.mot + 0.025 * x.def + tune.mcCost * 0.02 * mcE * (1 + x.size * 0.2) + tune.diffLimit * Math.max(0, x.size - tune.diffFrom) ** 2 * (1 - Math.min(1, mcE)) + tune.sizeSelect * Math.exp(-x.szE) + tune.sexCost * (x.sx ?? 0) + 0.01 * x.cmp + 0.015 * x.pred * (1 + 0.1 * x.size) + 0.015 * x.par + over;
        const tox = 0.06 * O * (1 - Math.min(1, x.ox * 1.4)) * (x.cmp > 0.3 ? 0.6 : 1);
        eIn[i] = Math.min(1.2, e * tf * 0.9); mortA[i] = cost + tox + 0.01; gainA[i] = 0;
        if (x.auto > 0.05) { autoProd += x.auto * ex * x.pop[s]! * eIn[i]!; }
        if (x.ox > 0.2) aerobUse += x.ox * x.pop[s]!;
        if (lateStart) { prodSum += eIn[i]! * x.pop[s]!; }
      }
      // predation and parasitism (Holling II), prey lost, predator gains
      for (const i of act) {
        const x = sp[i]!; if (x.pred < 0.04 && x.par < 0.04) continue;
        const sz = x.szE;
        let tot = 0; const a = scratch; a.length = act.length;
        for (let k = 0; k < act.length; k++) { if (act[k] === i) continue; const y = sp[act[k]!]!; const ys = y.szE;
          a[k] = 0;
          const dp = (sz - ys - 1.5) / 1.4, dq = (sz - ys + 3) / 1.6; if (x.pred > x.par && sz - ys < 0.7) continue; const wd = (1 - 0.85 * y.def) * (1 - tune.gape * y.big * (1 - x.big));
          a[k] = (x.pred * (0.5 + 0.8 * x.mot) * 2.2 * Math.exp(-dp * dp) + x.par * 0.5 * Math.exp(-dq * dq)) * wd * y.pop[s]!; tot += a[k]!; }
        if (tot <= 1e-6) continue;
        const f = Math.min(0.6, tot / (1 + 2.5 * tot)); // per-capita intake
        const conv = 0.28 + 0.12 * x.ox * O;
        for (let k = 0; k < act.length; k++) { if (!a[k]) continue; const j = act[k]!, y = sp[j]!; const take = f * x.pop[s]! * a[k]! / tot; const frac = Math.min(0.5, take / Math.max(1e-6, y.pop[s]!)); const hostK = x.par > x.pred ? 0.3 : 1;
          y.pop[s] = y.pop[s]! * (1 - frac * hostK); D[s]! += take * 0.3 * hostK; gainA[i]! += conv * take * (x.par > x.pred ? 2 : 1) / Math.max(1e-6, x.pop[s]!); predLoss += take * hostK;
          if (lateStart) { const key = i * 1000 + j; flow.set(key, (flow.get(key) ?? 0) + take); } }
      }
      // grow, die, recycle
      for (const i of act) {
        const x = sp[i]!, p = x.pop[s]!; const g = eIn[i]! + gainA[i]! - mortA[i]!; const np = Math.max(0, p * (1 + clamp(g, -0.6, 0.5)));
        if (g < 0) { D[s]! += p * -g * 0.5 * runEnv.supply; }
        otherLoss += p * mortA[i]!;
        x.pop[s] = np < 2e-4 ? 0 : Math.min(np, 8);
      }
      D[s] = D[s]! * 0.97 + 0.0; if (D[s]! > 3) D[s] = 3;
    }
    // oxygen: production minus sink and aerobic use
    O = clamp(O + 0.0016 * autoProd / S * 8 - runEnv.oxSink * O * 3 - 0.0004 * aerobUse / S * O, 0, 1);
    if (runEnv.kill === 'oxy') O = 0;
    // dispersal, bookkeeping
    for (const x of sp) { if (!x || !x.alive) continue; const m = Math.min(0.45, runEnv.disperse * (0.2 + x.mot)); let tot = 0;
      if (m > 0.001) { const nxt = disp; nxt.fill(0); for (let s = 0; s < S; s++) { const p = x.pop[s]!; if (!p) continue; nxt[s]! += p * (1 - m); for (const n of nbr[s]!) nxt[n]! += p * m / 4; } x.pop.set(nxt); }
      for (let s = 0; s < S; s++) tot += x.pop[s]!; x.tot = tot; if (tot < EPS) { x.alive = false; x.tot = 0; x.pop.fill(0); } }
    // disturbance
    if (r() < runEnv.disturb) { const c = (r() * S) | 0; const hit = [c, ...nbr[c]!]; for (const s of hit) for (const x of sp) if (x && x.alive) x.pop[s] = x.pop[s]! * 0.05; }
    if (runInject && t === runInject.t) { // one mutant of the most abundant eukaryote, with the given multicellularity, founded as any mutant is (probe, default off)
      let best: Sp | undefined; for (const x of sp) if (x && x.alive && x.cmp > 0.4 && (!best || x.tot > best.tot)) best = x;
      if (best) { let nic = best.niche; if (runInject.empty) { let lo = 1e9; for (let k = 0; k <= 20; k++) { const v = 0.04 + k * 0.046; let crowd = 0; for (const y of sp) if (y && y.alive) crowd += y.tot * Math.exp(-(((y.niche - v) / 0.14) ** 2)); if (crowd < lo) { lo = crowd; nic = v; } } } // the least-occupied niche (probe)
      const tr: Tr = { auto: best.auto, chemo: best.chemo, het: best.het, pred: best.pred, par: best.par, ox: best.ox, cmp: best.cmp, mc: runInject.mc < 0 ? best.mc : runInject.mc, mot: best.mot, def: best.def, size: best.size, niche: nic, tOpt: best.tOpt, tW: best.tW, gl: best.gl }; let bs = 0, bp = 0; for (let s = 0; s < S; s++) if (best.pop[s]! > bp) { bp = best.pop[s]!; bs = s; }
        const d = make(tr, best.id, t, best.sym, best.depth + 1, 'inj'); if (d) { let fp = 0; for (let q = 0; q < S; q++) { const sh = best.pop[q]! * 0.03; d.pop[q] = sh; best.pop[q] = best.pop[q]! - sh * 0.5; fp += sh; } d.tot = fp; injId = d.id; injFrom = best.id; injTot0 = fp; void bs; } } }
    // mutation: daughters
    for (let i = 0; i < sp.length; i++) { const x = sp[i]; if (!x || !x.alive) continue; if (r() > runEnv.mu * Math.min(x.tot, 12) / 12 * 0.3) continue; let kindSex = false;
      const tr: Tr = { auto: x.auto, chemo: x.chemo, het: x.het, pred: x.pred, par: x.par, ox: x.ox, cmp: x.cmp, mc: x.mc, mot: x.mot, def: x.def, size: x.size, niche: x.niche, tOpt: x.tOpt, tW: x.tW, gl: x.gl };
      for (const k of TRAITS) if (r() < 0.3) tr[k] = clamp(tr[k] + gauss(r) * (r() < 0.06 ? 0.4 : 0.1));
      if (r() < 0.3) tr.size = clamp(tr.size + gauss(r) * 0.5, 0, 10); if (r() < 0.4) tr.niche = clamp(tr.niche + gauss(r) * 0.12); if (r() < 0.3) tr.tOpt = clamp(tr.tOpt + gauss(r) * 0.1); if (r() < 0.2) tr.tW = clamp(tr.tW + gauss(r) * 0.08, 0.1, 0.7);
      if (r() < 0.15) tr.gl = clamp(tr.gl + (r() < 0.65 ? 0.4 : -0.3), 0.5, 7);
      if (tune.sex && x.cmp > 0.5) {
        tr.sx = clamp((x.sx ?? 0) + (r() < 0.15 ? Math.abs(gauss(r)) * 0.25 - (r() < 0.3 ? 0.15 : 0) : 0));
        if (r() < tr.sx) { const mates = sp.filter(y => y && y.alive && y !== x && y.cmp > 0.5 && Math.abs(y.niche - x.niche) < 0.2 && y.pop.some((v, q) => v > 0.1 && x.pop[q]! > 0.1)); const m = mates.length ? mates[(r() * mates.length) | 0]! : null; if (m) { const mix = tr as unknown as Record<string, number>, mm = m as unknown as Record<string, number>; for (const k of [...TRAITS, 'size', 'niche', 'tOpt', 'tW', 'gl'] as string[]) if (r() < 0.5) mix[k] = mm[k]!; kindSex = true; } }
      }
      if (runEnv.kill === 'pred') tr.pred = 0; if (runEnv.kill === 'par') tr.par = 0;
      if (tr.mc > 0.2 && tr.cmp < 0.3) tr.mc = 0.2; // multicellular coordination needs compartments
      let bs = 0, bp = 0; for (let s = 0; s < S; s++) if (x.pop[s]! > bp) { bp = x.pop[s]!; bs = s; }
      const d = make(tr, x.id, t, x.sym, x.depth + 1, kindSex ? 'sex' : 'mut'); if (!d) continue; const fp = Math.max(0.03, bp * 0.03); d.pop[bs] = fp; d.tot = fp; x.pop[bs] = x.pop[bs]! - fp * 0.5; spec++; if (lateStart) specLate++;
      if (d.auto > 0.4 && !mark.has('auto')) ev(t, 'photosynthesis', d.id); if (d.pred > 0.4) ev(t, 'predator', d.id); if (d.par > 0.4) ev(t, 'parasite', d.id); if (d.mc > 0.4 && d.cmp > 0.4) ev(t, 'multicellular', d.id); if (d.size > 3 && d.mot > 0.4) ev(t, 'large motile', d.id); }
    // horizontal transfer: a trait copied between neighbours in a site
    if (r() < runEnv.hgt * 10) { const s = (r() * S) | 0; const here = sp.filter(x => x && x.alive && x.pop[s]! > 0.1); if (here.length > 1) { const a = here[(r() * here.length) | 0]!, b = here[(r() * here.length) | 0]!; if (a !== b) { const k = TRAITS[(r() * TRAITS.length) | 0]!; if (b[k] > a[k] + 0.2) { const tr: Tr = { ...a }; tr[k] = b[k]; const d = make(tr, a.id, t, a.sym, a.depth + 1, 'hgt'); if (d) { d.pop[s] = 0.05; d.tot = 0.05; ev(t, 'transfer', d.id); } } } } }
    // endosymbiosis: a host swallows a respirer or a photosynthesiser and keeps it
    if (r() < runEnv.esym * 10) { const s = (r() * S) | 0; const hosts = sp.filter(x => x && x.alive && x.pop[s]! > 0.15 && x.het > 0.4 && x.cmp < 0.95 && x.sym < 3);
      const guests = sp.filter(x => x && x.alive && x.pop[s]! > 0.15 && ((x.ox > 0.5 && O > 0.1) || x.auto > 0.5) && x.cmp < 0.4);
      if (hosts.length && guests.length) { const h = hosts[(r() * hosts.length) | 0]!, g = guests[(r() * guests.length) | 0]!; if (h !== g) {
        const tr: Tr = { ...h, ox: Math.max(h.ox, g.ox * 0.9), auto: Math.max(h.auto, g.auto * 0.9), cmp: clamp(h.cmp + 0.45), gl: clamp(h.gl + 0.8, 0.5, 7), size: Math.max(h.size, g.size) + 0.8 };
        const m = make(tr, h.id, t, h.sym + g.sym + 1, h.depth + 1, 'sym'); if (m) { m.pop[s] = 0.08; m.tot = 0.08; ev(t, g.auto > 0.5 && g.auto >= g.ox ? 'plastid' : 'mitochondrion', m.id); ev(t, 'endosymbiosis', m.id); } } } }
    if (O > 0.1) ev(t, 'oxygen rise', -1);
    if (t % 60 === 0 || t === runEpochs) {
      let rich = 0, maxC = 0; for (const x of sp) if (x && x.alive && x.tot > 0.5) { rich++; maxC = Math.max(maxC, cOf(x)); }
      series.push({ t, rich, maxC: +maxC.toFixed(2), O: +O.toFixed(3), depth: 0 }); richHist.push(rich);
    }
    if (popTraceOn && t > runEpochs * 0.6 && t % 4 === 0) for (const x of sp) if (x && x.alive && x.tot > 0.5) { const a = popTraceRows.get(x.id) ?? popTraceRows.set(x.id, []).get(x.id)!; a.push(+x.tot.toFixed(3)); }
    if (lateStart) { let h = 0; for (const x of sp) if (x && x.alive && x.pred < 0.1 && x.par < 0.1 && x.het > 0.2 && x.auto < 0.2) h += x.tot; herbHist.push(h); }
    if (t > runEpochs * 0.8) { for (const x of sp) if (x && x.alive) { totBio += x.tot; if (x.par > x.pred && x.par > 0.3) parBio += x.tot; } }
    currentEpoch = t;
  }
  // trophic level from rolling flows
  const live = sp.filter(x => x && x.alive && x.tot > 0.3) as Sp[]; const tl = new Map<number, number>(); const idx = new Map<number, number>(); sp.forEach((x, i) => { if (x) idx.set(i, i); });
  const inflow = new Map<number, [number, number][]>(); for (const [k, v] of flow) { const i = Math.floor(k / 1000), j = k % 1000; (inflow.get(i) ?? inflow.set(i, []).get(i)!).push([j, v]); }
  { const ord = sp.map((x, i) => i).filter(i => sp[i] && sp[i]!.alive).sort((a, b) => sp[a]!.szE - sp[b]!.szE);
    for (const i of ord) { const x = sp[i]!; const fl = (inflow.get(i) ?? []).filter(([j]) => sp[j] && sp[j]!.alive && sp[j]!.szE < x.szE); let z = 0, a = 0; for (const [j, v] of fl) { z += v; a += v * (tl.get(j) ?? 1); }
      tl.set(i, z > 0.5 * Math.max(0.2, x.tot) * 0.02 ? 1 + a / z : 1 + (x.het > x.auto + x.chemo ? 0.4 : 0)); } }
  let depth = 1; for (const x of live) depth = Math.max(depth, tl.get(sp.indexOf(x)) ?? 1);
  const maxC = live.reduce((m, x) => Math.max(m, cOf(x)), 0);
  const euk = live.filter(x => x.cmp > 0.5).length, mcN = live.filter(x => x.mc > 0.4 && x.cmp > 0.4).length, symN = live.filter(x => x.sym >= 1).length;
  const predN = live.filter(x => x.pred > 0.15).length, parN = live.filter(x => x.par > 0.3).length, defN = live.filter(x => x.def > 0.3 && (x.auto > 0.3 || x.chemo > 0.3)).length;
  const half = Math.max(...richHist, 1) * 0.5; const late = richHist.slice(Math.floor(richHist.length * 0.66)); const persist = late.length ? late.filter(v => v >= half).length / late.length : 0;
  let sh = 0, tz = 0; for (const x of live) tz += x.tot; for (const x of live) { const q = x.tot / tz; if (q > 0) sh -= q * Math.log(q); }
  const mean = herbHist.length ? herbHist.reduce((a, b) => a + b, 0) / herbHist.length : 0; const sd = herbHist.length ? Math.sqrt(herbHist.reduce((a, b) => a + (b - mean) ** 2, 0) / herbHist.length) : 0;
  const parts = { maxC: +maxC.toFixed(2), rich: live.length, shannon: +sh.toFixed(2), depth: +depth.toFixed(2), euk, multi: mcN, symb: symN, preds: predN, paras: parN, defended: defN, O: +O.toFixed(3), persist: +persist.toFixed(2) };
  const score = 0.3 * Math.tanh(maxC / 6) + 0.15 * Math.tanh(live.length / 30) + 0.15 * Math.tanh((depth - 1) / 1.5) + 0.15 * persist + 0.1 * Math.tanh(euk / 4) + 0.05 * Math.tanh(mcN / 3) + 0.05 * Math.tanh(parN / 3) + 0.05 * Math.tanh(defN / 3);
  const pressure = {
    productivity: +(prodSum / Math.max(1, runEpochs * 0.34) / S).toFixed(3), predationShare: +(predLoss / Math.max(1e-9, predLoss + otherLoss)).toFixed(3), parasiteLoad: +(parBio / Math.max(1e-9, totBio)).toFixed(3),
    cycleCV: +(mean ? sd / mean : 0).toFixed(3), novelty: +(specLate / Math.max(1, runEpochs * 0.34) * 100).toFixed(2), seasonAmp: runEnv.seasonAmp, seasonPredictability: +(1 - runEnv.seasonNoise).toFixed(2), patchiness: runEnv.patch, disturbance: runEnv.disturb,
  };
  const roster = runKeepRoster ? live.sort((a, b) => b.tot - a.tot).slice(0, 40).map(x => ({ id: x.id, parent: x.parent, born: x.born, kind: x.kind, depth: x.depth, sym: x.sym, sx: +(x.sx ?? 0).toFixed(2), pop: +x.tot.toFixed(2), tl: +(tl.get(sp.indexOf(x)) ?? 1).toFixed(2), C: +cOf(x).toFixed(2),
    auto: +x.auto.toFixed(2), chemo: +x.chemo.toFixed(2), het: +x.het.toFixed(2), pred: +x.pred.toFixed(2), par: +x.par.toFixed(2), ox: +x.ox.toFixed(2), cmp: +x.cmp.toFixed(2), mc: +x.mc.toFixed(2), mot: +x.mot.toFixed(2), def: +x.def.toFixed(2), size: +x.size.toFixed(1), gl: +x.gl.toFixed(1) })) : [];
  let injected: TolResult['injected']; if (injId >= 0) { const kin = new Set([injId]); let grew = true; while (grew) { grew = false; for (const x of sp) if (x && !kin.has(x.id) && kin.has(x.parent)) { kin.add(x.id); grew = true; } } let tot = 0; for (const x of sp) if (x && x.alive && kin.has(x.id)) tot += x.tot; injected = { id: injId, from: injFrom, tot0: injTot0, totEnd: tot }; }
  POPTRACE.rows.clear(); for (const [id, values] of popTraceRows) POPTRACE.rows.set(id, [...values]);
  const checkpoint = options.checkpointAt === undefined ? undefined : {
    version: 1 as const, env: { ...runEnv }, seed: runSeed, epochs: runEpochs, keepRoster: runKeepRoster, ...(runInject ? { inject: { ...runInject } } : {}),
    tune: { ...tune }, currentEpoch, randomState: random.getState(),
    species: sp.map(x => x ? { ...x, pop: Array.from(x.pop), w: Array.from(x.w) } : null), nextId: nid, mark: [...mark], events: events.map(event => ({ ...event })),
    field: Array.from(field), vmask: Array.from(vmask), bias: Array.from(bias), detritus: Array.from(D), oxygen: O, noise, flow: [...flow],
    series: series.map(row => ({ ...row })), richHist: [...richHist], herbHist: [...herbHist], spec, specLate, predLoss, otherLoss, parBio, totBio, prodSum, prodN,
    injection: { id: injId, from: injFrom, tot0: injTot0 }, popTraceOn, popTraceRows: [...popTraceRows].map(([id, values]) => [id, [...values]] as [number, number[]]),
  };
  return { env: runEnv, seed: runSeed, epochs: runEpochs, completedEpochs: currentEpoch, score: +score.toFixed(4), parts, pressure, events, series, roster, injected, ...(checkpoint ? { checkpoint } : {}) };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isNumberArray = (value: unknown, length?: number): value is number[] => Array.isArray(value) && (length === undefined || value.length === length) && value.every(item => typeof item === 'number' && Number.isFinite(item));

function assertTreeCheckpoint(value: unknown): asserts value is TreeCheckpoint {
  const invalid = (reason: string): never => { throw new Error(`Invalid tree checkpoint: ${reason}`); };
  if (!isRecord(value)) return invalid('expected an object');
  const record = value;
  if (record['version'] !== 1) invalid('unsupported schema version');
  if (!Number.isInteger(record['seed']) || !Number.isInteger(record['epochs']) || !Number.isInteger(record['currentEpoch']) || Number(record['epochs']) < 1 || Number(record['currentEpoch']) < 0 || Number(record['currentEpoch']) > Number(record['epochs'])) invalid('invalid seed or epoch range');
  if (typeof record['keepRoster'] !== 'boolean' || !Number.isInteger(record['randomState']) || !Number.isInteger(record['nextId']) || Number(record['nextId']) < 1) invalid('invalid run metadata');
  const env = record['env'];
  if (!isRecord(env)) return invalid('invalid environment');
  if (!ENV_KEYS.every(key => typeof env[key] === 'number' && Number.isFinite(env[key]))) invalid('invalid environment');
  if ('kill' in env && env['kill'] !== undefined && env['kill'] !== 'pred' && env['kill'] !== 'par' && env['kill'] !== 'oxy') invalid('invalid environment kill mode');
  const tune = record['tune'];
  if (!isRecord(tune)) return invalid('invalid tuning configuration');
  if (!Object.keys(TUNE).every(key => typeof tune[key] === 'number' && Number.isFinite(tune[key]))) invalid('invalid tuning configuration');
  const injection = record['inject'];
  if (injection !== undefined && (!isRecord(injection) || typeof injection['t'] !== 'number' || !Number.isFinite(injection['t']) || typeof injection['mc'] !== 'number' || !Number.isFinite(injection['mc']) || (injection['empty'] !== undefined && typeof injection['empty'] !== 'boolean'))) invalid('invalid injection configuration');
  const species = record['species'];
  if (!Array.isArray(species) || species.length > MAXSP) return invalid('invalid species collection');
  for (const item of species) {
    if (item === null) continue;
    if (!isRecord(item)) return invalid('invalid species state');
    if (typeof item['alive'] !== 'boolean' || typeof item['kind'] !== 'string' || !isNumberArray(item['pop'], S) || !isNumberArray(item['w'], B)) invalid('invalid species state');
    const numericKeys = ['auto', 'chemo', 'het', 'pred', 'par', 'ox', 'cmp', 'mc', 'mot', 'def', 'size', 'niche', 'tOpt', 'tW', 'gl', 'big', 'nf', 'mcE', 'ex', 'szE', 'id', 'parent', 'born', 'sym', 'depth', 'tot'];
    if (!numericKeys.every(key => typeof item[key] === 'number' && Number.isFinite(item[key])) || (item['sx'] !== undefined && (typeof item['sx'] !== 'number' || !Number.isFinite(item['sx'])))) invalid('invalid species traits');
  }
  if (!isNumberArray(record['field'], S) || !isNumberArray(record['vmask'], S) || !isNumberArray(record['bias'], S) || !isNumberArray(record['detritus'], S)) invalid('invalid environment arrays');
  if (typeof record['oxygen'] !== 'number' || !Number.isFinite(record['oxygen']) || typeof record['noise'] !== 'number' || !Number.isFinite(record['noise'])) invalid('invalid environment state');
  const mark = record['mark'], events = record['events'], series = record['series'];
  if (!Array.isArray(mark) || !Array.isArray(events) || !Array.isArray(series) || !isNumberArray(record['richHist']) || !isNumberArray(record['herbHist'])) return invalid('invalid accumulated history');
  if (!mark.every(item => typeof item === 'string')) invalid('invalid accumulated history');
  const flow = record['flow'];
  if (!Array.isArray(flow)) return invalid('invalid trophic-flow state');
  if (!flow.every(item => Array.isArray(item) && item.length === 2 && item.every(part => typeof part === 'number' && Number.isFinite(part)))) invalid('invalid trophic-flow state');
  if (!events.every(item => isRecord(item) && Number.isInteger(item['t']) && typeof item['what'] === 'string' && Number.isInteger(item['id']))) invalid('invalid events');
  if (!series.every(item => isRecord(item) && ['t', 'rich', 'maxC', 'O', 'depth'].every(key => typeof item[key] === 'number' && Number.isFinite(item[key])))) invalid('invalid summary series');
  const counters = ['spec', 'specLate', 'predLoss', 'otherLoss', 'parBio', 'totBio', 'prodSum', 'prodN'];
  if (!counters.every(key => typeof record[key] === 'number' && Number.isFinite(record[key]))) invalid('invalid simulation counters');
  const injectionState = record['injection'];
  if (!isRecord(injectionState)) return invalid('invalid injection state');
  if (!Number.isInteger(injectionState['id']) || !Number.isInteger(injectionState['from']) || typeof injectionState['tot0'] !== 'number' || !Number.isFinite(injectionState['tot0'])) invalid('invalid injection state');
  const popTraceRows = record['popTraceRows'];
  if (typeof record['popTraceOn'] !== 'boolean' || !Array.isArray(popTraceRows) || !popTraceRows.every(item => Array.isArray(item) && item.length === 2 && Number.isInteger(item[0]) && isNumberArray(item[1]))) invalid('invalid population trace');
}

export function serializeTreeCheckpoint(checkpoint: TreeCheckpoint): string {
  assertTreeCheckpoint(checkpoint);
  return JSON.stringify(checkpoint);
}

export function parseTreeCheckpoint(serialized: string): TreeCheckpoint {
  const value: unknown = JSON.parse(serialized);
  assertTreeCheckpoint(value);
  return value;
}

export function resumeTree(checkpoint: TreeCheckpoint, overrides: Omit<TreeRunOptions, 'resumeFrom'> = {}): TolResult {
  assertTreeCheckpoint(checkpoint);
  return runTree(checkpoint.env, checkpoint.seed, checkpoint.epochs, checkpoint.keepRoster, checkpoint.inject, { ...overrides, resumeFrom: checkpoint });
}
