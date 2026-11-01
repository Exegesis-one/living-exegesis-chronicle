// Mnemonic shells conserve performed sound, not historical explanations.
import type { OralGeometry } from './oral-atoms';
export type PerformanceKind = 'nursery' | 'work' | 'mourning' | 'festival';
export interface MnemonicConstraint { type: 'alliteration' | 'rhyme' | 'parallelism' | 'refrain' | 'beat'; strength: number }
export interface PerformanceContext {
  id: string; kind: PerformanceKind; tick: number; sourceId: string;
  audienceIds: string[]; singerIds: string[]; audienceCount: number;
  participationRate: number; emotionalIntensity: number; groundId: string;
}
export interface MnemonicShell { words: string; constraints: MnemonicConstraint[]; context: PerformanceKind }
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const CONTINUITY: Record<PerformanceKind, number> = { nursery: 1, work: 0.85, mourning: 0.7, festival: 0.45 };
/** Saturating redundancy: sixty voices help, but never make a claim true. */
export function choralReinforcement(p: Pick<PerformanceContext, 'kind' | 'audienceCount' | 'participationRate' | 'emotionalIntensity'>): number {
  const voices = Math.max(0, p.audienceCount) * clamp(p.participationRate);
  return clamp(CONTINUITY[p.kind] * (0.35 + 0.45 * (1 - Math.exp(-voices / 8)) + 0.2 * clamp(p.emotionalIntensity)));
}
export function mnemonicProtection(g: OralGeometry, rehearsals = 0): number {
  const strengths = g.mnemonic?.constraints.map(c => clamp(c.strength)) ?? [];
  if (!strengths.length) return 0;
  const shell = strengths.reduce((a, b) => a + b, 0) / strengths.length;
  return clamp(shell + (1 - shell) * (1 - Math.exp(-Math.max(0, rehearsals) / 8)));
}
/** Only certify sound correspondences present in the performed words.
 * Rhyme is conservative spelling-based correspondence, not an invented phonology. */
export function acquireMnemonics(words: string, p: PerformanceContext): MnemonicShell {
  const strength = choralReinforcement(p);
  const constraints: MnemonicConstraint[] = [{ type: 'parallelism', strength }, { type: 'refrain', strength }, { type: 'beat', strength }];
  const lines = words.split(/[.;]+/).map(l => l.trim()).filter(Boolean);
  const tokens = lines.flatMap(l => l.toLowerCase().match(/[a-z]+/g) ?? []);
  const content = tokens.filter(w => w.length > 3);
  const initials = new Map<string, Set<string>>();
  for (const w of content) { const key = w[0] ?? ''; const set = initials.get(key) ?? new Set<string>(); set.add(w); initials.set(key, set); }
  if ([...initials.values()].some(set => set.size >= 3)) constraints.push({ type: 'alliteration', strength });
  const endings = lines.map(l => l.toLowerCase().match(/[a-z]+/g)?.at(-1)).filter((w): w is string => !!w);
  if (endings.some((w, i) => endings.some((v, j) => j !== i && v !== w && w.length >= 3 && v.length >= 3 && w.slice(-3) === v.slice(-3)))) constraints.push({ type: 'rhyme', strength });
  return { words, constraints, context: p.kind };
}
export function performanceProvenance(p: PerformanceContext): string {
  return `${p.kind === 'nursery' ? 'Nursery telling' : p.kind === 'work' ? 'Work chant' : p.kind === 'mourning' ? 'Shared lament' : 'Festival refrain'} with ${p.audienceCount} present and ${p.singerIds.length} carrying the words`;
}