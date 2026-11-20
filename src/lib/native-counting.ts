// How a people come to count. Nobody is given numbers; three pressures, all from keeping track of things:
//  1. Need. A person has to know how many: how many share their place, how many of their own kin live. Up to a few (SUBIT) a set is seen at a glance; past that it has to be kept some other way.
//  2. Tally. Where someone who must keep track of more than a glance holds it, they may match each thing to a mark (a finger, a notch, a stone), one for one. The medium is whatever their hands and the ground offer:
//     fingers always, notches once there is an edge to cut with. It is recorded, and spreads as other people at a place take it up by living with those who have it.
//  3. Numerals. A tally can be shown but not spoken; a word is coined for a size when someone who tallies needs to say that size, each from the nearest word held (so "three" comes from "two"), the lowest missing first.
//     How far the words go before they are put together is the hand: one hand's worth (5) while the sets are small, both hands (10) once they pass that, hands and feet (20) once they pass that.
//     Past the base a number is said by putting words together (hand-hand, hand and two); nothing past it is coined.
// Bounded engine posits; draws from their own stream; nothing is assigned. The numeral words are in the world's lexicon like any coined form.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { LexiconContext } from './word-lineage';
import { coinWord } from './word-lineage';
import { disposition } from './native-temperament';
import { GRIP } from './signal-channels';
import { bodyPlanOf } from './native-bodyplan';

export const COUNT = { on: false, SUBIT: 4, TRY: 0.04, TAKE: 0.4 };
export interface Tally { medium: 'fingers' | 'notches'; since: number; by: string; /** person id -> the tick they took it up */ holders: Record<string, number> }
export interface Counting { tally?: Tally | undefined; /** Coined numerals: size -> units, with when. Sizes past the base are said by putting these together. */ words: Record<string, { units: string[]; at: number }>; base: number }
const u = (seed: number, tag: string, id: string, t: number) => (hash(`${seed}:${tag}:${id}:${t}`) % 100000) / 100000;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

/** How the sets a world must keep track of have grown, by hand: 5 while they are small, 10 past that, 20 past that. */
export const baseFor = (need: number, g?: { arms: number; fingers: number; limbs?: number }) => g ? (need <= g.fingers * 2 ? g.fingers : need <= g.fingers * g.arms * 3 ? g.fingers * g.arms : g.fingers * (g.arms + (g.limbs ?? 0))) : (need <= 10 ? 5 : need <= 30 ? 10 : 20);
/** The grip numbers are counted on (one hand, every hand, every hand and foot) from this world's own body (signal-channels.ts GRIP); undefined: the old human 5, 10, 20. */
export const gripOf = (w: NativeCivilization) => { const b = GRIP.on ? w.descent.body : undefined, g = (b as { grip?: { fingers?: number; arms?: number } } | undefined)?.grip; if (!g || !g.fingers || !g.arms) return undefined; const plan = bodyPlanOf(w, b!.ancestorId); return { arms: g.arms, fingers: g.fingers, limbs: plan?.limbs ?? 0 }; };
/** What a person must be able to tell the size of: the people of their place, and their own kin who live. */
export function needOf(w: NativeCivilization, p: NativePerson, heads: number): number {
  const kin = w.people.filter(q => q.diedAt === undefined && q.id !== p.id && (q.parentIds?.includes(p.id) || p.parentIds?.includes(q.id))).length;
  return Math.max(heads, kin + 1);
}
/** The units that say n, if the world can say it yet: a coined word, or the base put together with what is left (head first). */
export function numeral(w: NativeCivilization, n: number): string[] | undefined {
  const c = w.counting; if (!c || n < 1) return undefined; const own = c.words[n]?.units; if (own) return own;
  const b = c.base, bw = c.words[b]?.units; if (!bw || n <= b) return undefined;
  const q = Math.floor(n / b), r = n % b, qw = q > 1 ? numeral(w, q) : [], rw = r ? numeral(w, r) : [];
  if (!qw || !rw) return undefined; return [...(q > 1 ? qw : []), ...bw, ...rw];
}
const ctxOf = (d: NativeCivilization['descent']): LexiconContext | null => d.body && d.signals
  ? { worldSeed: d.seed, body: d.body, channels: d.body.channels, dense: d.pav.fluidDensity !== 'thin-gaseous', base: d.signals.best } : null;

