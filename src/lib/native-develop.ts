// How small differences become different lives (default off, `DEVELOP.on`). Nobody here is born a liar, a thief or a vain one. What a person starts with is a temperament, a lens, a face, a place,
// and a few people who mind her; what she does in the small ways of childhood meets the answers of those people, and what is answered (got away with, scolded, forgiven, admired) leans her toward or
// away from doing it again. The leaning is `bent`, kept per small act and slowly decayed, so it holds only while it pays. This is operant learning in a transaction between person and
// surroundings (Bandura's reciprocal determinism; Caspi & Roberts on the continuity of what is begun early; Moffitt on early-begun conduct that lasts), and the looking-glass self for a face (Cooley):
//   fib, filch, tease  small wrongs. Drawn by want (hunger, a low standing), by how well she reads others (reflexivity), by security and hand. Seen or not by those about her; if seen, met by
//                      the one who minds her, strictly or not by that one's own temperament. Unseen and rewarded, she leans toward it; seen and punished, away and a little resentful.
//   show               being looked at. A face is read from the loci (heritable, but measured against the others at her place, since beauty is relative); others warm to a face a little (a halo);
//                      she takes in how she is regarded, less the more secure, the more sceptical, the more reflexive she is, and what she is vain of is the part of her regard she has not earned.
// Adults go on at a lower rate, drawn by their bents; and the bents act on the deeds (steal, poison), on what she is called to (native-calling), and on how she spends her days.
// Parameters and the weightings are posits; which child leans which way is decided by the world's own variation.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express, LOCI } from './native-temperament';
import { lensOf } from './native-inner';
import { juvenile } from './native-grammar';
import { willOf, resentOf, attachOf } from './native-psyche';
import { fameNow } from './native-acclaim';
import { hash } from './library';

