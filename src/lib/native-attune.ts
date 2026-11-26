// Ease with people, and absorption (default off, `ATTUNE.on`). People differ, heritably and along continua, in two things that are not the same: how easily they read others and take up the manners of
// those about them (attunement), and how deeply and narrowly their attention goes when it takes hold (focus). Neither is a fault or a gift in itself. High attunement with good standing is charisma:
// warmth gathers, manners are caught early, the audience is read. Lower attunement is plain-speaking, slower to catch the unwritten rule, and costs more if she tries to hide it (the strain in
// SWITCH). High focus is the root of expertise and of being absorbed past her needs; with low attunement she talks of her interest to those who did not ask. And the friction is between people who differ,
// not in the one: like meets like with ease (the double-empathy account), and two with the same interest are bound by it. There is no flag for any condition; there are two axes, an interest she
// holds, and a read-time account of what follows (monotropism: Murray, Lesser and Lawson; double empathy: Milton; camouflaging: Hull and colleagues; empathising-systemising, Baron-Cohen, is contested
// and used only as a prompt; chameleon effect: Chartrand and Bargh; charisma: Riggio, Antonakis; harmonious and obsessive passion: Vallerand). Axes are signed sums of the ten loci with a per-world sign
// vector (heritable, measured against the world's own spread). Weights are posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { express, LOCI } from './native-temperament';
import { callingOf } from './native-calling';
import { juvenile } from './native-grammar';
import { hash } from './library';
import { noteAct } from './native-works';
import { acclaimTo } from './native-acclaim';