export function stepCounting(w: NativeCivilization, tick: number) {
  if (!COUNT.on) return;
  const seed = w.descent.seed, alive = w.people.filter(p => p.diedAt === undefined), grip = gripOf(w), c = (w.counting ??= { words: {}, base: baseFor(0, grip) });
  const bySite = new Map<string, NativePerson[]>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  const need = new Map<string, number>(); for (const p of alive) need.set(p.id, needOf(w, p, bySite.get(p.siteId)?.length ?? 1));
  const edge = (w.descent.tools.find(t => t.process.includes('separating'))?.values['yield'] ?? 0) >= 0.2;
  // Tally: begun by someone who must keep track of more than a glance; carried to others of the place by living with those who hold it.
  for (const p of alive) {
    const n = need.get(p.id) ?? 0, t = c.tally; if (n <= COUNT.SUBIT) continue;
    if (!t) { const press = (n - COUNT.SUBIT) / n, r = u(seed, 'tally', p.id, tick);
      if (r < COUNT.TRY * press * (0.4 + disposition(p, 'memory') + disposition(p, 'manipulation')) / 2) {
        c.tally = { medium: edge && u(seed, 'tmed', p.id, tick) < 0.5 ? 'notches' : 'fingers', since: tick, by: p.id, holders: { [p.id]: tick } };
        w.records.push({ id: `count:tally:${p.id}`, parents: [p.id], step: tick, domain: 'usage', process: 'a tally begun', parts: ['tether'], values: { kept: n },
          reason: `${p.name} had to know how many of ${n} and could not see it at a glance, and matched each to a ${c.tally.medium === 'notches' ? 'notch' : 'finger'}, one for one.` }); }
    } else if (t.holders[p.id] === undefined) {
      const mates = bySite.get(p.siteId) ?? [], near = mates.filter(q => t.holders[q.id] !== undefined).length / Math.max(1, mates.length);
      if (near > 0 && u(seed, 'ttake', p.id, tick) < COUNT.TAKE * near * 0.25) t.holders[p.id] = tick; }
  }
  const t = c.tally; if (!t) return;
  // Numerals: the largest set a holder must say sets the base; the lowest missing word up to it is coined.
  const held = alive.filter(p => t.holders[p.id] !== undefined), top = held.reduce((a, p) => Math.max(a, need.get(p.id) ?? 0), 0), want = Math.min(top, baseFor(top, grip)), ctx = ctxOf(w.descent);
  if (baseFor(top, grip) > c.base) c.base = baseFor(top, grip);
  if (!ctx) return;
  for (let n = 1; n <= Math.min(want, c.base); n++) {
    if (c.words[n]) continue; const by = held.find(p => (need.get(p.id) ?? 0) >= n); if (!by || u(seed, 'numword', String(n), tick) >= 0.5) break;
    const id = `count:${n}`, feats = [id, ...(n > 1 ? [`count:${n - 1}`] : ['part:tether']), ...(n === c.base ? ['part:hand'] : [])];
    const word = coinWord(ctx, { id, features: feats, frequency: n <= 2 ? 0.7 : 0.45 }, w.descent.lexicon, 24); w.descent.lexicon.push(word);
    c.words[n] = { units: word.form.units, at: tick };
    w.records.push({ id: `count:word:${n}`, parents: [by.id, n > 1 && c.words[n - 1] ? `count:word:${n - 1}` : t.by], step: tick, domain: 'usage', process: 'a count given a word', parts: ['template', 'tether'], values: { size: n, base: c.base },
      reason: `${by.name} needed to say ${n} to others, and ${n > 1 ? `made it from the word for ${n - 1}` : 'gave it a sound'}: ${word.form.units.join(' ')}.` });
    break; // one at a time: a people count slowly up
  }
}
