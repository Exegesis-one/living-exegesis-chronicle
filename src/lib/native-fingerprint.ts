// A world's informational fingerprint, read off the finished record and never stored (IAS framework, Living Exegesis).
// It asks what the world makes worth predicting, not how big the town got: which prediction problems recur and how often they fail,
// where and when the evidence is, what a wrong guess costs, what a right one lets people do, how long what was learned stays good,
// and how fast the ground moves under it. Every field is a proxy read from what people recorded (expectations, ledgers, ecology, keeps);
// none is assigned, none changes a world. `how` on each field says exactly what was read.
import type { NativeCivilization } from './native-civilization';
import { FIRM, FIRM_N } from './native-expect';

/** The kinds of thing a person comes to expect, by the outcome of the expectation (the part after '>'). */
export const PROBLEMS = ['see', 'food', 'fed', 'harm', 'alike', 'wrong', 'other'] as const;
export type Problem = typeof PROBLEMS[number];
export interface Fingerprint {
  seed: number; ticks: number; people: number; sites: number;
  /** For each kind of prediction problem: its share of all occasions, and how often the expectation failed. */
  problems: Record<Problem, { share: number; miss: number }>;
  /** Evenness of evidence across places (1 = every place observed equally, 0 = one place holds it all). */
  where: number;
  /** Burstiness of evidence over the world's life (0 = steady; higher = evidence comes in clumps), and the share that came in the last quarter. */
  when: { burst: number; late: number };
  /** What wrong guesses cost: thirst, illness and hurt per person per 1000 ticks, and the share of firm expectations that were later broken. */
  cost: { hurt: number; broken: number };
  /** What right guesses let people do: distinct ways of getting a living and water, crafts per person, and how many kinds of thing were kept. */
  acts: { ways: number; crafts: number; kept: number };
  /** How long what was learned stays good: median nominal life of a keeping (in ticks of the world's span), and the share of firm expectations not refreshed in the last quarter. */
  half: { keep: number; stale: number };
  /** How fast the ground moves: wildfires per site per 10k ticks, mean depletion by gathering and hunting, share of high-count expectations that still missed often. */
  drift: { fire: number; deplete: number; churn: number };
}

const classOf = (outcome: string): Problem => (PROBLEMS as readonly string[]).includes(outcome.split(':')[0]!) ? outcome.split(':')[0] as Problem : 'other';
const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };
const r3 = (x: number) => Math.round(x * 1e3) / 1e3;