export const ATTUNE = { on: false, TEACH: 0.5, RECRUIT: 0.08,  EVERY: 40, CHARM: 0.03, GROW: 0.12, FADE: 0.97, ABSORB: 0.6, BOND: 0.04, IRK: 0.03, SAY: 0.3, TAKE: 0.25 };
export const ASTATS2 = { circles: 0, taught: 0, recruited: 0, steps: 0, interests: {} as Record<string, number>, said: {} as Record<string, number>, bonds: 0, irks: 0, charmed: 0, absorbedSteps: 0 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:att:${k.join(':')}`) % 100000) / 100000;
const SIGN = (w: NativeCivilization, axis: string, l: string) => ((hash(`${w.descent.seed}:${axis}:${l}`) >>> 7) % 2 ? 1 : -1);
let cacheTick = -1; const mem = new Map<string, number>();
function fill(w: NativeCivilization) {
  if (cacheTick === w.ticks && mem.size) return; cacheTick = w.ticks; mem.clear(); const live = w.people.filter(p => p.diedAt === undefined); if (live.length < 3) return;
  for (const axis of ['attune', 'focus']) { const xs = live.map(p => LOCI.reduce((t, l) => t + SIGN(w, axis, l) * (express(w, p, l) - 0.5), 0)), mu = xs.reduce((a, b) => a + b, 0) / xs.length, sd = Math.sqrt(xs.reduce((a, b) => a + (b - mu) ** 2, 0) / xs.length) || 1; live.forEach((p, i) => mem.set(`${p.id}:${axis}`, (xs[i]! - mu) / sd)); }
}
/** Where she stands on each axis among those of her world, in standard deviations. */
export const attuneZ = (w: NativeCivilization, p: NativePerson) => { if (!ATTUNE.on) return 0; fill(w); return mem.get(`${p.id}:attune`) ?? 0; };
export const focusZ = (w: NativeCivilization, p: NativePerson) => { if (!ATTUNE.on) return 0; fill(w); return mem.get(`${p.id}:focus`) ?? 0; };
/** 0..1: how easily she reads and catches the manners of those about her. */
export const attuneRank = (w: NativeCivilization, p: NativePerson) => c01(0.5 + 0.25 * attuneZ(w, p));
/** How absorbed she is in her interest (0 none). */
export const absorption = (p: NativePerson) => (p.interest ? c01(Math.tanh(p.interest.depth)) : 0);
/** How the interest bends the share of her day for an act. */
export function absorbMult(p: NativePerson, kind: string): number {
  if (!ATTUNE.on || !p.interest) return 1; const a = absorption(p) * ATTUNE.ABSORB, work = p.interest.kind === 'practice';
  switch (kind) { case 'work': return work ? 1 + 1.5 * a : 1; case 'mark': case 'play': return work ? 1 : 1 + 1.5 * a; case 'greet': case 'share': case 'swap': return 1 - 0.6 * a; case 'rest': return 1 - 0.3 * a; case 'eat': return 1 - 0.4 * a; default: return 1; }
}
/** Her interest feeds how fast she picks up a practice (lore). */
export const interestBoost = (p: NativePerson, practice: string) => ATTUNE.on && p.interest?.kind === 'practice' && p.interest.ref === practice ? 1 + 1.5 * absorption(p) : 1;
const PRACT: Record<string, string> = { give: 'giving', collect: 'collecting', mind: 'minding the young', swap: 'bargaining', greet: 'greeting', share: 'sharing', wash: 'washing', eat: 'cooking', play: 'play', gather: 'the gathering', hunt: 'the hunt', farm: 'the plots', herd: 'the herd', fish: 'the water', trade: 'trading', mark: 'the marks', host: 'the feasts', serve: 'service', steal: 'getting things', poison: 'what grows bitter' };
export const practiceNoun = (r: string) => PRACT[r] ?? r;
/** Those at her place who hold the same interest deeply enough that it binds them (read each step; cached). */
const circles = new Map<string, NativePerson[]>(); let circlesTick = -1;
const ikey = (p: NativePerson) => p.interest ? `${p.siteId}|${p.interest.kind}:${p.interest.ref}` : '';
export const circleMates = (w: NativeCivilization, p: NativePerson): NativePerson[] => { if (!ATTUNE.on || !p.interest || Math.tanh(p.interest.depth) < 0.25) return []; if (circlesTick !== w.ticks) { circlesTick = w.ticks; circles.clear(); for (const q of w.people) if (q.diedAt === undefined && q.interest && Math.tanh(q.interest.depth) >= 0.25) (circles.get(ikey(q)) ?? circles.set(ikey(q), []).get(ikey(q))!).push(q); } return (circles.get(ikey(p)) ?? []).filter(q => q.id !== p.id); };
const note = (p: NativePerson, tick: number, kind: string, extra: { obj?: string; src?: string; with?: string } = {}) => { const r = (p.dayRing ??= []); if (r.some(x => x.kind === kind && tick - x.t < 600)) return; r.push({ t: tick, kind, ...extra }); if (r.length > 8) r.shift(); ASTATS2.said[kind] = (ASTATS2.said[kind] ?? 0) + 1; };

export function stepAttune(w: NativeCivilization, tick: number) {
  if (!ATTUNE.on || tick % ATTUNE.EVERY) return; ASTATS2.steps++; fill(w);
  const live = w.people.filter(p => p.diedAt === undefined), by = new Map<string, NativePerson[]>(); for (const p of live) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const orgs = [...nativeConcepts(w).values()].filter(c => c.kind === 'organism'), aff = (w.affinity ??= {});
  for (const p of live) {
    const fz = focusZ(w, p), here = by.get(p.siteId) ?? [];
    // an interest takes hold: in a practice she does, or in a living kind she knows here; deeper the more focus she has
    if (!p.interest && !juvenile(p, tick) && u(w, 'take', p.id, tick) < ATTUNE.TAKE * c01(0.3 + 0.5 * fz)) {
      const opts: { kind: 'practice' | 'concept'; ref: string; wt: number }[] = [];
      for (const [k, v] of Object.entries(p.work ?? {})) if (v >= 3) opts.push({ kind: 'practice', ref: k, wt: Math.min(2, v / 6) * callingOf(w, p, k) });
      for (const c of orgs) if (c.siteIds.includes(p.siteId) && p.known[c.id]) opts.push({ kind: 'concept', ref: c.id, wt: 0.4 });
      const tot = opts.reduce((a, b) => a + b.wt, 0); if (tot > 0) { let r = u(w, 'pickint', p.id, tick) * tot, pick = opts[0]!; for (const o of opts) { r -= o.wt; if (r <= 0) { pick = o; break; } } p.interest = { kind: pick.kind, ref: pick.ref, depth: 0.2 }; ASTATS2.interests[pick.kind] = (ASTATS2.interests[pick.kind] ?? 0) + 1; }
    }
    if (p.interest) {
      const practising = p.interest.kind === 'practice' ? (p.work?.[p.interest.ref] ?? 0) >= 3 : true; p.interest.depth = Math.max(0, p.interest.depth * (practising ? 1 : ATTUNE.FADE) + (practising ? ATTUNE.GROW * c01(0.3 + 0.5 * Math.max(0, fz)) : 0)); if (p.interest.depth < 0.05) delete p.interest;
    }
    const obs = absorption(p), az = attuneZ(w, p); if (obs > 0.3) ASTATS2.absorbedSteps++;
    const obj = p.interest?.kind === 'concept' ? { obj: p.interest.ref } : p.interest ? { src: p.interest.ref } : {};
    if (obs > 0.35 && u(w, 'ram', p.id, tick) < ATTUNE.SAY * obs) note(p, tick, 'ramble', obj);
    if (obs > 0.55 && (p.store ?? 0) < 1 && u(w, 'abs', p.id, tick) < ATTUNE.SAY) note(p, tick, 'absorbed', obj);
    // between people: warmth gathers to the easy with people; those who differ in style have friction; those who share an interest are bound
    for (const o of here) {
      if (o.id === p.id) continue; const dz = Math.abs(az - attuneZ(w, o)), match = 1 - c01(dz / 3), k = `${o.id}>${p.id}`; let d = 0;
      if (az > 0) d += ATTUNE.CHARM * c01(az / 2) * (0.5 + 0.5 * match);
      if (obs > 0.4 && !(o.interest && o.interest.kind === p.interest!.kind && o.interest.ref === p.interest!.ref)) { d -= ATTUNE.IRK * obs * (1 - match) * (0.5 + 0.5 * c01(0.5 - 0.25 * attuneZ(w, o))); ASTATS2.irks++; }
      if (p.interest && o.interest && o.interest.kind === p.interest.kind && o.interest.ref === p.interest.ref) { d += ATTUNE.BOND * Math.sqrt(obs * absorption(o)); ASTATS2.bonds++; }
      if (d) aff[k] = Math.max(-1, Math.min(1, (aff[k] ?? 0) + d));
    }
    if (az > 0.8 && here.length > 3 && u(w, 'chm', p.id, tick) < ATTUNE.SAY * 0.5) { note(p, tick, 'charm'); ASTATS2.charmed++; }
    if (az < -0.8 && here.length > 3 && u(w, 'awk', p.id, tick) < ATTUNE.SAY * 0.4) note(p, tick, 'plain');
  }
  // circles: the one who knows most, and can be understood, teaches the rest; the easy with people draw in those who had no interest
  const seen = new Set<string>();
  for (const p of live) {
    if (!p.interest || p.interest.kind !== 'practice' || seen.has(ikey(p)) || Math.tanh(p.interest.depth) < 0.25) continue; seen.add(ikey(p)); const mates = circleMates(w, p); const all = [p, ...mates]; if (all.length >= 2) ASTATS2.circles++;
    const pr = p.interest.ref, teacher = all.sort((a, b) => (b.work?.[pr] ?? 0) * (0.5 + attuneRank(w, b)) - (a.work?.[pr] ?? 0) * (0.5 + attuneRank(w, a)))[0]!, level = teacher.work?.[pr] ?? 0; if (level < 6) continue;
    const reach = ATTUNE.TEACH * (0.3 + 0.7 * attuneRank(w, teacher)), here = by.get(p.siteId) ?? [];
    for (const l of all) { if (l.id === teacher.id) continue; const gap = level - (l.work?.[pr] ?? 0); if (gap <= 1 || u(w, 'tch', teacher.id, l.id, tick) > 0.5) continue; noteAct(l, pr, reach * 0.3 * gap); aff[`${l.id}>${teacher.id}`] = Math.min(1, (aff[`${l.id}>${teacher.id}`] ?? 0) + 0.03); acclaimTo(w, l, teacher, 0.01); ASTATS2.taught++; note(teacher, tick, 'teach', { src: pr, with: l.id }); note(l, tick, 'taught', { src: pr, with: teacher.id }); }
    for (const o of here) { if (o.id === teacher.id || o.interest || juvenile(o, tick)) continue; const draw = c01(((aff[`${o.id}>${teacher.id}`] ?? 0) + 0.2) * (0.5 + attuneRank(w, teacher)) * Math.tanh(teacher.interest!.depth)); if (u(w, 'rec', o.id, tick) < ATTUNE.RECRUIT * draw) { o.interest = { kind: 'practice', ref: pr, depth: 0.25 }; ASTATS2.recruited++; ASTATS2.interests['practice'] = (ASTATS2.interests['practice'] ?? 0) + 1; note(o, tick, 'taught', { src: pr, with: teacher.id }); } }
  }
  for (const p of live) if (p.interest && circleMates(w, p).length >= 1) note(p, tick, 'circle', p.interest.kind === 'concept' ? { obj: p.interest.ref } : { src: p.interest.ref });
}
