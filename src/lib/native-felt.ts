// Felt trouble (default off, `FELT.on`): what has hurt her stays with her, and it is what she wants. Thirst, a sickening from bad water or food, a wound from the hunt, a hungry season, and the death of one near her from hunger or a wound
// each leave a trace in her (`p.ache`, 0..1, fading slowly). Two things follow from it.
//  - FINDING: whoever finds a practice that answers a trouble (a well, a trap, a kept fire) is not the one the body happens to favour but the one who is hurting from it and sees patterns: the chance rises with how much she has felt of
//    the troubles the open practices answer and with how readily she recognises a pattern (native-rules.ts `recognise`), and she goes for the practice that answers what she has felt. The finder is eased at once (the trouble is lifted from her,
//    and a thing worked out pays the drive that wants it).
//  - SEEKING: a person who feels a trouble, where the place has a practice that answers it and others know how, goes to learn it: the more she has felt, the keener her eye and the better she stands with the one who knows, the likelier.
// So knowing pays at once, and people come to want a particular advance because of what it would take from them. Rates are this engine's posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hasAccess, knowers, learnSkill, holds, type AccessKind } from './native-ecology';
import { recognise } from './native-rules';
import { mindOf, rewardPower, MIND } from './native-mind';
import { CARE, concernOf, SITE_ACHE } from './native-care';
import { hash } from './library';

export const FELT = { on: false, EVERY: 30, FADE: 0.985, SEEK: 0.5, FIND: 2.0, REWARD: 0.5, STATS: { felt: 0, found: 0, foundByFelt: 0, sought: 0 } };
/** What each trouble is answered by. */
export const ANSWERS: Record<string, AccessKind[]> = { thirst: ['seep', 'fetch upstream', 'well', 'vessel', 'channel'], ill: ['filter', 'well', 'fetch upstream', 'vessel', 'channel'], hunger: ['tending', 'herding', 'trapping', 'driving', 'tracking', 'returning'], wound: ['tracking', 'trapping', 'driving'], cold: ['fire'] };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:felt:${k.join(':')}`) % 100000) / 100000;
export function feel(p: NativePerson, trouble: string, amt: number) { if (!FELT.on) return; const f = (p.ache ??= {}); f[trouble] = c01((f[trouble] ?? 0) + amt); FELT.STATS.felt++; }
/** How much she has felt of what this practice answers. */
export const feltFor = (p: NativePerson, k: AccessKind) => { let m = 0; for (const [t, ks] of Object.entries(ANSWERS)) if (ks.includes(k)) m = Math.max(m, p.ache?.[t] ?? 0); return m; };
/** The pull on her to find something: what she has felt, and how readily she sees a pattern. 1 when off. */
export const findPull = (w: NativeCivilization, p: NativePerson) => { if (!FELT.on) return 1; const m = Math.max(0, ...Object.values(p.ache ?? {}), CARE.on ? Math.min(1, CARE.SHARE * concernOf(w, p) * (SITE_ACHE.get(w)?.get(p.siteId) ?? 0)) : 0); return (0.4 + 1.2 * recognise(w, p)) * (0.5 + FELT.FIND * m); };
/** Which open practice she goes for: weighted by what she has felt of what it answers. */
export function chooseKind(w: NativeCivilization, p: NativePerson, open: AccessKind[], r: () => number): AccessKind { if (!FELT.on) return open[Math.floor(r() * open.length)]!; const wt = open.map(k => 1 + 6 * feltFor(p, k)); let x = r() * wt.reduce((a, b) => a + b, 0); for (let i = 0; i < open.length; i++) { x -= wt[i]!; if (x <= 0) return open[i]!; } return open[open.length - 1]!; }
/** Found: the trouble it answers is lifted, and a thing worked out pays the drive that wants it. */
export function relieve(w: NativeCivilization, p: NativePerson, k: AccessKind) {
  FELT.STATS.found++; const by = feltFor(p, k); if (by > 0.15) FELT.STATS.foundByFelt++; if (!p.ache) return; for (const [t, ks] of Object.entries(ANSWERS)) if (ks.includes(k)) delete p.ache[t];
  if (MIND.on) { const m = mindOf(w, p); rewardPower(p, m, FELT.REWARD); m.drive.ach = c01(m.drive.ach + MIND.LEARN * FELT.REWARD); }
}
/** One near her has died of hunger or a wound: those who stood close to her feel it. */
export function witness(w: NativeCivilization, dead: NativePerson) {
  if (!FELT.on) return; const t = dead.cause === 'hunger' ? 'hunger' : dead.cause === 'wounds' ? 'wound' : undefined; if (!t) return;
  for (const q of w.people) if (q.diedAt === undefined && q.siteId === dead.siteId && (q.parentIds?.includes(dead.id) || dead.parentIds?.includes(q.id) || (q.home && q.home === dead.home))) feel(q, t, 0.5);
}
export function stepFelt(w: NativeCivilization, tick: number) {
  if (!FELT.on || tick % FELT.EVERY) return; const aff = w.affinity ?? {};
  if (CARE.on) { const by = new Map<string, { n: number; s: number }>(); for (const p of w.people) if (p.diedAt === undefined) { const m = Math.max(0, ...Object.values(p.ache ?? {})), a = by.get(p.siteId) ?? by.set(p.siteId, { n: 0, s: 0 }).get(p.siteId)!; a.n++; a.s += m; } SITE_ACHE.set(w, new Map([...by].map(([k, v]) => [k, v.s / Math.max(1, v.n)] as const))); }
  for (const p of w.people) { if (p.diedAt !== undefined || !p.ache) continue; for (const t of Object.keys(p.ache)) { p.ache[t] = p.ache[t]! * FELT.FADE; if (p.ache[t]! < 0.03) delete p.ache[t]; } if (!Object.keys(p.ache).length) { delete p.ache; continue; }
    const [top] = Object.entries(p.ache).sort((a, b) => b[1] - a[1]); if (!top || top[1] < 0.25) continue;
    for (const k of ANSWERS[top[0]] ?? []) { if (holds(p, k) || !hasAccess(w, p.siteId, k)) continue; const ks = knowers(w, p.siteId, k).filter(q => q.id !== p.id); if (!ks.length) continue; const q = ks[Math.floor(u(w, 'q', p.id, k, tick) * ks.length)]!, close = c01((aff[`${p.id}>${q.id}`] ?? 0) + 0.3);
      if (u(w, 's', p.id, k, tick) < FELT.SEEK * top[1] * recognise(w, p) * (0.4 + 0.6 * close)) { if (learnSkill(w, p, k, 'told', q.id)) { FELT.STATS.sought++; delete p.ache[top[0]]; } break; }
      if (CARE.on) { const aq = c01((aff[`${q.id}>${p.id}`] ?? 0) + 0.3); if (u(w, 'o', p.id, k, tick) < CARE.OFFER * top[1] * concernOf(w, q) * (0.4 + 0.6 * aq) && learnSkill(w, p, k, 'told', q.id)) { CARE.STATS.offered++; delete p.ache[top[0]]; aff[`${p.id}>${q.id}`] = c01((aff[`${p.id}>${q.id}`] ?? 0) + CARE.THANKS); break; } } } }
}
