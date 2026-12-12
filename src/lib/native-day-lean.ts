// What a person leans toward in a day, read from her genome as expressed after her life so far (native-temperament.ts, ten loci) and from the pressures of
// her own place (native-ecology.ts SiteEco). No kind of act is tied to a locus or a pressure by hand: each (kind, locus) and (kind, pressure) coupling is drawn once
// per world from its seed, signed and of bounded size, the way a genotype-to-behaviour map is just whatever a lineage happened to have. Worlds therefore differ in
// which trait pushes toward which act; people within a world differ by how far their own loci stand from the lineage's norm; and the same person leans differently
// in a place with different pressures. A lean is a multiplier around 1, bounded, and never writes anything (off by default: `DAYS.GENE` is the gain, 0 = none).
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { LOCI, express, lineageGenome } from './native-temperament';

export const PRESSURES = ['pred', 'pain', 'dirt', 'plants', 'herb', 'soil'] as const;
type Pressure = typeof PRESSURES[number];
const draw = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:daylean:${k.join(':')}`) % 100000) / 100000 * 2 - 1;

/** The drawn coupling of one kind of act to one locus or pressure, in -1..1 (stable for a world). */
export const couplingOf = (w: NativeCivilization, kind: string, source: string) => draw(w, kind, source);

// How a place's pressure stands against the world's other places (cached per site table), so only differences between places lean anyone, never the world's common level.
const memo = new WeakMap<object, Record<Pressure, number> & { sd: Record<Pressure, number> }>();
function meanPressures(w: NativeCivilization) {
  const sites = w.eco!.sites; let m = memo.get(sites); if (m) return m;
  const xs = Object.values(sites), out = { sd: {} } as Record<Pressure, number> & { sd: Record<Pressure, number> };
  for (const k of PRESSURES) { const v = xs.map(e => (e[k as Pressure] as number) ?? 0), mu = v.reduce((a, b) => a + b, 0) / (v.length || 1); out[k] = mu; out.sd[k] = Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / (v.length || 1)); }
  memo.set(sites, out); return out;
}

/** Log-multiplier for a kind: how far each locus stands from the lineage norm and how strong each local pressure is, each through its drawn coupling. */
export function dayLean(w: NativeCivilization, p: NativePerson, kind: string, gain: number): number {
  if (!gain) return 1;
  const norm = lineageGenome(w); let x = 0;
  LOCI.forEach((l, i) => { x += couplingOf(w, kind, l) * (express(w, p, l) - (norm[i] ?? 0.5)) * 2.5; });
  const e = w.eco?.sites[p.siteId], mean = e ? meanPressures(w) : undefined;
  if (e && mean) for (const k of PRESSURES) x += couplingOf(w, kind, k) * ((e[k as Pressure] as number ?? 0) - mean[k]) / (mean.sd[k] || 1);
  return Math.exp(Math.max(-2, Math.min(2, gain * x)));
}
