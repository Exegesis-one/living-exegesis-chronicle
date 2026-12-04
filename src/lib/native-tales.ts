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
import { trustIn } from './native-counsel';
import { rewardPower } from './native-mind';
import { lensOf } from './native-inner';
import { juvenile } from './native-grammar';
import { WAYS } from './native-social-voice';
import { amt, PROB } from './native-story';
import { hash } from './library';

export const TALES = { on: false, EVERY: 40, TELL: 0.22, HELD: 6, WINDOW: 1600, LOG: 20000, MERGE: 0.12, FORGET: 0.25, MAXBEATS: 5, TIRE: 0.5, MEM: 4, MEMFADE: 0.985, CHFADE: 0.97 };
export type Motive = 'teach' | 'impress' | 'bond' | 'persuade';
const MOTIVES: Motive[] = ['teach', 'impress', 'bond', 'persuade'];
/** One beat of a tale: what happened (cause), how it went for the one it happened to (v), the part the other played (o), the name while it is still remembered (w), and how much it has been dressed (flair). */
export interface Beat { /** the deed itself, while it is remembered (see native-film What) */ d?: { a: string; n?: number; dom?: string; th?: string; pr?: string; rl?: string }; c: Cause; v: number; o: 'self' | 'kin' | 'friend' | 'foe' | 'stranger'; w?: string; flair?: number }
/** A memory of a telling: heard or told (k), when, with whom, on what occasion, how deeply it went in (s). */
export interface Mem { k: 'h' | 't' | 'r'; t: number; who?: string; occ: Occ; s: number }
export type Occ = 'rear' | 'grief' | 'quarrel' | 'crowd' | 'hard' | 'idle';
export interface Tale { /** doubts the tellers have put on it */ dbt?: number; ch?: number; mem?: Mem[]; id: string; shape: string; beats: Beat[]; of: string; from?: string; gen: number; t: number; heard: number; told: number; merged: number; moral?: 'warn' | 'hold' | 'blame'; why?: Motive[] }
/** [tick, teller, hearer, tale id, motives, generation] */
export type Telling = [number, string, string, string, string, number, string, number];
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
  const beats: Beat[] = mine.map(r => { const o = rel(w, p, r.ref); return { c: r.cause, v: (POS.has(r.cause) ? 1 : -1) * c01(r.felt || 0.5), o: o === 'foe' && !REL.has(r.cause) ? 'stranger' : o, ...(r.ref ? { w: r.ref } : {}), ...(r.what ? { d: { a: r.what.act, ...(r.what.n !== undefined ? { n: r.what.n } : {}), ...(r.what.domain ? { dom: r.what.domain } : {}), ...(r.what.thing ? { th: r.what.thing } : {}), ...(r.what.problem ? { pr: r.what.problem } : {}), ...(r.what.rel ? { rl: r.what.rel } : {}) } } : {}) }; });
  return { id, shape: shapeOf(beats), beats, of: p.id, gen: 0, t: tick, heard: 0, told: 0, merged: 0 };
}
/** How well a tale fits what she wants from this telling. */
function fit(t: Tale, m: Record<Motive, number>): number {
  const n = t.beats.length, vivid = t.beats.reduce((a, b) => a + Math.abs(b.v), 0) / n, neg = t.beats.filter(b => b.v < 0).length / n, near = t.beats.filter(b => b.o === 'kin' || b.o === 'friend').length / n, foe = t.beats.filter(b => b.o === 'foe').length / n;
  return m.teach * (neg + (t.moral ? 0.3 : 0)) + m.impress * (vivid + 0.15 * n + 0.2 * Math.min(2, t.beats.reduce((a, b) => a + (b.flair ?? 0), 0))) + m.bond * (near + 0.3 * (1 - neg)) + m.persuade * (foe + 0.3 * neg) - 0.12 * t.told;
}
/** How she sees and keeps and doubts, against the rest of the living: her lens facets as deviations from the people around her. Her telling is made of these. */
type VL = { acu: number; ret: number; opn: number; sec: number; cred: number; skep: number; ant: number; refl: number };
let VLC: { era: number; w: NativeCivilization; by: Map<string, VL> } | undefined;
const FAC = ['acuity', 'retention', 'openness', 'security', 'credulity', 'skepticism', 'anticipation', 'reflexivity'] as const;
/** Her place among the living on each facet, as a rank (so a facet most people have at the ceiling, or nearly all at one value, still tells who is above and who is below). Memory is read from what she practises: what she has gone over, and what she has told. */
export function voiceLens(w: NativeCivilization, p: NativePerson): VL {
  const era = Math.floor(w.ticks / 960); if (!VLC || VLC.era !== era || VLC.w !== w) { const live = w.people.filter(q => q.diedAt === undefined), by = new Map<string, VL>(), raw = live.map(q => { const l = lensOf(w, q), pr = Object.values(q.rehearsed ?? {}).reduce((a: number, b) => a + (b as number), 0); return { id: q.id, v: { ...l, retention: 0.5 * l.retention + 0.35 * Math.min(1, pr / 150) + 0.15 * Math.min(1, (q.tales ?? []).reduce((a, t) => a + t.told, 0) / 20) } as Record<string, number> }; });
    const zs = {} as Record<string, Map<string, number>>; for (const k of FAC) { const vs = raw.map(r => r.v[k]!).sort((a, b) => a - b), n = vs.length, m = new Map<string, number>(); for (const r of raw) { const lo = vs.filter(x => x < r.v[k]!).length, hi = vs.filter(x => x <= r.v[k]!).length; m.set(r.id, ((lo + hi) / 2 / n - 0.5) * 3.4); } zs[k] = m; }
    for (const r of raw) by.set(r.id, { acu: zs.acuity!.get(r.id)!, ret: zs.retention!.get(r.id)!, opn: zs.openness!.get(r.id)!, sec: zs.security!.get(r.id)!, cred: zs.credulity!.get(r.id)!, skep: zs.skepticism!.get(r.id)!, ant: zs.anticipation!.get(r.id)!, refl: zs.reflexivity!.get(r.id)! }); VLC = { era, w, by }; }
  return VLC.by.get(p.id) ?? { acu: 0, ret: 0, opn: 0, sec: 0, cred: 0, skep: 0, ant: 0, refl: 0 };
}
/** What her tales have made her wary of: the weight of the warnings she has been deeply told. It lowers how far she opens to others (native-disclosure.ts). */
export function waryOf(p: NativePerson): number { if (!TALES.on) return 0; return Math.min(0.4, (p.tales ?? []).filter(t => t.moral === 'warn').reduce((a, t) => a + 0.12 * Math.min(1.5, (t.mem ?? []).reduce((x, m) => x + (m.k === 'h' ? m.s : 0), 0)), 0)); }
/** The telling changes it as the teller wants it changed, and as the hearer keeps it. */
function retell(w: NativeCivilization, a: NativePerson, b: NativePerson, t: Tale, ms: Motive[], tick: number, depth = 0.5): Tale {
  let beats = t.beats.map(x => ({ ...x })), moral = t.moral; const drop = (keepEnds = true) => { if (beats.length < 3) return; let k = -1, lo = 9; beats.forEach((x, i) => { if (keepEnds && (i === 0 || i === beats.length - 1)) return; if (Math.abs(x.v) < lo) { lo = Math.abs(x.v); k = i; } }); if (k >= 0) beats.splice(k, 1); };
  for (const m of ms) {
    if (m === 'teach') { moral ??= beats.reduce((s, x) => s + x.v, 0) < 0 ? 'warn' : 'hold'; if (beats.length > 3) drop(); }
    else if (m === 'impress') { const top = beats.reduce((x, y) => Math.abs(y.v) > Math.abs(x.v) ? y : x); top.flair = Math.min(2, (top.flair ?? 0) + 1); top.v = c11(top.v * 1.15); if (beats.length > 4) drop(false); }
    else if (m === 'bond') { for (const x of beats) if (x.v < 0) x.v *= 0.9; if (beats.length > 4 && beats.some(x => x.o === 'stranger')) beats.splice(beats.findIndex(x => x.o === 'stranger'), 1); }
    else if (m === 'persuade') { const k = beats.findIndex(x => REL.has(x.c) && x.o !== 'foe' && x.o !== 'self'); if (k >= 0 && u(w, 'shift', a.id, b.id, tick) < 0.5) beats[k]!.o = 'foe'; for (const x of beats) if (x.o === 'foe') x.v = c11(x.v * 1.1); moral = 'blame'; }
  }
  if (beats.length > 4 && u(w, 'tire', a.id, b.id, tick) < TALES.TIRE) drop(false);
  const va = voiceLens(w, a), vb = voiceLens(w, b); for (const x of beats) if (x.d && depth < 0.7 && ((va.acu < -0.3 && u(w, 'dacu', a.id, x.c, tick) < 0.12 - 0.06 * va.acu) || (depth < 0.5 && vb.ret < -0.3 && u(w, 'dret', b.id, x.c, tick) < 0.08 - 0.04 * vb.ret))) delete x.d;
  let dbt = t.dbt ?? 0; if (va.skep > 0.4 && u(w, 'dbt', a.id, b.id, tick) < 0.5) dbt++; else if (dbt > 0 && u(w, 'cl', a.id, b.id, tick) < (va.cred > 0.4 ? 0.5 : 0.3)) dbt--;
  const ret = lensOf(w, b).retention; if (beats.length > 2 && depth < 0.7 && u(w, 'forget', a.id, b.id, tick) < TALES.FORGET * (1 - ret) * (1.6 - 1.2 * depth)) drop(false);
  if (moral === 'blame' && !beats.some(x => REL.has(x.c))) moral = beats.reduce((q, x) => q + x.v, 0) < 0 ? 'warn' : 'hold';
  const gen = t.gen + 1; if (gen >= 2) for (const x of beats) delete x.w;
  let out: Tale = { ...t, beats, moral, shape: shapeOf(beats), from: a.id, gen, t: tick, heard: 0, told: 0, why: ms, mem: [], ...(dbt ? { dbt } : {}) }; delete (out as { ch?: unknown }).ch;
  if (moral === undefined) delete (out as { moral?: unknown }).moral;
  // joined to one she already holds that shares a cause: the plot grows
  const held = (b.tales ?? []).find(x => x.of !== t.of && x.beats.some(y => beats.some(z => z.c === y.c)));
  if (held && out.beats.length < TALES.MAXBEATS && u(w, 'merge', a.id, b.id, tick) < TALES.MERGE * (1 + (ms.includes('impress') || ms.includes('teach') ? 0.5 : 0))) {
    const add = held.beats.filter(y => !out.beats.some(z => z.c === y.c && z.o === y.o)).map(x => ({ ...x })); const joined = [...out.beats, ...add].slice(0, TALES.MAXBEATS);
    out = { ...out, beats: joined, shape: shapeOf(joined), merged: Math.max(out.merged, held.merged) + 1, id: `${t.id}+${held.id}`.slice(0, 80) }; b.tales = (b.tales ?? []).filter(x => x !== held);
  }
  return out;
}
/** How much a tale matters to the one who holds it: what it charges her with and how deeply she was told it. */
const weight = (t: Tale) => (t.ch ?? 0) + (t.mem ?? []).reduce((a, m) => a + m.s, 0) + 0.3 * Math.min(1, t.heard) + (t.merged ? 0.2 : 0);
function hold(p: NativePerson, t: Tale) {
  const L = (p.tales ??= []); const i = L.findIndex(x => x.id === t.id || (x.of === t.of && x.beats[0]?.c === t.beats[0]?.c && Math.abs(x.t - t.t) < 4000));
  if (i >= 0) { const o = L[i]!; o.heard++; o.mem = [...(o.mem ?? []), ...(t.mem ?? [])].sort((a, b) => b.s - a.s).slice(0, TALES.MEM); o.ch = c01((o.ch ?? 0) + 0.1); return; }
  L.push(t); if (L.length > TALES.HELD) { L.sort((a, b) => weight(b) - weight(a)); L.length = TALES.HELD; }
}
const note = (t: Tale, m: Mem) => { (t.mem ??= []).push(m); if (t.mem.length > TALES.MEM) { t.mem.sort((a, b) => b.s - a.s); t.mem.length = TALES.MEM; } };
/** What a tale is about for her now: the causes in her own latest reactions, so a tale told to her may speak to what she is living. */
const living = (w: NativeCivilization, p: NativePerson, tick: number) => new Set((w.reactions ?? []).filter(r => r.who === p.id && tick - r.t < 1200).map(r => r.cause as string));
const resonance = (t: Tale, lv: Set<string>) => { if (!lv.size) return 0; let n = 0; for (const b of t.beats) if (lv.has(b.c)) n++; return Math.min(1, n / 2); };
/** The reason to tell, if there is one: the occasion, how strong it is, the motives it calls up, whom it is for, and the cause a fitting tale is about. */
function occasion(w: NativeCivilization, a: NativePerson, mates: NativePerson[], tick: number): { occ: Occ; str: number; mot: Motive[]; to: NativePerson[]; cause?: string } {
  const kids = mates.filter(q => juvenile(q, tick) && ((q.parentIds ?? []).includes(a.id) || (a.home !== undefined && q.home === a.home)));
  const mine = (w.reactions ?? []).filter(r => r.who === a.id && tick - r.t < 800).sort((x, y) => y.felt - x.felt);
  const quarrel = mine.find(r => REL.has(r.cause)), grief = w.people.some(q => q.diedAt !== undefined && tick - q.diedAt < 240 && q.siteId === a.siteId && (w.affinity?.[`${a.id}>${q.id}`] ?? 0) > 0.3);
  const adults = mates.filter(q => !juvenile(q, tick)), hard = (a.load ?? 0) > 0.6 && mates.filter(q => (q.load ?? 0) > 0.6).length >= 2;
  const aff = (q: NativePerson) => w.affinity?.[`${a.id}>${q.id}`] ?? 0, near = [...adults].sort((x, y) => aff(y) - aff(x));
  if (kids.length) { const kl = kids.map(k => (w.reactions ?? []).filter(r => r.who === k.id && tick - r.t < 1200).sort((x, y) => y.felt - x.felt)[0]?.cause).find(Boolean); if (u(w, 'rear', a.id, tick) < (kl ? 0.35 : 0.12)) return { occ: 'rear', str: 0.9, mot: ['teach'], to: kids.slice(0, 2), ...(kl ? { cause: kl } : {}) }; }
  if (grief) return { occ: 'grief', str: 1, mot: ['bond', 'teach'], to: near.slice(0, 2), cause: 'loss' };
  if (quarrel && near.length > 1) return { occ: 'quarrel', str: 0.8, mot: ['persuade'], to: near.filter(q => q.id !== quarrel.ref).slice(0, 1), cause: quarrel.cause };
  if (adults.length >= 6 && u(w, 'crowd', a.id, tick) < 0.35) return { occ: 'crowd', str: 0.6, mot: ['impress'], to: adults.slice(0, 5) };
  if (hard) return { occ: 'hard', str: 0.7, mot: ['bond'], to: near.slice(0, 2), cause: 'hardship' };
  return { occ: 'idle', str: 0.2, mot: [], to: near.slice(0, 1) };
}
/** How a tale suits an occasion: its cause is the one in question, and how well it fits what she wants from it. */
const suit = (t: Tale, cause: string | undefined, m: Record<Motive, number>) => fit(t, m) + (cause && t.beats.some(b => b.c === cause) ? 0.8 : 0) + 0.8 * (t.ch ?? 0);
export function stepTales(w: NativeCivilization, tick: number) {
  if (!TALES.on || tick % TALES.EVERY) return; const live = w.people.filter(p => p.diedAt === undefined), by = new Map<string, NativePerson[]>(); for (const p of live) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const log = (w.tellings ??= []);
  for (const a of live) { for (const t of a.tales ?? []) { t.ch = (t.ch ?? 0) * TALES.CHFADE; for (const m of t.mem ?? []) m.s *= TALES.MEMFADE; t.mem = t.mem?.filter(m => m.s > 0.04); }
    if (juvenile(a, tick)) continue; const own = compose(w, a, tick); if (own) { own.ch = c01(own.beats.reduce((x, b) => x + Math.abs(b.v), 0) / own.beats.length); hold(a, own); }
    // recall: what she is living now stirs the tales she holds that speak to it
    const lv = living(w, a, tick); for (const t of a.tales ?? []) { const r = resonance(t, lv); if (r > 0 && u(w, 'recall', a.id, t.id, tick) < 0.15 * r) { t.ch = c01((t.ch ?? 0) + 0.2 * r); for (const rx of (w.reactions ?? []).filter(q => q.who === a.id && tick - q.t < 1200 && q.what)) { const bt = t.beats.find(x => x.c === rx.cause && !x.d); if (bt && u(w, 'fill', a.id, t.id, tick) < 0.4) bt.d = { a: rx.what!.act, ...(rx.what!.n !== undefined ? { n: rx.what!.n } : {}), ...(rx.what!.domain ? { dom: rx.what!.domain } : {}), ...(rx.what!.thing ? { th: rx.what!.thing } : {}), ...(rx.what!.problem ? { pr: rx.what!.problem } : {}), ...(rx.what!.rel ? { rl: rx.what!.rel } : {}) }; }
      const h = (t.mem ?? []).sort((x, y) => y.s - x.s)[0]; if (h) { h.s = c01(h.s + 0.1); note(t, { k: 'r', t: tick, occ: h.occ, s: 0.3 * r }); } } }
    if (!a.tales?.length) continue; const mates = (by.get(a.siteId) ?? []).filter(q => q.id !== a.id); if (!mates.length) continue;
    const oc = occasion(w, a, mates, tick), top = Math.max(...a.tales.map(t => t.ch ?? 0)), soc = c01(0.5 + 0.2 * traitOf(w, a, 'sociability'));
    if (!oc.to.length || u(w, 'go', a.id, tick) > TALES.TELL * (0.4 + oc.str + top) * (0.5 + soc)) continue;
    const m = motivesOf(w, a, tick), ms = [...new Set<Motive>([...oc.mot, ...why(w, a, tick, oc.occ)])].slice(0, 3);
    const tale = [...a.tales].sort((x, y) => suit(y, oc.cause, m) - suit(x, oc.cause, m))[0]!, n = oc.to.length, att = 1 / Math.sqrt(n); let landed = 0;
    for (const b of oc.to) {
      if ((b.tales ?? []).some(x => x.id === tale.id && x.from === a.id)) continue;
      // reception: trust in the teller, how new it is, and how it speaks to what the hearer is living
      const novel = (b.tales ?? []).some(x => x.of === tale.of && x.beats[0]?.c === tale.beats[0]?.c) ? 0.2 : 1, res = resonance(tale, living(w, b, tick)), trust = trustIn(w, b.id, a.id), open = lensOf(w, b).openness;
      const r = c01(0.45 * trust + 0.25 * novel + 0.35 * res + 0.2 * open + 0.3 * (w.affinity?.[`${b.id}>${a.id}`] ?? 0) - 0.3);
      const s = c01((0.2 + 0.35 * r + 0.3 * res + 0.2 * (oc.str > 0.75 ? 1 : 0) + 0.15 * c01(b.load ?? 0)) * Math.pow(att, 0.5) * (juvenile(b, tick) && oc.occ === 'rear' ? 1.3 : 1));
      if (r > 0.3) { const got = retell(w, a, b, tale, ms, tick, s); note(got, { k: 'h', t: tick, who: a.id, occ: oc.occ, s }); got.ch = 0.4 * s; hold(b, got); landed += r;
        // what a tale leaves in one who has taken it in: a warning leaves some watchfulness, a keeping some steadiness
        if (s > 0.4 && b.mind) { const W = b.mind.world; if (got.moral === 'warn') W.kind = c11(W.kind - 0.04 * s); else if (got.moral === 'hold') W.kind = c11(W.kind + 0.03 * s); }
        if (s > 0.3 && got.gen === 1) for (const x of got.beats) { const R = x.w ? b.regard?.[x.w] : undefined; if (R && x.v < 0 && REL.has(x.c)) R.felt = c11(R.felt - 0.08 * s * trust); else if (R && x.v > 0) R.felt = c11(R.felt + 0.05 * s * trust); }
        if (s > 0.4 && b.film) { const f = b.film as Record<string, number>, k = got.moral === 'warn' ? 'anticipation' : 'security'; f[k] = Math.max(-1, Math.min(1, (f[k] ?? 0) + (got.moral === 'warn' ? 0.02 : 0.015) * s)); } }
      if (log.length < TALES.LOG) log.push([tick, a.id, b.id, tale.id, ms.map(k => k[0]).join(''), tale.gen + 1, oc.occ, Math.round(r * 100) / 100]);
      tale.told++; }
    // what the telling did for her: it eased what she carried; if it landed it was worth telling again and paid her; if not, less so
    const avg = landed / n; tale.ch = (tale.ch ?? 0) * (0.5 + 0.3 * (1 - avg)); if (tale.of === a.id && (a.load ?? 0) > 0) a.load = (a.load ?? 0) * (1 - 0.04 * avg);
    note(tale, { k: 't', t: tick, who: oc.to[0]!.id, occ: oc.occ, s: avg }); if (avg > 0.55 && ms.includes('impress') && a.mind) rewardPower(a, a.mind, 0.15 * avg); if (avg > 0.5 && ms.includes('bond')) for (const b of oc.to) { const k = `${a.id}>${b.id}`, af = (w.affinity ??= {}); af[k] = c01((af[k] ?? 0) + 0.01 * avg); }
  }
  if (tick % (TALES.EVERY * 6) === 0) { const plots: Record<string, { n: number; max: number }> = {}; for (const p of live) for (const t of p.tales ?? []) { const e = (plots[t.shape] ??= { n: 0, max: 0 }); e.n++; e.max = Math.max(e.max, t.gen); }
    w.plots = Object.fromEntries(Object.entries(plots).sort((x, y) => y[1].n - x[1].n).slice(0, 60)); }
}

