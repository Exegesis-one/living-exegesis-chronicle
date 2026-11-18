// Tastes, and what a taste sets going. Nobody is given a taste. It grows in a person the way a habit does: each time a meal that fed them had a quality in
// it (saltiness, bitterness, toughness, fat: read from the kind itself, never assigned), the more it relieved their hunger and the more they are open to it,
// the more they come to want that quality; a quality that came with a poor meal is wanted less. A want that has not been met for a while becomes a craving.
// Then what a craving does depends on who has it:
//   - anyone may walk to the place where that quality is most to be had (native-errand.ts weighs it),
//   - one who stands well above someone near them can send them instead. The one sent is moved by how far below the sender they stand, how much they fear or
//     favour them and how secure they are; they go, bring it back, and are thanked or resent it, which moves what they feel for the sender.
// Each sending is kept (w.demands) with who, what, where and when, so a telling can point to it. Sendings that keep going between the same two places
// become a custom, and a place that is sent to often devises ways of carrying and keeping sooner (native-ecology.ts devise). Bounded engine posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { kindsAt } from './native-foraging';
import { prefOf } from './native-flora';
import { qualityOf } from './native-preparation';
import { roleOf, quarryOf } from './native-foraging';
import { standingOf } from './native-power';
import { lensOf } from './native-inner';
import { noteThing } from './native-things';

export const TASTE = { on: false, LEARN: 0.04, KEEP: 0.995, CRAVE_AT: 0.22, WAIT: 500, MARGIN: 0.08, EXPIRE: 900, CUSTOM_AT: 3 };
export const DIMS = ['salty', 'bitter', 'tough', 'fatty'] as const; export type Dim = typeof DIMS[number];
export const DIM_WORD: Record<Dim, string> = { salty: 'salt', bitter: 'bitter things', tough: 'tough chewing', fatty: 'fat' };
export interface Demand { id: string; tick: number; by: string; to: string; site: string; dim: Dim; from: string; done?: number; lapsed?: number }
export interface Sent { by: string; site: string; dim: Dim; tick: number; id: string }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const aff = (w: NativeCivilization, a: string, b: string) => w.affinity?.[`${a}>${b}`] ?? 0;

const kindMemo = new WeakMap<object, Map<string, number>>();
/** How much a kind has of a quality, 0..1, read from what it is. */
export function qualityDim(w: NativeCivilization, kind: string, d: Dim): number {
  let m = kindMemo.get(w.descent.radiation.nodes); if (!m) { m = new Map(); kindMemo.set(w.descent.radiation.nodes, m); }
  const key = `${kind}|${d}`, hit = m.get(key); if (hit !== undefined) return hit;
  const role = roleOf(w, kind), q = qualityOf(w, kind); let v = 0.1;
  if (d === 'salty') v = role === 'plant' ? c01(prefOf(w, kind).salt * 1.6) : 0.1; else if (d === 'bitter') v = c01(q.toxin * 2); else if (d === 'tough') v = q.fiber; else v = role === 'plant' ? 0.1 : c01(0.15 + 0.7 * quarryOf(w, kind).size);
  m.set(key, v); return v;
}
const siteMemo = new WeakMap<object, Map<string, number>>();
/** How much of a quality there is to be had at a place: the mean over what lives there and is eaten. */
export function siteDim(w: NativeCivilization, site: string, d: Dim): number {
  let m = siteMemo.get(w.sites); if (!m) { m = new Map(); siteMemo.set(w.sites, m); }
  const key = `${site}|${d}`, hit = m.get(key); if (hit !== undefined) return hit;
  const ks = [...kindsAt(w, site, 'plant'), ...kindsAt(w, site, 'quarry')], v = ks.length ? ks.reduce((a, k) => a + qualityDim(w, k, d), 0) / ks.length : 0;
  m.set(key, v); return v;
}
const normMemo = new WeakMap<object, Map<Dim, { mid: number; span: number }>>();
/** What is usual of a quality across the places people live, and how much it varies: a meal is only notable for what it has more or less of than is usual. */
function usual(w: NativeCivilization, d: Dim) {
  let m = normMemo.get(w.sites); if (!m) { m = new Map(); normMemo.set(w.sites, m); } const hit = m.get(d); if (hit) return hit;
  const v = w.sites.map(s => siteDim(w, s.id, d)), mid = v.reduce((a, b) => a + b, 0) / Math.max(1, v.length), r = { mid, span: 0.1 + (Math.max(...v, 0) - Math.min(...v, 0)) };
  m.set(d, r); return r;
}
/** A meal that fed them: what was in it changes what they want. */
export function tasted(w: NativeCivilization, p: NativePerson, kind: string) {
  if (!TASTE.on) return;
  const t = (p.taste ??= {}), had = (p.hadAt ??= {}), reward = 0.3 + 0.7 * c01(1 - (p.store ?? 1)), open = 0.5 + (lensOf(w, p)['openness'] ?? 0.5), stand = 1 + standingOf(w, p);
  for (const d of DIMS) { const e = qualityDim(w, kind, d); t[d] = c01((t[d] ?? 0) * TASTE.KEEP + TASTE.LEARN * reward * open * stand * (e - usual(w, d).mid) / usual(w, d).span); if (e >= usual(w, d).mid + 0.5 * usual(w, d).span) had[d] = w.ticks; }
}
/** What they crave now, if anything: the want grown over the time it has gone unmet. */
export function cravingOf(w: NativeCivilization, p: NativePerson): { dim: Dim; c: number } | undefined {
  const t = p.taste; if (!t) return; let best: { dim: Dim; c: number } | undefined;
  for (const d of DIMS) { const c = (t[d] ?? 0) * c01((w.ticks - (p.hadAt?.[d] ?? 0)) / TASTE.WAIT); if (c >= TASTE.CRAVE_AT && (!best || c > best.c)) best = { dim: d, c }; }
  return best;
}
/** The place, other than here, where a quality is most to be had, if it is clearly more than here. */
export function supplyOf(w: NativeCivilization, here: string, d: Dim): string | undefined {
  const h = siteDim(w, here, d); let best: string | undefined, bv = h + 0.12;
  for (const s of w.sites) if (s.id !== here) { const v = siteDim(w, s.id, d); if (v > bv) { bv = v; best = s.id; } }
  return best;
}
const pending = (w: NativeCivilization, site: string) => (w.demands ?? []).filter(x => x.done === undefined && x.lapsed === undefined && x.from === site).length;
/** Sites that have been sending people out for something sooner come to devise ways of carrying and keeping. */
export const demandPull = (w: NativeCivilization, site: string) => TASTE.on ? 1 + Math.min(2, pending(w, site) + 0.5 * (w.demands ?? []).filter(x => x.from === site && x.done !== undefined).length / 4) : 1;

