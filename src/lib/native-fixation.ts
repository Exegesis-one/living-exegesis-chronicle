// Arbitrary early divergence: how a chance coincidence or a catastrophe becomes a custom. Two origins here (the third, prestige copying, is in native-appearance.ts and native-polity.ts):
//  Fear: where many die at a place within a short time, those who lived through it fix on what stood out (a fouled spring, a predator about, hunger) and keep from it or guard against it, though no one can say it was the cause.
//  Rite: after a windfall, the thing the one who had it happened to be doing (a turn about, a touch of the ground, a call, a share set aside, a mark) is linked to the luck; each time luck follows it again the link holds (accidental reinforcement),
//  otherwise it fades. What the body, the voice and the media of this world allow is what can be done at all.
// Either spreads by contact among those at the place, more where those who hold it are looked up to, and costs a little of each holder's store every step, so what nothing supports dies out. Read-only classifier below names which kind each is.
// Bounded engine posits; one pass per ECO step over a handful of fixations; the only per-person state is a store from the previous step.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { express } from './native-temperament';
import { standingOf } from './native-power';
import { substrateOf } from './substrate';

export const FIX = { on: false, DEATHS: 4, SHARE: 0.25, WINDOW: 300, QUIET: 4000, WIND: 0.5, TRY: 0.06, HOLD: 0.15, SPREAD: 0.06, DECAY: 0.996, COST: 0.0015, MIN: 0.05 };
export type FixKind = 'fear' | 'rite';
export interface Fixation { id: string; kind: FixKind; siteId: string; cue: string; response: string; strength: number; since: number; by: string[]; holders: Record<string, number>; origin: string }
export const cloneFixations = (x: Fixation[] | undefined) => x?.map(f => ({ ...f, by: [...f.by], holders: { ...f.holders } }));
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const alive = (p: NativePerson) => p.diedAt === undefined;
const prev = new WeakMap<NativeCivilization, Map<string, number>>();
export const TICS: Record<string, string> = { 'turn about': 'turn about before we eat', 'touch the ground': 'touch the ground before we begin', 'call out': 'call out before we eat', 'set a share aside': 'set a share aside before we eat', 'mark the ground': 'mark the ground before we eat' };
export const FEARS: Record<string, string> = { water: 'keep from the water that stood there', predator: 'keep close and do not go out alone', hunger: 'keep something back and never eat it all', place: 'will not stay where it happened' };
/** What this world's bodies and means allow as an idle act. */
function repertoire(w: NativeCivilization): string[] {
  const s = substrateOf(w), out = ['turn about', 'set a share aside']; if (!s || s.hands > 0.2) out.push('touch the ground'); if (!s || s.voice > 0.1) out.push('call out'); if (s && s.media > 0) out.push('mark the ground'); return out;
}
export function stepFixations(w: NativeCivilization, tick: number) {
  if (!FIX.on || !w.eco) return;
  const seed = w.descent.seed, fx = (w.fixations ??= []), live = w.people.filter(alive), pv = prev.get(w) ?? prev.set(w, new Map()).get(w)!, by = new Map<string, NativePerson[]>();
  for (const p of live) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const jumped = new Set<string>(); for (const p of live) { const before = pv.get(p.id); if (before !== undefined && (p.store ?? 0) - before > FIX.WIND) jumped.add(p.id); pv.set(p.id, p.store ?? 0); }
  // Catastrophe: many deaths at a place in a short time, and the place has not just had one.
  for (const [siteId, here] of by) {
    const dead = w.people.filter(p => p.siteId === siteId && p.diedAt !== undefined && tick - p.diedAt < FIX.WINDOW);
    if (dead.length < FIX.DEATHS || dead.length < FIX.SHARE * (here.length + dead.length) || fx.some(f => f.kind === 'fear' && f.siteId === siteId && tick - f.since < FIX.QUIET)) continue;
    const e = w.eco.sites[siteId], hunger = dead.filter(d => d.cause === 'hunger').length / dead.length;
    const cands: [string, number][] = [['hunger', hunger], ['water', e ? 0.5 * e.dirt : 0], ['predator', e ? e.pred : 0], ['place', 0.15]], tot = cands.reduce((t, c) => t + c[1] + 0.05, 0);
    let roll = u(seed, 'cue', siteId, tick) * tot, cue = cands[cands.length - 1]![0]; for (const [k, v] of cands) { roll -= v + 0.05; if (roll <= 0) { cue = k; break; } } // what stood out most is likeliest to be fixed on, but not certain
    const s = c01(2 * dead.length / (here.length + dead.length));
    fx.push({ id: `fix:fear:${siteId}:${tick}`, kind: 'fear', siteId, cue, response: FEARS[cue]!, strength: s, since: tick, by: here.map(p => p.id).slice(0, 6), holders: Object.fromEntries(here.filter(p => !p.bornAt || tick - p.bornAt > 300).map(p => [p.id, tick])), origin: `${dead.length} died within a short time` });
    w.records.push({ id: `fix:fear:${siteId}:${tick}`, parents: here.map(p => p.id).slice(0, 4), step: tick, domain: 'usage', process: 'a fear fixed after many died', parts: ['tether'], values: { dead: dead.length, strength: s }, reason: `${dead.length} died at ${w.sites.find(x => x.id === siteId)?.name ?? siteId} within a short time, and those who lived fixed on ${cue} as what stood out, though none could say it was the cause.` });
  }
  // Rite: a windfall, and whatever the lucky one happened to be doing.
  const rep = repertoire(w);
  for (const id of jumped) { const p = live.find(x => x.id === id)!;
    const mine = fx.find(f => f.kind === 'rite' && f.holders[id] !== undefined);
    if (mine) { mine.strength = c01(mine.strength + FIX.HOLD * (1 - mine.strength)); continue; }
    if (u(seed, 'rite', id, tick) >= FIX.TRY) continue;
    const tic = rep[Math.floor(u(seed, 'tic', id, tick) * rep.length)]!, same = fx.find(f => f.kind === 'rite' && f.response === tic && f.siteId === p.siteId);
    if (same) { same.holders[id] = tick; continue; }
    fx.push({ id: `fix:rite:${id}:${tick}`, kind: 'rite', siteId: p.siteId, cue: 'before eating', response: TICS[tic]!, strength: FIX.HOLD, since: tick, by: [id], holders: { [id]: tick }, origin: 'luck came after it' });
    w.records.push({ id: `fix:rite:${id}:${tick}`, parents: [id], step: tick, domain: 'usage', process: 'a rite begun after good luck', parts: ['tether'], values: { luck: 1 }, reason: `${p.name} did not know why it had come, only that she had just been doing this: ${tic}.` });
  }
  // Holding, spreading, cost, dying out.
  for (const f of fx) {
    const here = by.get(f.siteId) ?? [], held = here.filter(p => f.holders[p.id] !== undefined);
    f.strength *= f.kind === 'rite' && held.some(p => jumped.has(p.id)) ? 1 : FIX.DECAY;
    for (const p of held) p.store = Math.max(0, (p.store ?? 0) - FIX.COST * f.strength);
    if (held.length) { let h = 0, t = 0; for (const q of here) { const wt = 0.5 + 2 * standingOf(w, q); t += wt; if (f.holders[q.id] !== undefined) h += wt; }
      const near = t > 0 ? h / t : 0; for (const p of here) if (f.holders[p.id] === undefined && u(seed, 'fxs', `${f.id}:${p.id}`, tick) < FIX.SPREAD * f.strength * near * (0.5 + express(w, p, 'cohesion'))) f.holders[p.id] = tick; }
    for (const id of Object.keys(f.holders)) if (!live.some(p => p.id === id)) delete f.holders[id];
  }
  for (let i = fx.length - 1; i >= 0; i--) if (fx[i]!.strength < FIX.MIN || !Object.keys(fx[i]!.holders).length) fx.splice(i, 1);
}
/** Which kind of origin a custom has: read-time. */
export const archetypeOf = (f: Fixation) => f.kind === 'fear' ? 'fixation after catastrophe' : 'accidental reinforcement';
export const fixationReport = (w: NativeCivilization) => { const fx = w.fixations ?? []; return { n: fx.length, fear: fx.filter(f => f.kind === 'fear').length, rite: fx.filter(f => f.kind === 'rite').length, holders: fx.reduce((t, f) => t + Object.keys(f.holders).length, 0) }; };
