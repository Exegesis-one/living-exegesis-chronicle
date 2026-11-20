// How people have learned to talk to one another: what to open with, whether to assume the other knows a name or to unpack it, and
// how to unpack it when they do not. None of it is told to them. Each contact, the speaker makes one move; whether it works is read off
// the real state of the two (is the other hungry, do they share a place, can their senses match, do they know the people named),
// and she leans toward what has worked with that kind of listener. Her young take half of what their parents leaned toward and pick up
// the rest by hearing what worked around them, so a settlement's habits converge and two settlements' habits drift apart. The result is
// a convention of greeting and explaining that belongs to this world. Win rates are bounded engine hypotheses (DISC).
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Game } from './native-argument';
import { sensedAxes } from './native-concepts';
import { HUNGRY_BELOW } from './native-power';
import { juvenile } from './native-grammar';
import { note } from './native-log';

/** Off until the world runs the systems that give people things to talk about (native-systems.ts). */
export const DISCOURSE = { on: false, /** admit a world only once its conventions have settled and its ladder reaches the top (baking sets this) */ gate: false };
export const DISC = { CHANCE: 0.5, EXPLORE: 0.15, IMITATE: 0.5, OVERHEAR: 0.3, INHERIT: 0.5, INHERIT_CAP: 6, SETTLED_N: 6, SETTLED_AGREE: 0.6, SETTLED_GROUPS: 3, SETTLED_HOLDERS: 4, NEWS_WINDOW: 800, WARM: 0.08, SHARP: 3, CONFORM: 0.12 };
/**
 * Comedy as a language game (an engine hypothesis, the benign-violation account of humour): a jest is a deliberate violation of the
 * opening both she and her listener lean on, and it works when (1) the listener holds that convention firmly enough to notice the break,
 * (2) the violation is neither trivial nor so far off it only misfits, and (3) nobody is pressed (hungry or hurt). There is no funny
 * score: all three are read from the two people. A jest that lands is laughed at (a little warmth both ways), the listener takes the
 * subverted move into her own leanings once, and the speaker learns which subversions work with which kind of listener; one that does not
 * costs a little warmth. Whether the subverted form lasts is left to the same selection as every other move (it must also serve).
 */
export const JEST = { on: false, RATE: 0.05, LEAN: 0.55, SAFE: 0.3, LAUGH: 0.03, COST: 0.005 };
export const OPENINGS = ['body', 'food', 'kin', 'where', 'news', 'name', 'quiet'] as const;
export const GLOSSES = ['presume', 'symbol', 'relation', 'deed', 'place', 'member'] as const;
export type Opening = typeof OPENINGS[number]; export type Gloss = typeof GLOSSES[number];
export type Listener = 'child' | 'kin' | 'familiar' | 'stranger';
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
export const discOf = (p: NativePerson) => (p.disc ??= {});
const key = (c: Listener, group: string, move: string) => `${c}:${group}:${move}`;
const aff = (w: NativeCivilization, a: string, b: string) => w.affinity?.[`${a}>${b}`];