// ---- Telling, as she says it now --------------------------------------------------------------------------------------------------
const OCC: Record<Occ, string> = { rear: 'when I was small', grief: 'when we had lost someone', quarrel: 'in the midst of a quarrel', crowd: 'at a gathering', hard: 'in a hard season', idle: 'one evening' };
const WHO: Record<Beat['o'], string> = { self: 'one of them', kin: 'one of their own blood', friend: 'a friend', foe: 'one who was no friend', stranger: 'a stranger' };
const DID: Record<string, string> = { betrayal: 'turned on them', shame: 'shamed them', rejection: 'turned them away', rivalry: 'set themselves over them', failure: 'let them down', loss: 'died, and they were left', kindness: 'did well by them', gain: 'brought them something', birth: 'brought a child', mastery: 'showed what they could do', hardship: 'a hard season came', levy: 'something was taken from them' };
const MORAL: Record<string, string> = { warn: 'So I do not trust a good thing before I see how it ends', hold: 'So I hold close what has been given me', blame: 'And the fault was theirs, not the one who was wronged' };
const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const name = (w: NativeCivilization, id?: string) => id ? w.people.find(q => q.id === id)?.name : undefined;
const cap = (s: string) => s ? s[0]!.toUpperCase() + s.slice(1) : s;
const THIRD = (b: Beat, w: NativeCivilization): string | undefined => { const d = b.d; if (!d) return undefined; const way = WAYS[d.dom ?? ''] ?? d.dom ?? 'the work';
  switch (d.a) { case 'kept': return `kept ${amt(d.n)} of what had been put together`; case 'found': return 'found out what was being kept from them'; case 'tried': return `was found keeping back ${amt(d.n)} of what had been made`;
    case 'withheld': return `kept back their way of ${way}`; case 'exceed': return `took their way of ${way} and bettered it`; case 'display': return 'raised their house above the rest'; case 'shared': return `shared ${amt(d.n)} of what had been made`;
    case 'advised': return `gave a way for ${PROB[d.pr ?? ''] ?? d.pr ?? 'it'} that did not hold`; case 'born': return 'was born'; case 'weakened': return 'was brought low'; case 'store': return `saw their store grow by ${amt(d.n)}`; case 'levy': return `had ${amt(d.n)} of their store taken`; case 'made': return 'made a new way';
    case 'died': return `died${d.rl === 'housemate' && b.o !== 'kin' ? ', who shared their roof' : ''}, and they were left`; default: return undefined; } };