export const DEVELOP = { on: false, EVERY: 40, P: 0.5, GAIN: 0.18, LOSS: 0.3, FADE: 0.996, IMIT: 0.04, HALO: 0.03, REGARD: 0.1, K: 0.8, ADULT: 0.25, VAIN: 0.8 };
export const DSTATS = { acts: {} as Record<string, number>, caught: 0, punished: 0, forgiven: 0, taken: 0, steps: 0, cells: {} as Record<string, { n: number; v: number }>, bent: {} as Record<string, number[]> };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:dev:${k.join(':')}`) % 100000) / 100000;
const SIGN = (w: NativeCivilization, l: string) => ((hash(`${w.descent.seed}:face:${l}`) >>> 7) % 2 ? 1 : -1);
/** Her face as the loci make it (heritable; the lineage's own spread is the yardstick). */
export const faceOf = (w: NativeCivilization, p: NativePerson) => LOCI.reduce((t, l) => t + SIGN(w, l) * (express(w, p, l) - 0.5), 0) / LOCI.length;
/** How strongly she leans to a small act (1 = not at all; more or less after what she has got by it). */
export const bentOf = (p: NativePerson, kind: string) => DEVELOP.on ? 1 + DEVELOP.K * Math.tanh((p.bent?.[kind] ?? 0)) : 1;
/** What she is vain of: how much more she thinks of herself than she has earned. */
export const vainOf = (w: NativeCivilization, p: NativePerson) => DEVELOP.on ? c01(((p.regard ?? 0) - (0.5 * fameNow(w, p) + (p.store ?? 0) / 16)) * (1 - 0.6 * lensOf(w, p).reflexivity)) : 0;
const add = (p: NativePerson, k: string, x: number) => { const b = (p.bent ??= {}); b[k] = Math.max(-3, Math.min(3, (b[k] ?? 0) + x)); };
const ring = (p: NativePerson, t: number, kind: string, withId?: string) => { (p.dayRing ??= []).push({ t, kind, ...(withId ? { with: withId } : {}) }); if (p.dayRing.length > 8) p.dayRing.shift(); DSTATS.acts[kind] = (DSTATS.acts[kind] ?? 0) + 1; };

export function stepDevelop(w: NativeCivilization, tick: number) {
  if (!DEVELOP.on || tick % DEVELOP.EVERY) return; DSTATS.steps++;
  const live = w.people.filter(p => p.diedAt === undefined), by = new Map<string, NativePerson[]>(); for (const p of live) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const aff = (w.affinity ??= {});
  for (const here of by.values()) {
    if (here.length < 2) continue;
    // faces, measured against those at the place; a halo of warmth to the fairer; regard taken in
    const fs = here.map(p => faceOf(w, p)), order = [...fs].sort((a, b) => a - b);
    here.forEach((p, i) => { p.looks = order.indexOf(fs[i]!) / Math.max(1, here.length - 1); });
    for (const q of here) for (const o of here) if (o.id !== q.id) aff[`${o.id}>${q.id}`] = Math.max(-1, Math.min(1, (aff[`${o.id}>${q.id}`] ?? 0) + DEVELOP.HALO * ((q.looks ?? 0.5) - 0.5) * (0.5 + express(w, o, 'sensing'))));
    for (const q of here) { const inc = here.filter(o => o.id !== q.id).reduce((t, o) => t + (aff[`${o.id}>${q.id}`] ?? 0), 0) / (here.length - 1), L = lensOf(w, q), coupling = (0.4 + 0.6 * (1 - L.security)) * (1 - 0.6 * L.skepticism); q.regard = (q.regard ?? 0) + DEVELOP.REGARD * (inc * coupling - (q.regard ?? 0)); const v = vainOf(w, q), cell = `${(q.looks ?? 0.5) > 0.6 ? 'fair' : (q.looks ?? 0.5) < 0.4 ? 'plain' : 'mid'}/${L.security > 0.6 ? 'secure' : 'unsure'}/${L.skepticism > 0.3 ? 'doubting' : 'trusting'}`, c = (DSTATS.cells[cell] ??= { n: 0, v: 0 }); c.n++; c.v += v; }
    // small acts
    for (const c of here) {
      const kid = juvenile(c, tick); if (u(w, 'go', c.id, tick) > DEVELOP.P * (kid ? 1 : DEVELOP.ADULT)) continue;
      const L = lensOf(w, c), hunger = c01(1 - (c.store ?? 0) / 1.5), rich = here.filter(q => q.id !== c.id && (q.store ?? 0) > (c.store ?? 0) + 0.2).sort((a, b) => (b.store ?? 0) - (a.store ?? 0))[0], low = here.filter(q => q.id !== c.id && (q.looks ?? 0.5) !== undefined && (q.store ?? 0) <= (c.store ?? 0) && q.id !== c.id)[0];
      const prop: Record<string, number> = { fib: (L.reflexivity + (1 - L.security) + hunger) / 3 * bentOf(c, 'fib'), filch: rich ? (hunger + 0.5 * L.dexterity + 0.4 * (1 - attachOf(c))) / 1.9 * bentOf(c, 'filch') : 0, tease: low ? (willOf(w, c) + resentOf(c)) / 2 * bentOf(c, 'tease') : 0, show: Math.max(0, (c.looks ?? 0.5) * (0.3 + (c.regard ?? 0))) * bentOf(c, 'show'), kind: attachOf(c) * express(w, c, 'cohesion') * bentOf(c, 'kind') };
      const tot = Object.values(prop).reduce((a, b) => a + b, 0) + 0.6; let r = u(w, 'pick', c.id, tick) * tot, kind = ''; for (const [k, v] of Object.entries(prop)) { r -= v; if (r <= 0) { kind = k; break; } } if (!kind) continue;
      if (kind === 'show') { add(c, 'show', DEVELOP.GAIN * (c.looks ?? 0.5) * (0.5 + (c.regard ?? 0))); ring(c, tick, 'show'); continue; }
      if (kind === 'kind') { add(c, 'kind', DEVELOP.GAIN * 0.5); continue; }
      const victim = kind === 'filch' ? rich : kind === 'tease' ? low : here.find(q => q.id !== c.id && q.id !== c.parentIds?.[0]) ?? rich;
      const carers = here.filter(q => q.id !== c.id && (c.parentIds?.includes(q.id) || !juvenile(q, tick))), watchers = carers.length ? carers : here.filter(q => q.id !== c.id);
      const seeing = 0.25 + 0.5 * (watchers.reduce((t, q) => t + express(w, q, 'sensing'), 0) / Math.max(1, watchers.length)) - 0.35 * L.dexterity, caught = u(w, 'sees', c.id, tick, kind) < c01(seeing);
      if (kind === 'filch' && victim) { const take = Math.min(0.4, 0.25 * (victim.store ?? 0)); victim.store = (victim.store ?? 0) - take; c.store = Math.min(8, (c.store ?? 0) + take); DSTATS.taken += take; }
      ring(c, tick, kind, victim?.id);
      if (!caught) { add(c, kind, DEVELOP.GAIN * (0.5 + hunger + (kind === 'tease' ? 0.3 : 0))); continue; }
      DSTATS.caught++; const cg = carers.sort((a, b) => (c.parentIds?.includes(b.id) ? 1 : 0) - (c.parentIds?.includes(a.id) ? 1 : 0))[0] ?? victim; if (!cg) continue;
      const strict = c01(0.5 * (1 - lensOf(w, cg).security) + 0.5 * willOf(w, cg));
      if (u(w, 'pun', c.id, tick) < strict) { DSTATS.punished++; add(c, kind, -DEVELOP.LOSS * (1 + strict)); c.resent = Math.min(1, (c.resent ?? 0) + 0.05 * strict); aff[`${c.id}>${cg.id}`] = (aff[`${c.id}>${cg.id}`] ?? 0) - 0.05 * strict; }
      else { DSTATS.forgiven++; add(c, kind, -DEVELOP.LOSS * 0.4); }
      if (victim && kind !== 'fib') aff[`${victim.id}>${c.id}`] = (aff[`${victim.id}>${c.id}`] ?? 0) - 0.1;
    }
    // what is about her: the young take after the bents of those near them whom they like
    for (const c of here) if (juvenile(c, tick)) { const peer = here.filter(q => q.id !== c.id && q.bent).sort((a, b) => (aff[`${c.id}>${b.id}`] ?? 0) - (aff[`${c.id}>${a.id}`] ?? 0))[0]; if (peer) for (const [k, v] of Object.entries(peer.bent!)) add(c, k, DEVELOP.IMIT * (v - (c.bent?.[k] ?? 0)) * (0.5 + Math.max(0, aff[`${c.id}>${peer.id}`] ?? 0))); }
  }
  for (const p of live) if (p.bent) for (const k of Object.keys(p.bent)) { p.bent[k] = p.bent[k]! * DEVELOP.FADE; if (Math.abs(p.bent[k]!) < 0.01) delete p.bent[k]; }
  if (DSTATS.steps % 16 === 0) for (const k of ['fib', 'filch', 'tease', 'show', 'kind']) (DSTATS.bent[k] ??= []).push(+Math.sqrt(live.reduce((t, p) => t + (p.bent?.[k] ?? 0) ** 2, 0) / Math.max(1, live.length)).toFixed(2));
}