/** What kind of listener this is to her, from the record: a child, kin, someone she has dealt with, or someone she has no dealings with. */
export function listenerKind(w: NativeCivilization, a: NativePerson, b: NativePerson): Listener {
  if (juvenile(b, w.ticks)) return 'child';
  if (a.parentIds?.includes(b.id) || b.parentIds?.includes(a.id) || (a.parentIds ?? []).some(x => b.parentIds?.includes(x))) return 'kin';
  if (a.siteId !== b.siteId && (aff(w, a.id, b.id) ?? 0) < DISC.WARM && (aff(w, b.id, a.id) ?? 0) < DISC.WARM) return 'stranger'; // from elsewhere and no real dealings yet
  return 'familiar';
}
const hunger = (p: NativePerson) => clamp((HUNGRY_BELOW - (p.store ?? HUNGRY_BELOW)) / HUNGRY_BELOW);
/** How well each opening would fit this listener right now: the real state decides, not a table of greetings. */
function openingFit(w: NativeCivilization, a: NativePerson, b: NativePerson, c: Listener): Record<Opening, number> {
  const kin = w.people.filter(x => x.diedAt === undefined && (b.parentIds?.includes(x.id) || x.parentIds?.includes(b.id)) && x.id !== a.id).length;
  const news = (w.mores?.deeds ?? []).some(d => d.found && w.ticks - (d.foundAt ?? d.tick) < DISC.NEWS_WINDOW && d.actor !== a.id && d.actor !== b.id && !d.victims.includes(a.id) && !d.victims.includes(b.id));
  return {
    body: 0.12 + 0.8 * Math.max(hunger(b), 1 - (b.health ?? 1)),
    food: 0.08 + (((a.store ?? 0) - HUNGRY_BELOW) > 0.3 ? 0.8 * hunger(b) : 0.1 * hunger(b)),
    kin: 0.05 + Math.min(0.8, 0.3 * kin),
    where: 0.12 + (a.siteId !== b.siteId ? 0.65 : 0),
    news: 0.1 + (news ? 0.6 : 0),
    name: 0.1 + (c === 'stranger' ? 0.7 : 0),
    quiet: 0.25 + (c === 'familiar' || c === 'kin' ? 0.4 * clamp(aff(w, a.id, b.id) ?? 0) : 0),
  };
}
const similar = (w: NativeCivilization, a: NativePerson, b: NativePerson) => { const x = sensedAxes(w, a), y = sensedAxes(w, b); return x.filter((v, i) => v && y[i]).length / Math.max(1, x.filter(Boolean).length); };
/** How well each way of unpacking a name would reach this listener: through shared senses, shared people, shared history, shared ground. */
function glossFit(w: NativeCivilization, a: NativePerson, b: NativePerson, known: boolean): Record<Gloss, number> {
  const home = a.siteId === b.siteId, kinOverlap = (a.parentIds ?? []).filter(x => b.parentIds?.includes(x) || b.id === x).length > 0;
  const lived = (w.mores?.deeds ?? []).some(d => d.found && (d.siteId === a.siteId) && (home || (b.trail ?? []).some(t => t[1] === d.siteId)));
  return {
    presume: known ? 0.95 : 0.04,
    symbol: (known ? 0.5 : 0.18) + 0.5 * similar(w, a, b) * 0.9 * (known ? 0.5 : 1),
    relation: (known ? 0.5 : 0.1) + (home ? 0.45 : 0) + (kinOverlap ? 0.2 : 0),
    deed: (known ? 0.5 : 0.08) + (lived ? 0.5 : 0),
    place: (known ? 0.5 : 0.12) + (home || (b.trail ?? []).some(t => t[1] === a.siteId) ? 0.55 : 0),
    // by what it keeps company with: bodily events and shared ground work even for a stranger
    member: (known ? 0.5 : 0.3) + 0.3 * similar(w, a, b) + (home ? 0.2 : 0),
  };
}
const lean = (g: Game | undefined) => ((g?.ok ?? 0) + 1) / ((g?.n ?? 0) + 2);
function choose<T extends string>(a: NativePerson, c: Listener, group: string, moves: readonly T[], r: () => number): T {
  const wts = moves.map(m => DISC.EXPLORE + lean(discOf(a)[key(c, group, m)]) ** DISC.SHARP); let x = r() * wts.reduce((s, v) => s + v, 0), i = 0;
  while (i < moves.length - 1 && (x -= wts[i]!) > 0) i++; return moves[i]!;
}
const learn = (w: NativeCivilization, p: NativePerson, k: string, win: boolean) => { const g = (discOf(p)[k] ??= { n: 0, ok: 0 }); g.n++; if (win) g.ok++; note(w, 'd', p.id, k, win ? 1 : 0); };
/** One contact's worth of conversation: an opening, and now and then a name that must be passed on. Call once per contact. */
export function converse(w: NativeCivilization, a: NativePerson, b: NativePerson, r: () => number) {
  if (r() >= DISC.CHANCE) return;
  const c = listenerKind(w, a, b), open = choose(a, c, 'open', OPENINGS, r), win = r() < openingFit(w, a, b, c)[open];
  learn(w, a, key(c, 'open', open), win); conform(w, a, b, c, r);
  if (win) { (w.affinity ??= {})[`${b.id}>${a.id}`] = (aff(w, b.id, a.id) ?? 0) + 0.01; (w.affinity)[`${a.id}>${b.id}`] = (aff(w, a.id, b.id) ?? 0) + 0.01; }
  jest(w, a, b, r);
  // A name to pass on: sometimes one both know, sometimes one only she knows.
  const mine = Object.keys(a.known), known = r() < 0.5 && mine.some(k => b.known[k]);
  if (!mine.length || (!known && !mine.some(k => !b.known[k]))) { overhear(w, a, b, c, 'open', open, win, r); return; }
  const gl = choose(a, c, known ? 'known' : 'unknown', GLOSSES, r), gwin = r() < glossFit(w, a, b, known)[gl];
  learn(w, a, key(c, known ? 'known' : 'unknown', gl), gwin);
  overhear(w, a, b, c, 'open', open, win, r); overhear(w, a, b, c, known ? 'known' : 'unknown', gl, gwin, r);
}
/** A jest at a kin or familiar listener, about a convention both hold (see JEST). */
function jest(w: NativeCivilization, a: NativePerson, b: NativePerson, r: () => number) {
  if (!JEST.on || r() >= JEST.RATE) return;
  const c = listenerKind(w, a, b); if (c !== 'kin' && c !== 'familiar') return;
  const cb = listenerKind(w, b, a), mine = habitOf(a, c, 'open', OPENINGS), theirs = habitOf(b, cb, 'open', OPENINGS);
  if (!mine || mine.lean < JEST.LEAN || !theirs || theirs.lean < JEST.LEAN) return; // a convention to subvert, held by both
  const move = choose(a, c, 'jest', OPENINGS.filter(m => m !== theirs.move), r), d = 1 - openingFit(w, a, b, c)[move];
  const safe = clamp(1 - Math.max(hunger(b), 1 - (b.health ?? 1)) / JEST.SAFE), ok = r() < theirs.lean * d * safe * (1 - d) * 4;
  learn(w, a, key(c, 'jest', move), ok);
  const wa = aff(w, a.id, b.id) ?? 0, wb = aff(w, b.id, a.id) ?? 0, aw = (w.affinity ??= {});
  if (ok) { learn(w, b, key(cb, 'open', move), true); aw[`${a.id}>${b.id}`] = wa + JEST.LAUGH; aw[`${b.id}>${a.id}`] = wb + JEST.LAUGH; }
  else aw[`${b.id}>${a.id}`] = wb - JEST.COST;
}
/** How much of the world's talk is jesting, and what it did: tries and landings by listener, and the subversions that landed. */
export function jestReport(w: NativeCivilization): { tries: number; landed: number; byListener: Record<string, { n: number; ok: number }>; moves: Record<string, { n: number; ok: number }> } {
  const byListener: Record<string, { n: number; ok: number }> = {}, moves: Record<string, { n: number; ok: number }> = {}; let tries = 0, landed = 0;
  for (const p of w.people) for (const [k, g] of Object.entries(p.disc ?? {})) { const [c, group, m] = k.split(':'); if (group !== 'jest') continue; tries += g.n; landed += g.ok;
    const l = (byListener[c!] ??= { n: 0, ok: 0 }); l.n += g.n; l.ok += g.ok; const v = (moves[m!] ??= { n: 0, ok: 0 }); v.n += g.n; v.ok += g.ok; }
  return { tries, landed, byListener, moves };
}
/** What the listener and any children about take from seeing it work: they lean toward it too, as if they had done it. */
function overhear(w: NativeCivilization, a: NativePerson, b: NativePerson, c: Listener, group: string, move: string, win: boolean, r: () => number) {
  if (!win) return;
  const young = w.people.filter(x => x.diedAt === undefined && x.siteId === a.siteId && x.id !== a.id && x.id !== b.id && juvenile(x, w.ticks) && r() < DISC.OVERHEAR);
  for (const h of [b, ...young]) if (r() < DISC.IMITATE) learn(w, h, key(h === b ? c : 'child', group, move), true);
}
/** A child's leanings at birth: half of what its parents lean toward, as a small count of tries. */
export function inheritDisc(parents: { disc?: Record<string, Game> | undefined }[]): Record<string, Game> {
  const keys = new Set(parents.flatMap(p => Object.keys(p.disc ?? {}))), out: Record<string, Game> = {};
  for (const k of keys) {
    const n = Math.round(Math.min(DISC.INHERIT_CAP, parents.reduce((s, p) => s + (p.disc?.[k]?.n ?? 0), 0) / parents.length * DISC.INHERIT)), rate = parents.reduce((s, p) => s + lean(p.disc?.[k]), 0) / parents.length;
    if (n > 0) out[k] = { n, ok: Math.round(n * rate) };
  }
  return out;
}
/** Her best move for this kind of listener, if she has tried enough to have one. */
export function habitOf(p: NativePerson, c: Listener, group: string, moves: readonly string[]): { move: string; lean: number; n: number } | undefined {
  let best: { move: string; lean: number; n: number } | undefined;
  for (const m of moves) { const g = p.disc?.[key(c, group, m)]; if (!g || g.n < 2) continue; const l = lean(g); if (!best || l > best.lean) best = { move: m, lean: l, n: g.n }; }
  return best;
}
/** Whether this world has settled conventions: in several groups of moves most of those who have tried enough lean the same way. */
export function discourseReport(w: NativeCivilization): { settled: boolean; groups: { id: string; holders: number; move: string; agree: number }[]; tries: number } {
  const adults = w.people.filter(p => p.diedAt === undefined && !juvenile(p, w.ticks)), groups: { id: string; holders: number; move: string; agree: number }[] = [];
  let tries = 0; for (const p of adults) for (const g of Object.values(p.disc ?? {})) tries += g.n;
  for (const c of ['kin', 'familiar', 'stranger', 'child'] as Listener[]) for (const [group, moves] of [['open', OPENINGS], ['known', GLOSSES], ['unknown', GLOSSES]] as const) {
    const tops = adults.map(p => habitOf(p, c, group, moves)).filter((x): x is NonNullable<typeof x> => !!x && x.n >= DISC.SETTLED_N / 2);
    if (tops.length < DISC.SETTLED_HOLDERS) continue;
    const cnt = new Map<string, number>(); for (const t of tops) cnt.set(t.move, (cnt.get(t.move) ?? 0) + 1);
    const [move, n] = [...cnt.entries()].sort((x, y) => y[1] - x[1])[0]!; groups.push({ id: `${c}:${group}`, holders: tops.length, move, agree: n / tops.length });
  }
  return { settled: groups.filter(g => g.agree >= DISC.SETTLED_AGREE).length >= DISC.SETTLED_GROUPS, groups, tries };
}
/** The abstract move said in a few words. The choice is hers, from what has worked; only this last step is a fixed rendering of it. */
const SAY_OPEN: Record<Opening, (p: NativePerson) => string> = {
  body: () => 'Are you hungry? Are you hurt?', food: () => 'Eat first. We will talk after.', kin: () => 'Whose are you? Who are your people?',
  where: () => 'Where have you come from?', news: () => 'There is news here, and you should have it before you walk further.', name: p => `I am ${p.name}.`, quiet: () => '',
};
/** How she meets someone she has no dealings with, from what has worked for her and her neighbours with such people (falls back on what worked with those she half knows). */
export function greetingOf(w: NativeCivilization, p: NativePerson): { move: Opening; text: string } | undefined {
  const h = habitOf(p, 'stranger', 'open', OPENINGS) ?? habitOf(p, 'familiar', 'open', OPENINGS); if (!h) return undefined;
  return { move: h.move as Opening, text: SAY_OPEN[h.move as Opening](p) };
}
/** How she would unpack a name for someone who does not know it: her best move for a stranger, then for someone half known. */
export function glossOf(p: NativePerson): Gloss | undefined {
  const h = habitOf(p, 'stranger', 'unknown', GLOSSES) ?? habitOf(p, 'familiar', 'unknown', GLOSSES); return (h?.move ?? 'member') as Gloss;
}

/** Accommodation: someone who talks with a person whose way has served them well leans a little toward it, for the same kind of listener. */
function conform(w: NativeCivilization, a: NativePerson, b: NativePerson, c: Listener, r: () => number) {
  if (r() >= DISC.CONFORM || b.siteId !== a.siteId) return;
  const group = r() < 0.5 ? 'open' : r() < 0.5 ? 'known' : 'unknown', moves: readonly string[] = group === 'open' ? OPENINGS : GLOSSES, h = habitOf(b, c, group, moves);
  if (h && h.lean > 0.6) learn(w, a, key(c, group, h.move), true);
}