export function fingerprintOf(w: NativeCivilization): Fingerprint {
  const T = Math.max(1, w.ticks), living = w.people.filter(p => p.diedAt === undefined || p.diedAt > 0), n = Math.max(1, living.length);
  const occ = Object.fromEntries(PROBLEMS.map(k => [k, { n: 0, miss: 0 }])) as Record<Problem, { n: number; miss: number }>;
  let total = 0, firm = 0, broken = 0, stale = 0, hiN = 0, hiMiss = 0;
  for (const p of w.people) for (const [k, e] of Object.entries(p.expect ?? {})) {
    const o = occ[classOf(k.split('>')[1] ?? '')]; o.n += e.n; o.miss += e.miss; total += e.n;
    if (e.s >= FIRM && e.n >= FIRM_N) { firm++; if (e.miss > 0) broken++; if (e.last < T * 0.75) stale++; }
    if (e.n >= 20) { hiN++; if (e.miss / e.n > 0.2) hiMiss++; }
  }
  const problems = Object.fromEntries(PROBLEMS.map(k => [k, { share: r3(occ[k].n / Math.max(1, total)), miss: r3(occ[k].miss / Math.max(1, occ[k].n)) }])) as Fingerprint['problems'];

  // where: how evenly the sightings of things are spread over places
  const bySite: Record<string, number> = {};
  for (const p of w.people) for (const s of Object.values(p.ledger ?? {})) for (const [site, c] of Object.entries(s.at)) bySite[site] = (bySite[site] ?? 0) + c;
  const cs = Object.values(bySite), sum = cs.reduce((a, b) => a + b, 0) || 1, H = -cs.reduce((a, c) => a + (c / sum) * Math.log(c / sum || 1), 0);
  const where = cs.length > 1 ? H / Math.log(cs.length) : 0;

  // when: the life events that carry evidence, in 16 equal slices of the world's life
  const bins = new Array(16).fill(0); let late = 0, ev = 0;
  for (const e of w.lifeEvents ?? []) { if (!['recall', 'witness', 'wound', 'anticipate', 'warn', 'craft'].includes(e.kind)) continue; bins[Math.min(15, Math.floor(e.tick / T * 16))]++; ev++; if (e.tick >= T * 0.75) late++; }
  const mean = ev / 16, sd = Math.sqrt(bins.reduce((a, b) => a + (b - mean) ** 2, 0) / 16);

  const eco = w.eco, st = eco?.stats, hurt = st ? (st.thirst + st.ill + st.hurts) / n / (T / 1000) : 0;
  const siteEco = Object.values(eco?.sites ?? {}), ns = Math.max(1, siteEco.length);
  const ways = new Set(siteEco.flatMap(s => s.access.map(a => a.kind))).size;
  const crafts = (w.lifeEvents ?? []).filter(e => e.kind === 'craft').length / n;
  const keeps = w.keeps ?? [], kept = new Set(keeps.map(k => `${k.medium}:${k.content}`)).size;
  const fires = siteEco.reduce((a, s) => a + (s.fires ?? 0), 0);
  const depl = siteEco.flatMap(s => Object.values(s.depl ?? {})), deplete = depl.length ? depl.reduce((a, b) => a + b, 0) / depl.length : 0;

  return {
    seed: (w.descent as { seed?: number }).seed ?? 0, ticks: w.ticks, people: living.length, sites: w.sites.length, problems, where: r3(where),
    when: { burst: r3(mean ? sd / mean : 0), late: r3(ev ? late / ev : 0) },
    cost: { hurt: r3(hurt), broken: r3(firm ? broken / firm : 0) },
    acts: { ways, crafts: r3(crafts), kept },
    half: { keep: r3(median(keeps.map(k => (k.expires - k.tick) / T))), stale: r3(firm ? stale / firm : 0) },
    drift: { fire: r3(fires / ns / (T / 10000)), deplete: r3(deplete), churn: r3(hiN ? hiMiss / hiN : 0) },
  };
}

/** The fingerprint as one flat vector, every entry scaled by `scale` so worlds compare on equal footing (see fingerprintScale). */
export function vectorOf(f: Fingerprint): number[] {
  return [...PROBLEMS.flatMap(k => [f.problems[k].share, f.problems[k].miss]), f.where, f.when.burst, f.when.late, f.cost.hurt, f.cost.broken, f.acts.ways, f.acts.crafts, f.acts.kept, f.half.keep, f.half.stale, f.drift.fire, f.drift.deplete, f.drift.churn];
}
export const VECTOR_LABELS = [...PROBLEMS.flatMap(k => [`${k}.share`, `${k}.miss`]), 'where', 'burst', 'late', 'hurt', 'broken', 'ways', 'crafts', 'kept', 'keep', 'stale', 'fire', 'deplete', 'churn'];
/** Each entry's spread over a set of worlds, so a distance is not decided by whichever number happens to be large. */
export function fingerprintScale(fs: Fingerprint[]): number[] {
  const vs = fs.map(vectorOf); return VECTOR_LABELS.map((_, i) => { const xs = vs.map(v => v[i]!), m = xs.reduce((a, b) => a + b, 0) / xs.length, sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); return sd || 1; });
}
export function distance(a: Fingerprint, b: Fingerprint, scale: number[]): number {
  const x = vectorOf(a), y = vectorOf(b); return Math.sqrt(x.reduce((s, v, i) => s + ((v - y[i]!) / scale[i]!) ** 2, 0) / x.length);
}
