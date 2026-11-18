// Which sound systems this body in this world can fall into, and how firmly. phonemeLineage (phoneme-lineage.ts) is one descent; this runs it again from other histories (the same body, world and needs, a
// different seed for the chance that picks which change is tried), and groups where they end. An end state is an attractor when many histories reach it. What the body can make and the world lets carry is the
// POSSIBLE set; the units every history keeps are the CORE (what this body in this world cannot do without); the units some keep and others do not are CONTINGENT (chance and history decided them). Whether a
// people's actual system sits in a broad basin or a narrow one is then plain: its share of the histories and how its score compares. Nothing here is chosen: the pressures are phoneme-lineage's own.
// Pure, deterministic, read-time, nothing saved. Engine posits (stated): the number of histories, the coarse signature that counts two systems as one attractor.
import { phonemeLineage, type Repertoire } from './phoneme-lineage';
import { CHANNELS, channelUnits, type Channel } from './signal-channels';
import type { DescentWorld } from './descent-types';

export interface Attractor { signature: string; share: number; score: number; example: Repertoire; units: Record<Channel, string[]> }
export interface PhonemeBasin {
  runs: number;
  /** Every unit the body can make in a channel that carries here. */
  possible: Record<Channel, string[]>;
  /** Units every history ends with, and units only some do. */
  core: Record<Channel, string[]>; contingent: Record<Channel, string[]>;
  attractors: Attractor[];
  /** The share of histories that end where this world's own did (by signature), and how wide that is against the broadest. */
  own: { signature: string; share: number; rank: number };
}
const sigOf = (r: Repertoire) => CHANNELS.map(c => `${c[0]}${r.inventory[c].length}`).join('') + ':' + [...new Set(Object.values(r.forms).map(f => f.channel))].sort().join('+');

export function phonemeBasin(d: DescentWorld, runs = 16): PhonemeBasin | undefined {
  const body = d.body, signals = d.signals; if (!body || !signals) return undefined;
  const names = signals.needs.filter(n => n.id.startsWith('name-')).length, gens = signals.lineage.nodes.reduce((a, n) => Math.max(a, n.generation), 0);
  const ours = sigOf(signals.best), seen = new Map<string, { n: number; score: number; ex: Repertoire }>(), count: Record<Channel, Map<string, number>> = { voice: new Map(), click: new Map(), sign: new Map(), touch: new Map() };
  const all: Repertoire[] = [signals.best];
  for (let k = 0; k < runs; k++) { const p = phonemeLineage(`${d.seed}:${body.ancestorId}:basin:${k}`, body, d.pav, body.channels, undefined, gens, names); all.push(p.best);
    const sig = sigOf(p.best), at = seen.get(sig); if (at) { at.n++; at.score = Math.max(at.score, p.lineage.survivors[0]!.fitness.score); } else seen.set(sig, { n: 1, score: p.lineage.survivors[0]!.fitness.score, ex: p.best }); }
  const own = seen.get(ours); if (!own) seen.set(ours, { n: 0, score: signals.lineage.survivors[0]!.fitness.score, ex: signals.best });
  for (const r of all) for (const c of CHANNELS) for (const u of r.inventory[c]) count[c].set(u, (count[c].get(u) ?? 0) + 1);
  const possible = Object.fromEntries(CHANNELS.map(c => [c, body.channels.includes(c) ? channelUnits(body, c) : []])) as Record<Channel, string[]>;
  const core = Object.fromEntries(CHANNELS.map(c => [c, [...count[c]].filter(([, n]) => n === all.length).map(([u]) => u).sort()])) as Record<Channel, string[]>;
  const contingent = Object.fromEntries(CHANNELS.map(c => [c, [...count[c]].filter(([, n]) => n < all.length).map(([u]) => u).sort()])) as Record<Channel, string[]>;
  const attractors = [...seen].map(([signature, v]) => ({ signature, share: v.n / runs, score: v.score, example: v.ex, units: v.ex.inventory })).sort((a, b) => b.share - a.share || b.score - a.score);
  const rank = attractors.findIndex(a => a.signature === ours) + 1;
  return { runs, possible, core, contingent, attractors, own: { signature: ours, share: (seen.get(ours)?.n ?? 0) / runs, rank } };
}
