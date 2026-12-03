// Tales are handed on (default off, `TALES.on`). A person who has lived something tells it; the one who hears it keeps a version and may tell it on, so a telling travels, wears, and joins with others.
// Why she tells it is hers, and plural: each person has a weight on four motives, set from what she is (never assigned): TEACH (so another will not meet what she met; set by having children to guard, by steadiness),
// IMPRESS (to be thought well of for the telling; set by the drive for achievement and power, by sociability), BOND (to be close to the one she tells; set by the drive for affiliation, by warmth) and
// PERSUADE (to put a quarrel her way; set by fear of failing and of losing control, and by a quarrel lately had). Most tellings carry two or three at once. What she keeps and what she drops in the telling follows from
// them: for TEACH the cause and the end, for IMPRESS the vivid beat and the flourish, for BOND the beats that touch kin and friends and the sharp edges softened, for PERSUADE the blame moved to the other.
// A hearer forgets as she is poor at keeping (the retention of her lens); after a generation the names have worn off and only the part each beat played is left (Kirby, iterated learning; Bartlett, serial reproduction).
// Where a hearer already holds a tale that shares a cause with the new one she may join them, so a plot grows longer and a settlement comes to hold a few shapes (`w.plots`). Rates are this engine's posits.
// Scholarship (from memory): Bartlett (serial reproduction), Kirby (iterated learning), Henrich (cumulative culture), Bruner, McAdams (life stories and their purposes), Dunbar (gossip and bonding), Labov & Waletzky.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Cause } from './native-film';
import type { Pursuit } from './native-pursuit';
import { traitOf } from './native-personality';
import { lensOf } from './native-inner';
import { juvenile } from './native-grammar';
import { hash } from './library';

