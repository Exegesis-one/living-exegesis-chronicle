// Human heredity: a small, real genome carried by born residents. Polygenic loci (0..1) set
// continuous build; Mendelian loci hold allele counts {0,1,2} at real, single-gene conditions.
// Founders derive a seeded genome; children receive one allele per parent per locus.
// Hypertrichosis (Werewolf) is deliberately absent: congenital generalized hypertrichosis has no
// single well-established causal gene (it tracks 17q24 region duplications), so it fails the
// single-gene bar. Werewolf can still be inherited from a parent's figure but is never rolled anew.
import { hash } from './library';
import type { Capacities } from './niche';

export const POLYGENIC = ['stature', 'girth', 'pigment'] as const;
export const MENDELIAN = ['LCT', 'FGFR3', 'AIP', 'UROS', 'WBS'] as const;
export type Polygenic = (typeof POLYGENIC)[number];
export type Mendelian = (typeof MENDELIAN)[number];
export interface HumanGenome { poly: Record<Polygenic, number>; alleles: Record<Mendelian, 0 | 1 | 2> }

/** Founder allele frequencies (per allele). Syndromic variants are rare. */
const FREQ: Record<Mendelian, number> = { LCT: 0.3, FGFR3: 0.004, AIP: 0.004, UROS: 0.03, WBS: 0.004 };
/** Per-allele de novo rate for dominant conditions that arise sporadically (FGFR3 mostly de novo). */
const DE_NOVO: Partial<Record<Mendelian, number>> = { FGFR3: 0.002, WBS: 0.001 };

const u = (key: string) => (hash(key) >>> 0) / 0x100000000;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** `worldSeed` salts every draw so the same resident id in two different worlds gets two different
 *  founder genomes; omitting it (legacy callers) falls back to the pre-fix, world-blind behaviour. */
export function founderGenome(id: string, worldSeed: number | string = 0): HumanGenome {
  const salt = `${worldSeed}:${id}`;
  const poly = Object.fromEntries(POLYGENIC.map(k => [k, r3((u(`${salt}#poly#${k}#a`) + u(`${salt}#poly#${k}#b`)) / 2)])) as Record<Polygenic, number>;
  const alleles = Object.fromEntries(MENDELIAN.map(k => [k, ((u(`${salt}#al#${k}#0`) < FREQ[k] ? 1 : 0) + (u(`${salt}#al#${k}#1`) < FREQ[k] ? 1 : 0)) as 0 | 1 | 2])) as Record<Mendelian, 0 | 1 | 2>;
  return { poly, alleles };
}

/** One gamete allele from a parent's count: 0 → 0, 2 → 1, 1 → coin flip. */
const transmit = (count: number, key: string) => count === 2 ? 1 : count === 1 ? (u(key) < 0.5 ? 1 : 0) : 0;

/** Mid-parent mean plus small segregation noise (polygenic); Mendelian segregation plus rare de novo. */
export function inheritGenome(id: string, mother: HumanGenome, father: HumanGenome): HumanGenome {
  const poly = Object.fromEntries(POLYGENIC.map(k => {
    const noise = (u(`${id}#seg#${k}`) - 0.5) * 0.2;
    return [k, r3(Math.max(0, Math.min(1, (mother.poly[k] + father.poly[k]) / 2 + noise)))];
  })) as Record<Polygenic, number>;
  const alleles = Object.fromEntries(MENDELIAN.map(k => {
    let n = transmit(mother.alleles[k], `${id}#m#${k}`) + transmit(father.alleles[k], `${id}#f#${k}`);
    if (n < 2 && u(`${id}#novo#${k}`) < (DE_NOVO[k] ?? 0)) n += 1;
    return [k, n as 0 | 1 | 2];
  })) as Record<Mendelian, 0 | 1 | 2>;
  return { poly, alleles };
}

/** Syndromic body label, if any. Dominant: FGFR3, AIP, WBS. Recessive: UROS (needs two). */
export function syndromicRace(g: HumanGenome): 'Dwarf' | 'Giant' | 'Elf' | 'Vampire' | null {
  if (g.alleles.FGFR3 >= 1) return 'Dwarf';
  if (g.alleles.AIP >= 1) return 'Giant';
  if (g.alleles.WBS >= 1) return 'Elf';
  if (g.alleles.UROS === 2) return 'Vampire';
  return null;
}

/** Capacity shifts from the body: AIP/girth → brawn, FGFR3 → dexterity, WBS → plasticity. */
export function genomeCapacityShift(g: HumanGenome): Partial<Capacities> {
  const brawn = (g.alleles.AIP >= 1 ? 1 : 0) + (g.poly.girth > 0.75 ? 1 : g.poly.girth < 0.25 ? -1 : 0);
  const out: Partial<Capacities> = {};
  if (brawn) out.brawn = brawn;
  if (g.alleles.FGFR3 >= 1) out.dexterity = -1;
  if (g.alleles.WBS >= 1) out.plasticity = 1;
  return out;
}

export function humanDistance(a: HumanGenome, b: HumanGenome): number {
  let d = 0;
  for (const k of POLYGENIC) d += Math.abs(a.poly[k] - b.poly[k]);
  for (const k of MENDELIAN) d += Math.abs(a.alleles[k] - b.alleles[k]) / 2;
  return r3(d);
}
