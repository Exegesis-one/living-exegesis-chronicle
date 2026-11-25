// What a thing is like, said by someone who has also seen the visitor's world. A living kind here has traits (size, branching, mobility, cohesion, sensing, manipulation, flexibility)
// and a niche (it makes its living from light or chemistry, from eating others, or from the dead). A speaker who must say what it is in English reaches for the familiar
// kind it most resembles on those traits: the close ones she calls "a kind of reed", the not-quite ones "something like a hare", and the ones with no near match she
// says only what sort of thing it is ("a plant unlike any I know, large and branching"). Nothing here is stored or changes the world; it is a reader, and the
// exemplars are this engine's own small table of familiar kinds (posits), compared by distance on the traits the descent already holds.
import type { NativeCivilization } from './native-civilization';
import type { EcologicalNode, OrganismTraits } from './descent-types';
import { hash } from './library';

type T = Pick<OrganismTraits, 'size' | 'branching' | 'mobility' | 'cohesion' | 'sensing' | 'manipulation' | 'flexibility'>;
const X = (size: number, branching: number, mobility: number, cohesion: number, sensing: number, manipulation: number, flexibility: number): T => ({ size, branching, mobility, cohesion, sensing, manipulation, flexibility });
type Ex = { name: string; t: T };
const EX: Record<EcologicalNode['niche'], Ex[]> = {
  harvester: [
    { name: 'tree', t: X(0.9, 0.8, 0, 0.3, 0, 0, 0.2) }, { name: 'shrub', t: X(0.5, 0.8, 0, 0.4, 0, 0, 0.3) }, { name: 'reed', t: X(0.4, 0.1, 0, 0.9, 0, 0, 0.8) },
    { name: 'vine', t: X(0.3, 0.5, 0.1, 0.2, 0, 0, 0.95) }, { name: 'moss', t: X(0.05, 0.2, 0, 0.9, 0, 0, 0.5) }, { name: 'fern', t: X(0.3, 0.6, 0, 0.6, 0, 0, 0.5) },
    { name: 'wildflower', t: X(0.15, 0.4, 0, 0.3, 0.1, 0, 0.4) }, { name: 'grass', t: X(0.15, 0.2, 0, 0.9, 0, 0, 0.7) }, { name: 'sea-weed', t: X(0.3, 0.3, 0.1, 0.5, 0, 0, 0.95) }, { name: 'cactus', t: X(0.4, 0.2, 0, 0.2, 0, 0, 0.05) }],
  ingestor: [
    { name: 'deer', t: X(0.8, 0.1, 0.8, 0.6, 0.6, 0.1, 0.5) }, { name: 'hare', t: X(0.2, 0.05, 0.85, 0.4, 0.7, 0.1, 0.5) }, { name: 'beetle', t: X(0.05, 0.1, 0.3, 0.3, 0.3, 0.5, 0.2) },
    { name: 'bird', t: X(0.2, 0.1, 0.95, 0.5, 0.9, 0.3, 0.6) }, { name: 'worm', t: X(0.1, 0, 0.2, 0.3, 0.1, 0, 0.95) }, { name: 'wolf', t: X(0.6, 0.05, 0.85, 0.5, 0.9, 0.2, 0.6) },
    { name: 'monkey', t: X(0.4, 0.1, 0.6, 0.6, 0.8, 0.9, 0.8) }, { name: 'ant', t: X(0.03, 0.1, 0.4, 0.95, 0.4, 0.6, 0.3) }, { name: 'fish', t: X(0.3, 0, 0.8, 0.7, 0.5, 0, 0.8) },
    { name: 'bear', t: X(0.9, 0.05, 0.5, 0.1, 0.6, 0.5, 0.5) }, { name: 'snail', t: X(0.05, 0, 0.05, 0.2, 0.1, 0, 0.5) }],
  recycler: [{ name: 'mushroom', t: X(0.1, 0.1, 0, 0.5, 0, 0, 0.3) }, { name: 'bracket fungus', t: X(0.2, 0.2, 0, 0.7, 0, 0, 0.1) }, { name: 'mould', t: X(0.03, 0.5, 0, 0.9, 0, 0, 0.6) }],
  microbe: [{ name: 'scum', t: X(0, 0.2, 0.1, 0.9, 0, 0, 0.5) }, { name: 'slime', t: X(0.02, 0.3, 0.2, 0.7, 0.1, 0, 0.9) }],
  virus: [{ name: 'speck', t: X(0, 0, 0, 0, 0, 0, 0) }] };