export const TALES = { on: false, EVERY: 40, TELL: 0.22, HELD: 6, WINDOW: 1600, LOG: 20000, MERGE: 0.12, FORGET: 0.25, MAXBEATS: 5, TIRE: 0.5 };
export type Motive = 'teach' | 'impress' | 'bond' | 'persuade';
const MOTIVES: Motive[] = ['teach', 'impress', 'bond', 'persuade'];
/** One beat of a tale: what happened (cause), how it went for the one it happened to (v), the part the other played (o), the name while it is still remembered (w), and how much it has been dressed (flair). */
export interface Beat { c: Cause; v: number; o: 'self' | 'kin' | 'friend' | 'foe' | 'stranger'; w?: string; flair?: number }
export interface Tale { id: string; shape: string; beats: Beat[]; of: string; from?: string; gen: number; t: number; heard: number; told: number; merged: number; moral?: 'warn' | 'hold' | 'blame'; why?: Motive[] }
/** [tick, teller, hearer, tale id, motives, generation] */
export type Telling = [number, string, string, string, string, number];
const REL = new Set(['betrayal', 'shame', 'rejection', 'rivalry', 'failure']);
const POS = new Set(['kindness', 'gain', 'birth', 'mastery']);
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:tale:${k.join(':')}`) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x)), c11 = (x: number) => Math.max(-1, Math.min(1, x));
const shapeOf = (b: Beat[]) => b.map(x => x.c).join('>');

/** Why she tells, as a weight on each motive: read from what she is, so no one is told to be a moralist or a show-off. */
export function motivesOf(w: NativeCivilization, p: NativePerson, tick: number): Record<Motive, number> {
  const d = p.mind?.drive ?? { ach: 0.5, aff: 0.5, pow: 0.5, fa: 0.3, fr: 0.3, fp: 0.3 };
  const kids = w.people.some(q => q.diedAt === undefined && juvenile(q, tick) && q.parentIds?.includes(p.id));
  const quarrel = (w.reactions ?? []).some(r => r.who === p.id && tick - r.t < 800 && (r.cause === 'betrayal' || r.cause === 'rivalry' || r.cause === 'shame'));
  const m = { teach: 0.15 + (kids ? 0.35 : 0) + 0.2 * Math.max(0, traitOf(w, p, 'steadiness')), impress: 0.15 + 0.3 * (d.ach + d.pow) / 2 + 0.2 * Math.max(0, traitOf(w, p, 'sociability')), bond: 0.15 + 0.4 * d.aff + 0.2 * Math.max(0, traitOf(w, p, 'warmth')), persuade: 0.1 + 0.3 * (d.fr + d.fp) / 2 + (quarrel ? 0.3 : 0) };
  const t = MOTIVES.reduce((a, k) => a + m[k], 0); for (const k of MOTIVES) m[k] /= t; return m;
}
/** The motives at work in one telling: each is in with a chance by its weight, and one is always in. */
function why(w: NativeCivilization, p: NativePerson, tick: number, to: string): Motive[] {
  const m = motivesOf(w, p, tick), mx = Math.max(...MOTIVES.map(k => m[k])); let r = u(w, 'prim', p.id, to, tick) * MOTIVES.reduce((a, k) => a + m[k], 0), prim: Motive = 'bond';
  for (const k of MOTIVES) { r -= m[k]; if (r <= 0) { prim = k; break; } }
  return MOTIVES.filter(k => k === prim || u(w, 'sec', p.id, to, tick, k) < 0.7 * m[k] / mx * 0.6);
}
const rel = (w: NativeCivilization, p: NativePerson, id?: string): Beat['o'] => {
  const q = id ? w.people.find(x => x.id === id) : undefined; if (!q) return 'self';
  if ((p.parentIds ?? []).includes(q.id) || (q.parentIds ?? []).includes(p.id) || (p.home !== undefined && p.home === q.home) || (p.parentIds ?? []).some(x => (q.parentIds ?? []).includes(x))) return 'kin';
  if ((p.regard?.[q.id]?.felt ?? 0) < -0.25) return 'foe'; if ((w.affinity?.[`${p.id}>${q.id}`] ?? 0) > 0.5) return 'friend'; return 'stranger';
};
/** What she has lived lately and has not yet made a tale of: her strongest recent reactions, in the order they came. */
function compose(w: NativeCivilization, p: NativePerson, tick: number): Tale | undefined {
  const mine = (w.reactions ?? []).filter(r => r.who === p.id && tick - r.t < TALES.WINDOW).sort((a, b) => b.felt - a.felt).slice(0, 4).sort((a, b) => a.t - b.t); if (mine.length < 2) return undefined;
  const id = `tale:${p.id}:${mine[0]!.t}`; if ((p.tales ?? []).some(x => x.id === id)) return undefined;
  const beats: Beat[] = mine.map(r => { const o = rel(w, p, r.ref); return { c: r.cause, v: (POS.has(r.cause) ? 1 : -1) * c01(r.felt || 0.5), o: o === 'foe' && !REL.has(r.cause) ? 'stranger' : o, ...(r.ref ? { w: r.ref } : {}) }; });
  return { id, shape: shapeOf(beats), beats, of: p.id, gen: 0, t: tick, heard: 0, told: 0, merged: 0 };
}
/** How well a tale fits what she wants from this telling. */
function fit(t: Tale, m: Record<Motive, number>): number {
  const n = t.beats.length, vivid = t.beats.reduce((a, b) => a + Math.abs(b.v), 0) / n, neg = t.beats.filter(b => b.v < 0).length / n, near = t.beats.filter(b => b.o === 'kin' || b.o === 'friend').length / n, foe = t.beats.filter(b => b.o === 'foe').length / n;
  return m.teach * (neg + (t.moral ? 0.3 : 0)) + m.impress * (vivid + 0.15 * n + 0.2 * Math.min(2, t.beats.reduce((a, b) => a + (b.flair ?? 0), 0))) + m.bond * (near + 0.3 * (1 - neg)) + m.persuade * (foe + 0.3 * neg) - 0.12 * t.told;
}
/** The telling changes it as the teller wants it changed, and as the hearer keeps it. */
function retell(w: NativeCivilization, a: NativePerson, b: NativePerson, t: Tale, ms: Motive[], tick: number): Tale {
  let beats = t.beats.map(x => ({ ...x })), moral = t.moral; const drop = (keepEnds = true) => { if (beats.length < 3) return; let k = -1, lo = 9; beats.forEach((x, i) => { if (keepEnds && (i === 0 || i === beats.length - 1)) return; if (Math.abs(x.v) < lo) { lo = Math.abs(x.v); k = i; } }); if (k >= 0) beats.splice(k, 1); };
  for (const m of ms) {
    if (m === 'teach') { moral ??= beats.reduce((s, x) => s + x.v, 0) < 0 ? 'warn' : 'hold'; if (beats.length > 3) drop(); }
    else if (m === 'impress') { const top = beats.reduce((x, y) => Math.abs(y.v) > Math.abs(x.v) ? y : x); top.flair = Math.min(2, (top.flair ?? 0) + 1); top.v = c11(top.v * 1.15); if (beats.length > 4) drop(false); }
    else if (m === 'bond') { for (const x of beats) if (x.v < 0) x.v *= 0.9; if (beats.length > 4 && beats.some(x => x.o === 'stranger')) beats.splice(beats.findIndex(x => x.o === 'stranger'), 1); }
    else if (m === 'persuade') { const k = beats.findIndex(x => REL.has(x.c) && x.o !== 'foe' && x.o !== 'self'); if (k >= 0 && u(w, 'shift', a.id, b.id, tick) < 0.5) beats[k]!.o = 'foe'; for (const x of beats) if (x.o === 'foe') x.v = c11(x.v * 1.1); moral = 'blame'; }
  }
  if (beats.length > 4 && u(w, 'tire', a.id, b.id, tick) < TALES.TIRE) drop(false);
  const ret = lensOf(w, b).retention; if (beats.length > 2 && u(w, 'forget', a.id, b.id, tick) < TALES.FORGET * (1 - ret)) drop(false);
  if (moral === 'blame' && !beats.some(x => REL.has(x.c))) moral = beats.reduce((q, x) => q + x.v, 0) < 0 ? 'warn' : 'hold';
  const gen = t.gen + 1; if (gen >= 2) for (const x of beats) delete x.w;
  let out: Tale = { ...t, beats, moral, shape: shapeOf(beats), from: a.id, gen, t: tick, heard: 0, told: 0, why: ms };
  if (moral === undefined) delete (out as { moral?: unknown }).moral;
  // joined to one she already holds that shares a cause: the plot grows
  const held = (b.tales ?? []).find(x => x.of !== t.of && x.beats.some(y => beats.some(z => z.c === y.c)));
  if (held && out.beats.length < TALES.MAXBEATS && u(w, 'merge', a.id, b.id, tick) < TALES.MERGE * (1 + (ms.includes('impress') || ms.includes('teach') ? 0.5 : 0))) {
    const add = held.beats.filter(y => !out.beats.some(z => z.c === y.c && z.o === y.o)).map(x => ({ ...x })); const joined = [...out.beats, ...add].slice(0, TALES.MAXBEATS);
    out = { ...out, beats: joined, shape: shapeOf(joined), merged: Math.max(out.merged, held.merged) + 1, id: `${t.id}+${held.id}`.slice(0, 80) }; b.tales = (b.tales ?? []).filter(x => x !== held);
  }
  return out;
}
function hold(p: NativePerson, t: Tale) {
  const L = (p.tales ??= []); const i = L.findIndex(x => x.id === t.id || (x.of === t.of && x.beats[0]?.c === t.beats[0]?.c && Math.abs(x.t - t.t) < 4000)); if (i >= 0) { L[i]!.heard++; return; }
  L.push(t); if (L.length > TALES.HELD) { L.sort((a, b) => (b.heard * 0.5 + b.t / 1000 + (b.merged ? 1 : 0)) - (a.heard * 0.5 + a.t / 1000 + (a.merged ? 1 : 0))); L.length = TALES.HELD; }
}
export function stepTales(w: NativeCivilization, tick: number) {
  if (!TALES.on || tick % TALES.EVERY) return; const live = w.people.filter(p => p.diedAt === undefined), by = new Map<string, NativePerson[]>(); for (const p of live) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const log = (w.tellings ??= []);
  for (const a of live) { if (juvenile(a, tick)) continue; const own = compose(w, a, tick); if (own) hold(a, own);
    const soc = traitOf(w, a, 'sociability'); if (!a.tales?.length || u(w, 'go', a.id, tick) > TALES.TELL * (0.6 + 0.4 * c01(0.5 + 0.2 * soc) * 2)) continue;
    const mates = (by.get(a.siteId) ?? []).filter(q => q.id !== a.id); if (!mates.length) continue; const ms = why(w, a, tick, ''), m = motivesOf(w, a, tick);
    // whom: to teach, her children; to bond, the one she is nearest; to impress, as many as are by; to persuade, one she trusts
    const aff = (q: NativePerson) => w.affinity?.[`${a.id}>${q.id}`] ?? 0, kin = (q: NativePerson) => (q.parentIds ?? []).includes(a.id) || (a.home !== undefined && q.home === a.home);
    const score = (q: NativePerson) => (ms.includes('teach') && kin(q) ? 1.5 : 0) + (ms.includes('teach') && juvenile(q, tick) ? 0.7 : 0) + (ms.includes('bond') ? 1.2 * aff(q) : 0) + (ms.includes('persuade') ? aff(q) : 0) + 0.8 * u(w, 'who', a.id, q.id, tick);
    const hearers = [...mates].sort((x, y) => score(y) - score(x)).slice(0, ms.includes('impress') ? 3 : 1);
    const tale = [...a.tales].sort((x, y) => fit(y, m) - fit(x, m))[0]!;
    for (const b of hearers) { if ((b.tales ?? []).some(x => x.id === tale.id && x.from === a.id)) continue; hold(b, retell(w, a, b, tale, ms, tick)); tale.told++; if (log.length < TALES.LOG) log.push([tick, a.id, b.id, tale.id, ms.map(k => k[0]).join(''), tale.gen + 1]); }
  }
  if (tick % (TALES.EVERY * 6) === 0) { const plots: Record<string, { n: number; max: number }> = {}; for (const p of live) for (const t of p.tales ?? []) { const e = (plots[t.shape] ??= { n: 0, max: 0 }); e.n++; e.max = Math.max(e.max, t.gen); }
    w.plots = Object.fromEntries(Object.entries(plots).sort((x, y) => y[1].n - x[1].n).slice(0, 60)); }
}

// ---- Telling, as she says it now --------------------------------------------------------------------------------------------------
const WHO: Record<Beat['o'], string> = { self: 'one of them', kin: 'one of their own blood', friend: 'a friend', foe: 'one who was no friend', stranger: 'a stranger' };
const DID: Record<string, string> = { betrayal: 'turned on them', shame: 'shamed them', rejection: 'turned them away', rivalry: 'set themselves over them', failure: 'let them down', loss: 'died, and they were left', kindness: 'did well by them', gain: 'brought them something', birth: 'brought a child', mastery: 'showed what they could do', hardship: 'a hard season came', levy: 'something was taken from them' };
const MORAL: Record<string, string> = { warn: 'So I do not trust a good thing before I see how it ends', hold: 'So I hold close what has been given me', blame: 'And the fault was theirs, not the one who was wronged' };
const name = (w: NativeCivilization, id?: string) => id ? w.people.find(q => q.id === id)?.name : undefined;
const cap = (s: string) => s ? s[0]!.toUpperCase() + s.slice(1) : s;
/** A tale she holds, told as it came to her: from whom, and what it has become. */
export function taleOf(w: NativeCivilization, p: NativePerson, listener?: string): Pursuit | undefined {
  if (!TALES.on || !p.tales?.length) return undefined; const m = motivesOf(w, p, w.ticks), pool = p.tales.filter(t => t.gen > 0), t = [...(pool.length ? pool : p.tales)].sort((x, y) => fit(y, m) - fit(x, m) + 0.2 * (u(w, 'pk', p.id, x.id) - u(w, 'pk', p.id, y.id)))[0]!;
  const src = name(w, t.from), org = t.gen === 1 ? name(w, t.of) : undefined, head = t.gen === 0 ? '' : `${src ? cap(src) : 'Someone'} told me this${org ? `, and had it from ${org}` : t.gen > 1 ? ', and had it from another, who had it from another' : ''}. `;
  const subj = (b: Beat) => b.w && name(w, b.w) ? name(w, b.w)! : WHO[b.o], parts = t.beats.map((b, i) => { const s = subj(b), v = DID[b.c] ?? b.c; const body = b.c === 'hardship' || b.c === 'levy' ? v : `${s} ${v}`; const top = Math.max(...t.beats.map(x => x.flair ?? 0)), dress = top > 0 && (b.flair ?? 0) === top && t.beats.indexOf(b) === t.beats.findIndex(x => (x.flair ?? 0) === top) ? (top >= 2 ? ', and all who saw it spoke of it' : ', and it was not a small thing') : ''; return `${i === 0 ? cap(body) : `${['Then', 'After that', 'Not long after', 'In the end'][Math.min(i - 1, 3)]}, ${body}`}${dress}`; });
  return { kind: 'tale', w: 0.9 + 0.1 * Math.min(3, t.gen) + 0.05 * Math.min(4, t.merged), say: `${head}${parts.join('. ')}.${t.moral ? ` ${MORAL[t.moral]}.` : ''}`, ask: 'Have you heard it told another way?', ids: [t.id] };
}
