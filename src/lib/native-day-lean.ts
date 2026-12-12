// What a person leans toward in a day, caused by her genome as expressed after her life so far (native-temperament.ts: ten loci, genes plus lived plasticity) and
// then shaped by her place. Nothing is drawn: which locus drives which act is the engine's own act-to-locus map (native-calling.ts LOC, the same one callings use),
// so cohesion pushes greeting and sharing, ingestion eating, manipulation washing and marking, mobility and flexibility play, and so on. Two kinds LOC does not name are
// engine posits: WORK is the loci of the ways of getting a living (gather, hunt, farm, fish), and REST is the cost side of a body, a larger one costing more to run and
// the ranging loci (mobility, flexibility) pushing against it. A locus acts by how far she stands from her own lineage's norm (as `express` already does), so worlds
// differ by what evolved and people by their copies and lives. Leans are zero-sum across the day's kinds (a gene moves share between acts, it never inflates the day).
// Her place then makes a locus matter more or less: scarcity of food raises the weight of the getting-a-living loci, danger and pain that of the watching and
// bonding loci. Pressures are read against the world's other places, so only differences between places lean anyone. Writes nothing; off unless `DAYS.GENE` > 0.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { LOCI, express, lineageGenome, type Locus } from './native-temperament';
import { LOC } from './native-calling';

type Pressure = 'pred' | 'pain' | 'plants' | 'herb' | 'soil';
const PRESSURES: Pressure[] = ['pred', 'pain', 'plants', 'herb', 'soil'];
/** Loci each kind is driven by, with sign: LOC where the engine names them, posits for work and rest. */
export const DRIVE: Record<string, Partial<Record<Locus, number>>> = (() => {
  const spread = (ls: Locus[]) => Object.fromEntries(ls.map(l => [l, 1 / ls.length])) as Partial<Record<Locus, number>>;
  const living = ['gather', 'hunt', 'farm', 'fish'].flatMap(k => LOC[k] ?? []), work: Partial<Record<Locus, number>> = {};
  for (const l of living) work[l] = (work[l] ?? 0) + 1 / living.length;
  const out: Record<string, Partial<Record<Locus, number>>> = { work, rest: { size: 1, mobility: -0.5, flexibility: -0.5 } };
  for (const k of ['eat', 'greet', 'swap', 'mark', 'mind', 'wash', 'share', 'play']) out[k] = spread(LOC[k] ?? []);
  return out;
})();
/** Which pressure makes a locus matter: scarcity (negative) of food for the getting-a-living loci, danger and pain for those that watch and bond. */
const SALIENT: Partial<Record<Locus, { of: Pressure[]; sign: 1 | -1 }>> = {
  harvest: { of: ['plants', 'herb', 'soil'], sign: -1 }, ingestion: { of: ['plants', 'herb', 'soil'], sign: -1 }, manipulation: { of: ['plants', 'herb', 'soil'], sign: -1 },
  cohesion: { of: ['pred', 'pain'], sign: 1 }, sensing: { of: ['pred', 'pain'], sign: 1 },
};
/** Switches for ablation (audit only) and the weight of place on how much a locus matters. */
export const LEAN = { genes: true, place: true, SALIENCE: 0.5 };

const memo = new WeakMap<object, Record<Pressure, { mu: number; sd: number }>>();
function across(w: NativeCivilization) {
  const sites = w.eco!.sites; let m = memo.get(sites); if (m) return m;
  const xs = Object.values(sites), out = {} as Record<Pressure, { mu: number; sd: number }>;
  for (const k of PRESSURES) { const v = xs.map(e => (e[k] as number) ?? 0), mu = v.reduce((a, b) => a + b, 0) / (v.length || 1); out[k] = { mu, sd: Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / (v.length || 1)) }; }
  memo.set(sites, out); return out;
}
/** How much more (or less) a locus matters at her place, 0 where nothing relates. */
function salience(w: NativeCivilization, p: NativePerson, l: Locus): number {
  const s = SALIENT[l], e = w.eco?.sites[p.siteId]; if (!s || !e || !LEAN.place) return 0;
  const a = across(w), z = s.of.reduce((t, k) => t + (((e[k] as number) ?? 0) - a[k].mu) / (a[k].sd || 1), 0) / s.of.length;
  return LEAN.SALIENCE * Math.tanh(s.sign * z);
}
/** Multiplier on each kind's share of her day. */
export function dayLeans(w: NativeCivilization, p: NativePerson, kinds: readonly string[], gain: number): Record<string, number> {
  const norm = lineageGenome(w), dev = {} as Record<Locus, number>;
  LOCI.forEach((l, i) => { dev[l] = LEAN.genes ? (express(w, p, l) - (norm[i] ?? 0.5)) * 2.5 * (1 + salience(w, p, l)) : 0; });
  const x = kinds.map(k => Object.entries(DRIVE[k] ?? {}).reduce((t, [l, c]) => t + (c as number) * dev[l as Locus], 0)), mean = x.reduce((a, b) => a + b, 0) / (x.length || 1);
  return Object.fromEntries(kinds.map((k, i) => [k, Math.exp(Math.max(-2, Math.min(2, gain * (x[i]! - mean))))]));
}