const GENERIC: Record<EcologicalNode['niche'], string> = { harvester: 'plant', ingestor: 'creature', recycler: 'rotting-feeder', microbe: 'film', virus: 'speck' };
const KEYS: (keyof T)[] = ['size', 'branching', 'mobility', 'cohesion', 'sensing', 'manipulation', 'flexibility'];
const a = (s: string) => (/^[aeiou]/.test(s) ? 'an ' : 'a ') + s;
const dist = (x: T, y: T) => Math.sqrt(KEYS.reduce((t, k) => t + (x[k] - y[k]) ** 2, 0) / KEYS.length);
/** The one or two things about it that stand out (large, quick, clustering, watchful, grasping, pliant, branching), from its own traits. */
function marks(t: T, niche: EcologicalNode['niche']): string[] {
  const m: [number, string][] = [[t.size, 'large'], [t.mobility, 'quick'], [t.cohesion, 'clustering'], [t.sensing, 'watchful'], [t.manipulation, 'grasping'], [t.flexibility, 'pliant'], [t.branching, 'branching']];
  const fits = niche === 'harvester' ? ['large', 'clustering', 'pliant', 'branching'] : niche === 'ingestor' ? ['large', 'quick', 'clustering', 'watchful', 'grasping'] : ['clustering', 'pliant', 'branching'];
  return m.filter(x => x[0] > 0.8 && fits.includes(x[1])).sort((p, q) => q[0] - p[0]).slice(0, 2).map(x => x[1]);
}
export const CLOSE = 0.2, NEAR = 0.33;
/** Where each kind stands among the kinds of its own niche in this world, trait by trait (0 lowest, 1 highest): a speaker sizes a thing up against what she sees around her, not against a scale from elsewhere. */
const rankCache = new WeakMap<object, Map<string, T>>();
function ranked(w: NativeCivilization): Map<string, T> {
  const nodes = w.descent.radiation.nodes, hit = rankCache.get(nodes); if (hit) return hit;
  const out = new Map<string, T>();
  for (const niche of ['harvester', 'ingestor', 'recycler', 'microbe', 'virus'] as const) {
    const group = nodes.filter(n => n.niche === niche && n.extinctAt === undefined); if (!group.length) continue;
    for (const n of group) { const t = {} as T; for (const k of KEYS) { const v = n.traits[k], below = group.filter(m => m.traits[k] < v).length, same = group.filter(m => m.traits[k] === v).length; t[k] = group.length > 1 ? (below + (same - 1) / 2) / (group.length - 1) : 0.5; } out.set(n.id, t); }
  }
  rankCache.set(nodes, out); return out;
}
/** "a kind of reed" / "something like a hare" / "a plant unlike any I know, large and branching"; for a kind not in the radiation, undefined. */
export function analogy(w: NativeCivilization, id: string): string | undefined {
  const n = w.descent.radiation.nodes.find(x => x.id === id); if (!n) return undefined;
  const t = ranked(w).get(id) ?? (n.traits as unknown as T), list = EX[n.niche], best = list.map(e => ({ e, d: dist(t, e.t) })).sort((p, q) => p.d - q.d)[0]!, ms = marks(t, n.niche), tag = ms.length ? `, ${ms.join(' and ')}` : '';
  if (n.niche === 'virus') return 'a speck too small to see';
  if (best.d < CLOSE) return `${hash(`${w.descent.seed}:lk:${id}`) % 2 ? 'a kind of ' : 'a sort of '}${best.e.name}${tag && best.d > 0.12 ? tag : ''}`;
  if (best.d < NEAR) return `something like ${a(best.e.name)}${tag}`;
  return `${a(GENERIC[n.niche])} unlike any I know${tag}`;
}
