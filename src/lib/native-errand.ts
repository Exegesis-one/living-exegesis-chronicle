// Why someone walks to another place. A visit used to go to a place picked at random; now each place is weighed by what a person could want there, so the
// reasons for a journey are the engine's own and are kept with it (the episode's `visitWhy`), and a later telling can say "I went to the water because I was dry".
// The wants, all read off state already kept: thirst (a place with water or a way to draw it, when home has little), hunger (richer ground when the store is low),
// a mate (someone of the other sex there whom they are warm toward, while unpaired), company (the lonely toward people they are warm to), hurt (places that have
// hurt them are avoided, more so the less secure they are), grievance (a person they are sore at pulls them away), curiosity (a place never been, for the open
// who are not afraid), work (a practice there they do not hold), and home (the secure stay). Nearer places weigh more. One draw, as the random pick took.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lensOf } from './native-inner';
import { attachOf } from './native-psyche';
import { cravingOf, siteDim } from './native-taste';
import { hasAccess, holds, type AccessKind } from './native-ecology';

export const ERRAND = { on: false, DIST: 1.0 };
export type Why = 'water' | 'food' | 'mate' | 'company' | 'see' | 'work' | 'return' | 'hurt' | 'kin' | 'asked' | 'sent' | 'taste';
export const WHY_TEXT: Record<Why, string> = { water: 'for water', food: 'for food', mate: 'to be with a mate', company: 'for company', see: 'to see a place not yet seen', work: 'to see a work done there', return: 'back home', hurt: 'because home had hurt', kin: 'to live among kin', asked: 'because someone asked', sent: 'because they were sent', taste: 'for a taste they have' };
const WATERY: AccessKind[] = ['fetch upstream', 'seep', 'vessel', 'filter', 'well', 'channel'];
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const aff = (w: NativeCivilization, a: string, b: string) => w.affinity?.[`${a}>${b}`] ?? 0;

export function errandOf(w: NativeCivilization, p: NativePerson, others: { id: string; x: number; y: number }[], draw: number): { id: string; why: Why; ref?: string } | undefined {
  if (!others.length) return undefined;
  const e = w.eco?.sites, home = w.sites.find(s => s.id === p.siteId), l = lensOf(w, p), sec = l['security'] ?? 0.5, open = l['openness'] ?? 0.5;
  const alive = w.people.filter(q => q.diedAt === undefined && q.id !== p.id);
  const water = (id: string) => c01((e?.[id]?.surface ?? 0.3) + (WATERY.some(k => hasAccess(w, id, k)) ? 0.4 : 0)), table = (id: string) => (e?.[id]?.plants ?? 0) + (e?.[id]?.herb ?? 0);
  const paired = !!w.bonds?.some(b => !b.endedAt && (b.a === p.id || b.b === p.id)), lonely = c01(2 * Math.max(0, 0.5 - attachOf(p))), been = new Set((p.trail ?? []).map(t => t[1]));
  const hungry = c01(1 - (p.store ?? 1)), dry = c01(0.6 - water(p.siteId)), span = Math.max(1, ...others.map(s => Math.hypot(s.x - (home?.x ?? 0), s.y - (home?.y ?? 0)))) / 2;
  const crave = cravingOf(w, p), hereTaste = crave ? siteDim(w, p.siteId, crave.dim) : 0;
  const scored = others.map(s => {
    const here = alive.filter(q => q.siteId === s.id), d = Math.hypot(s.x - (home?.x ?? 0), s.y - (home?.y ?? 0)), near = 1 / (1 + ERRAND.DIST * d / span);
    const mates = paired || !p.sex ? 0 : here.filter(q => q.sex && q.sex !== p.sex && q.sex !== 'clone').reduce((a, q) => a + Math.max(0, aff(w, p.id, q.id)), 0);
    const warm = here.reduce((a, q) => a + Math.max(0, aff(w, p.id, q.id)), 0), sore = here.reduce((a, q) => a + Math.max(0, -aff(w, p.id, q.id)), 0);
    let wk: AccessKind | undefined; for (const a of e?.[s.id]?.access ?? []) if (!holds(p, a.kind) && hasAccess(w, s.id, a.kind)) { wk = a.kind; break; }
    const part: [Why, number][] = [
      ['water', dry * Math.max(0, water(s.id) - water(p.siteId)) * 2], ['food', hungry * Math.max(0, table(s.id) - table(p.siteId))],
      ['mate', Math.min(1, mates) * 0.8], ['company', lonely * Math.min(1, warm)],
      ['taste', crave ? crave.c * Math.max(0, siteDim(w, s.id, crave.dim) - hereTaste) * 3 : 0], ['see', been.has(s.id) ? 0 : Math.max(0, open - sec) * 0.9], ['work', wk ? 0.4 * open : 0], ['return', s.id === (p.trail?.[0]?.[1] ?? '') ? 0.2 * sec : 0],
    ];
    const pull = part.reduce((a, [, v]) => a + v, 0), avoid = (p.hurt?.[s.id] ?? 0) * (1.3 - sec) * 2 + Math.min(1, sore) * 0.6;
    const top = part.reduce((m, x) => x[1] > m[1] ? x : m, part[0]!);
    return { id: s.id, score: Math.max(0.02, (0.15 + pull) * near * (1 - Math.min(0.9, avoid))), why: top[1] > 0 ? top[0] : 'see' as Why, ...(top[0] === 'work' && wk ? { ref: `skill:${wk}` } : {}) };
  });
  const tot = scored.reduce((a, x) => a + x.score, 0); let at = draw * tot;
  for (const x of scored) { at -= x.score; if (at <= 0) return x; }
  return scored[scored.length - 1];
}