/** On a person's turn: send someone for what they crave if they stand well above one near them. */
export function stepTaste(w: NativeCivilization, p: NativePerson, r: () => number) {
  if (!TASTE.on) return;
  const dm = (w.demands ??= []);
  for (const x of dm) if (x.done === undefined && x.lapsed === undefined && w.ticks - x.tick > TASTE.EXPIRE) { x.lapsed = w.ticks; const c = w.people.find(q => q.id === x.to); if (c?.sent?.id === x.id) delete c.sent; }
  const want = cravingOf(w, p); if (!want || dm.some(x => x.by === p.id && x.done === undefined && x.lapsed === undefined)) return;
  const site = supplyOf(w, p.siteId, want.dim); if (!site) return;
  const mine = standingOf(w, p), near = w.people.filter(q => q.diedAt === undefined && q.id !== p.id && q.siteId === p.siteId && !q.sent);
  let best: NativePerson | undefined, bp = 0.2;
  for (const q of near) { const gap = mine - standingOf(w, q) - TASTE.MARGIN; if (gap <= 0) continue; const sec = lensOf(w, q)['security'] ?? 0.5, pressure = gap * (1.6 - sec) * (1 + Math.max(0, aff(w, q.id, p.id)) * 0.4) * (1 + want.c); if (pressure > bp) { bp = pressure; best = q; } }
  if (!best || r() >= Math.min(0.6, bp)) return;
  const d: Demand = { id: `demand:${w.ticks}:${p.id}`, tick: w.ticks, by: p.id, to: best.id, site, dim: want.dim, from: p.siteId }; dm.push(d);
  best.sent = { by: p.id, site, dim: want.dim, tick: w.ticks, id: d.id };
}
/** Someone sent has reached the place: they bring it back, the sender is eased, and the one sent is thanked or resents it. */
export function arrived(w: NativeCivilization, p: NativePerson, siteId: string) {
  const s = p.sent; if (!TASTE.on || !s || s.site !== siteId) return;
  const d = w.demands?.find(x => x.id === s.id), by = w.people.find(q => q.id === s.by); delete p.sent; if (!d || !by) return;
  const ks = [...kindsAt(w, d.site, 'plant'), ...kindsAt(w, d.site, 'quarry')].sort((a, b) => qualityDim(w, b, d.dim) - qualityDim(w, a, d.dim) || (a < b ? -1 : 1)), ref = ks[0];
  if (ref) { const id = `thing:${d.id}`, lab = `a load for ${DIM_WORD[d.dim]}`; noteThing(w, id, ref, lab, { kind: 'taken', by: p.id, site: d.site }); noteThing(w, id, ref, lab, { kind: 'carried', by: p.id, site: d.from }); noteThing(w, id, ref, lab, { kind: 'given', by: p.id, site: d.from, to: by.id }); }
  d.done = w.ticks; (by.hadAt ??= {})[s.dim] = w.ticks; by.store = Math.min(3, (by.store ?? 0) + 0.15);
  const k = `${p.id}>${by.id}`, a = w.affinity ?? {}, was = a[k] ?? 0; a[k] = was + (was >= 0 ? 0.15 : -0.2); // the willing are warmed by being useful, the unwilling resent it
  if (w.affinity) w.affinity = a;
  const n = (w.demands ?? []).filter(x => x.done !== undefined && x.dim === d.dim && x.from === d.from && x.site === d.site).length;
  if (n === TASTE.CUSTOM_AT) { const f = w.sites.find(x => x.id === d.from), t = w.sites.find(x => x.id === d.site);
    w.records.push({ id: `custom:${d.dim}:${d.from}:${d.site}`, parents: [d.id], step: w.ticks, domain: 'usage', process: 'a custom of bringing', parts: ['tether'], values: { n }, reason: `Those at ${f?.name ?? 'one place'} came to send for ${DIM_WORD[d.dim]} to ${t?.name ?? 'another'} so often that it became what is done.` }); }
}
