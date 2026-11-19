// Which sound systems this body in this world can fall into, and how firmly. phonemeLineage (phoneme-lineage.ts) is one descent; this runs it again from other histories (the same body, world and needs, a
// different seed for the chance that picks which change is tried), and groups where they end. An end state is an attractor when many histories reach it. What the body can make and the world lets carry is the
// POSSIBLE set; the units every history keeps are the CORE (what this body in this world cannot do without); the units some keep and others do not are CONTINGENT (chance and history decided them). Whether a
// people's actual system sits in a broad basin or a narrow one is then plain: its share of the histories and how its score compares. Nothing here is chosen: the pressures are phoneme-lineage's own.
// Pure, deterministic, read-time, nothing saved. Engine posits (stated): the number of histories, the coarse signature that counts two systems as one attractor.
import { phonemeLineage, type Repertoire } from './phoneme-lineage';
import { CHANNELS, channelUnits, type Channel } from './signal-channels';
import { consonantsOf, segmentsOf, vowelsOf } from './articulation';
import type { DescentWorld } from './descent-types';

export interface Attractor { signature: string; share: number; score: number; example: Repertoire; units: Record<Channel, string[]> }
export interface PhonemeBasin {
  runs: number;
  /** Segments the body can make (consonants and vowels), and the other channels' units, in channels that carry here. */
  possible: { consonants: string[]; vowels: string[] } & Record<Exclude<Channel, 'voice'>, string[]>;
  /** Segments every history keeps, and those only some do. */
  core: { consonants: string[]; vowels: string[] }; contingent: { consonants: string[]; vowels: string[] };
  attractors: Attractor[];
  /** Where this world's own descent (the seed it was made with) ended: its attractor, how many histories reach it, and its rank by breadth. */
  own: { shape: string; share: number; rank: number; example: Repertoire };
}
/** Two systems are one attractor when they have the same shape: as many consonants and vowels (counted as segments, not syllables) and the same channels in use. */
export const shapeOf = (d: DescentWorld, r: Repertoire) => { const seg = segmentsOf(d.body!.apparatus, r.inventory.voice);
  return `C${seg.c.length}V${seg.v.length}:` + [...new Set(Object.values(r.forms).map(f => f.channel))].sort().join('+'); };

export function phonemeBasin(d: DescentWorld, runs = 16): PhonemeBasin | undefined {
  const body = d.body, signals = d.signals; if (!body || !signals) return undefined;
  const names = signals.needs.filter(n => n.id.startsWith('name-')).length, gens = signals.lineage.nodes.reduce((a, n) => Math.max(a, n.generation), 0);
  const go = (key: string) => phonemeLineage(key, body, d.pav, body.channels, undefined, gens, names);
  const mine = go(`${d.seed}:${body.ancestorId}`), all: Repertoire[] = [mine.best], scores = [mine.lineage.survivors[0]!.fitness.score];
  for (let k = 0; k < runs; k++) { const p = go(`${d.seed}:${body.ancestorId}:basin:${k}`); all.push(p.best); scores.push(p.lineage.survivors[0]!.fitness.score); }
  const seen = new Map<string, { n: number; score: number; ex: Repertoire }>();
  all.forEach((r, i) => { const sig = shapeOf(d, r), at = seen.get(sig); if (at) { at.n++; at.score = Math.max(at.score, scores[i]!); } else seen.set(sig, { n: 1, score: scores[i]!, ex: r }); });
  const segs = all.map(r => segmentsOf(body.apparatus, r.inventory.voice)), tally = (k: 'c' | 'v') => { const m = new Map<string, number>(); for (const g of segs) for (const x of g[k]) m.set(x, (m.get(x) ?? 0) + 1); return m; };
  const tc = tally('c'), tv = tally('v'), split = (m: Map<string, number>) => ({ core: [...m].filter(([, n]) => n === all.length).map(([x]) => x).sort(), some: [...m].filter(([, n]) => n < all.length).map(([x]) => x).sort() });
  const sc = split(tc), sv = split(tv), a = body.apparatus;
  const attractors = [...seen].map(([signature, v]) => ({ signature, share: v.n / all.length, score: v.score, example: v.ex, units: v.ex.inventory })).sort((x, y) => y.share - x.share || y.score - x.score);
  const ours = shapeOf(d, mine.best), others = (['click', 'sign', 'touch'] as const).map(c => [c, body.channels.includes(c) ? channelUnits(body, c) : []] as const);
  return { runs: all.length, possible: { consonants: consonantsOf(a).map(c => c.letter), vowels: vowelsOf(a).map(v => v.letter), ...Object.fromEntries(others) } as PhonemeBasin['possible'],
    core: { consonants: sc.core, vowels: sv.core }, contingent: { consonants: sc.some, vowels: sv.some }, attractors,
    own: { shape: ours, share: (seen.get(ours)?.n ?? 0) / all.length, rank: attractors.findIndex(x => x.signature === ours) + 1, example: mine.best } };
}