/** A tale she holds, told as it came to her, in her own way: what she keeps of the deed (acuity), how exactly she dates it (retention), whether she vouches for it (credulity, skepticism), what it brings to mind (openness), where she sees it going (anticipation),
 *  what she says of her own part in it (reflexivity), and how easily she tells it (security) are her lens against the others around her, and the sentence is made of them. */
export function taleOf(w: NativeCivilization, p: NativePerson, listener?: string): Pursuit | undefined {
  if (!TALES.on || !p.tales?.length) return undefined; const m = motivesOf(w, p, w.ticks), V = voiceLens(w, p), pool = p.tales.filter(t => t.gen > 0), t = [...(pool.length ? pool : p.tales)].sort((x, y) => fit(y, m) - fit(x, m) + 0.2 * (u(w, 'pk', p.id, x.id) - u(w, 'pk', p.id, y.id)))[0]!;
  const src = name(w, t.from), org = t.gen === 1 && t.of !== t.from ? name(w, t.of) : undefined, hm = (t.mem ?? []).filter(x => x.k === 'h').sort((x, y) => y.s - x.s)[0], fm = (t.mem ?? []).find(x => x.k === 't' && x.s < 0.25), yr = hm ? Math.round((w.ticks - hm.t) / 960) : 0, deep = !!hm && hm.s > 0.8 && V.ret > -0.3;
  // when: the exact year back for one who keeps things; "a while back" for one who does not
  const when = hm ? `${OCC[hm.occ]}${V.ret > 0.2 && yr > 0 ? `, ${yr === 1 ? 'a year back' : `${yr} years back`}` : V.ret < -0.2 && yr > 1 ? ', a good while back' : ''}` : '';
  const vouch = V.cred > 0.4 && V.skep < 0.2, doubt = (t.dbt ?? 0) >= 2 || V.skep > 0.5, tellerBad = t.from ? (p.regard?.[t.from]?.est?.honest ?? 0) < -0.2 : false;
  const head = [t.gen === 0 ? (fm ? 'I told this once and they made little of it.' : '') : vouch && !deep ? '' : `${src ? cap(src) : 'Someone'} told me this${when ? ` ${when}` : ''}${org && V.ret > -0.3 ? `, and had it from ${org}` : t.gen > 1 && V.ret > 0 ? ', and had it from another, who had it from another' : ''}${deep ? '. I have not lost a word of it' : ''}.`, V.sec < -0.4 && (p.load ?? 0) > 0.4 ? 'I do not tell it easily.' : ''].filter(Boolean).join(' ');
  const subj = (b: Beat) => b.w && name(w, b.w) ? name(w, b.w)! : WHO[b.o], top = Math.max(...t.beats.map(x => x.flair ?? 0)), first = t.beats.findIndex(x => (x.flair ?? 0) === top);
  // a keen eye keeps the deed; a dull one has only the kind of thing it was, and a run of the same is told as one
  const beats: { b: Beat; again: boolean }[] = []; for (const b of t.beats) { const pv = beats.at(-1); if (V.acu < -0.3 && pv && pv.b.c === b.c && pv.b.o === b.o) { pv.again = true; continue; } beats.push({ b, again: false }); }
  const parts = beats.map(({ b, again }, i) => { const s = subj(b), deed = V.acu > -0.2 ? THIRD(b, w) : undefined, v = DID[b.c] ?? b.c, body = deed ? (b.c === 'hardship' || b.c === 'levy' || /^(was|saw|had|died)/.test(deed) && b.c !== 'betrayal' ? `${s} ${deed}` : `${s} ${deed}`) : b.c === 'hardship' || b.c === 'levy' ? v : `${s} ${v}`;
    const dress = top > 0 && i >= 0 && t.beats.indexOf(b) === first ? (top >= 2 ? ', and all who saw it spoke of it' : ', and it was not a small thing') : '', rep = again ? ', and again after that' : '';
    return `${i === 0 ? cap(body) : `${['Then', 'After that', 'Not long after', 'In the end'][Math.min(i - 1, 3)]}, ${body}`}${rep}${dress}`; });
  // the tail: what she brings to mind, where she sees it going, her own part in it, and whether she would swear to it
  const tail: string[] = [];
  if (V.opn > 0.1) { const other = p.tales.find(x => x !== t && x.beats.some(b => !t.beats.some(y => y.c === b.c))); if (other) { const ob = other.beats.find(b => !t.beats.some(y => y.c === b.c))!; tail.push(`It puts me in mind of another I was told, where ${ob.w && name(w, ob.w) ? name(w, ob.w) : WHO[ob.o]} ${THIRD(ob, w) ?? DID[ob.c] ?? ob.c}`); } }
  if (V.ant > 0.4) { const nx = Object.entries(w.plots ?? {}).filter(([k]) => k.startsWith(`${t.shape}>`)).sort((x, y) => y[1].n - x[1].n)[0]; if (nx) { const c = nx[0].slice(t.shape.length + 1).split('>')[0]!; tail.push(`In some tellings it goes on, to ${c === 'loss' ? 'another death' : c === 'hardship' ? 'a hard season' : c === 'birth' ? 'a child' : `what is called ${c}`}, and I look for it`); } }
  if (V.refl > 0.4) tail.push(t.told > 0 ? `I have told it ${times(t.told)}` : (t.mem ?? []).some(x => x.k === 'r') ? 'It comes back to me whenever something like it happens' : 'I have gone over it more than it needs');
  if (tellerBad) tail.push(`${src ? cap(src) : 'The one who told it'} is not one I would swear by`); else if (doubt && t.gen > 0) tail.push('I cannot say it was so');
  const foe = t.beats.find(b => b.o === 'foe' && b.v < 0 && REL.has(b.c)), moral = t.moral === 'blame' ? (foe ? ` And the fault lay with ${subj(foe)}.` : '') : t.moral && (m.teach > 0.2 || V.opn < 0) ? ` ${MORAL[t.moral]}.` : '';
  return { kind: 'tale', w: 0.9 + 0.1 * Math.min(3, t.gen) + 0.05 * Math.min(4, t.merged), say: `${head ? head + ' ' : ''}${parts.join('. ')}.${moral}${tail.length ? ` ${tail.map(x => x + '.').join(' ')}` : ''}`, ask: doubt ? 'Have you heard it told so?' : 'Have you heard it told another way?', ids: [t.id] };
}
