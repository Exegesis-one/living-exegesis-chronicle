// Milestone telos: where a world's descent is headed, as measurable stages. The hidden telos (the
// narrative-grammar goals in telos-synthesis.ts) bends underdetermined choices toward these:
// a common ancestor that holds together (LUCA-like), one that integrates a partner (LECA-like),
// a diversity of makers and eaters (plant-like and animal-like lineages: functions, not Earth taxa),
// varied ground, sapience, and a culture that has begun to question its own concepts. Each is
// MEASURED from the recorded descent, never declared; a milestone the world cannot reach is reported
// as unmet with its reason (history wins). Thresholds are engine posits.
import type { Cascade } from './glob-cascade';
import type { DescentWorld } from './descent-types';

export type MilestoneId = 'luca' | 'leca' | 'kingdoms' | 'landscape' | 'sapience' | 'philosophy';
export interface MilestoneReading { id: MilestoneId; progress: number; met: boolean; detail: string }
/** Ground is varied enough to hold different lives (engine posit). */
export const groundVaried = (c: Pick<Cascade, 'rounds'>) => { const l = landscapeOf(c); return l.classes >= 3 && l.spread >= 0.15; };
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };

/** Ground diversity of the settled substrate: how many of the four density x viscosity classes the final pieces occupy, and how widely density spreads. */
export function landscapeOf(c: Pick<Cascade, 'rounds'>): { classes: number; spread: number } {
  const f = c.rounds[c.rounds.length - 1] ?? [];
  if (f.length < 2) return { classes: f.length, spread: 0 };
  const md = median(f.map(g => g.density)), mv = median(f.map(g => g.viscosity));
  const classes = new Set(f.map(g => `${g.density > md ? 'H' : 'L'}${g.viscosity > mv ? 'S' : 'F'}`)).size;
  const mean = f.reduce((a, g) => a + g.density, 0) / f.length, sd = Math.sqrt(f.reduce((a, g) => a + (g.density - mean) ** 2, 0) / f.length);
  return { classes, spread: mean ? sd / mean : 0 };
}

export function readMilestones(world: DescentWorld, cascade: Cascade, philosophers?: { begun: boolean; count: number; people: number }): MilestoneReading[] {
  const standing = world.radiation.nodes.filter(n => n.extinctAt === undefined && n.niche !== 'virus');
  const count = (n: string) => standing.filter(x => x.niche === n).length;
  const h = count('harvester'), i = count('ingestor'), rc = count('recycler');
  const land = landscapeOf(cascade);
  /** Mean pairwise trait distance among standing lineages of a niche: are they really different kinds? */
  const apart = (niche: string) => { const xs = standing.filter(n => n.niche === niche); let t = 0, k = 0; for (let a = 0; a < xs.length; a++) for (let b = a + 1; b < xs.length; b++) { const A = xs[a]!.traits, B = xs[b]!.traits; t += Math.sqrt((Object.keys(A) as (keyof typeof A)[]).reduce((q, key) => q + (A[key] - B[key]) ** 2, 0)); k++; } return k ? t / k : 0; };
  const out: MilestoneReading[] = [
    { id: 'luca', progress: world.origin.chemistry.protocell ? 1 : 0, met: !!world.origin.chemistry.protocell, detail: world.origin.chemistry.protocell ? `a retained self-copying enclosure (${world.origin.chemistry.protocell})` : 'no enclosure held its template' },
    { id: 'leca', progress: world.origin.ancestor ? 1 : 0, met: !!world.origin.ancestor, detail: world.origin.ancestor ? 'a compartmentalised ancestor integrating a partner' : (world.origin.faults[0] ?? 'no integrated ancestor') },
    { id: 'kingdoms', progress: clamp((Math.min(h, 2) / 2 + Math.min(i, 2) / 2 + Math.min(rc, 1)) / 3), met: h >= 2 && i >= 2 && apart('harvester') >= 0.08 && apart('ingestor') >= 0.08, detail: `${h} maker lineages, ${i} eater lineages, ${rc} recyclers standing; makers differ by ${apart('harvester').toFixed(2)}, eaters by ${apart('ingestor').toFixed(2)}` },
    { id: 'landscape', progress: clamp(land.classes / 4 * 0.7 + Math.min(1, land.spread / 0.3) * 0.3), met: groundVaried(cascade), detail: `${land.classes} of 4 ground classes occupied; density spread ${land.spread.toFixed(2)}` },
    { id: 'sapience', progress: world.radiation.sapientId ? 1 : 0, met: !!world.radiation.sapientId, detail: world.radiation.sapientId ? `lineage ${world.radiation.sapientId}` : (world.radiation.faults[0] ?? 'none') },
  ];
  if (philosophers) out.push({ id: 'philosophy', progress: philosophers.begun ? 1 : 0, met: philosophers.begun, detail: `${philosophers.count} of ${philosophers.people} have put their own concepts in question` });
  return out;
}
