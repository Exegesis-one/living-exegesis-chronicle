// A mild poison is not always only a harm. Some kinds carry a toxin in a low band that, eaten, changes how someone feels
// rather than sickening her: lifted spirits, a calm, a quickening, or visions. Which one is a draw of the lineage's own
// chemistry; how strong follows the toxin. The first time is an accident (the sickness that did not come). She remembers
// it, seeks it again in proportion to how well it went, needs more as she takes it more (tolerance), and past a point the
// dose that was mild is a poison after all. Where two who share a place have both taken the same thing lately, the taking
// together binds them and is recorded as a rite; alone it is a pastime. Whether it is held holy or only enjoyed is not
// assigned: it is what the people make of the visions and the bond, in their own tellings. Bounded engine posits.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lean } from './native-temperament';
import { noteLife } from './native-power';

export const INTOX = { on: false, LOW: 0.04, HIGH: 0.35, SHARE: 0.35, TOL: 0.06, SEEK: 1.5, RITE_WINDOW: 300 };
export type Effect = 'joy' | 'calm' | 'vision' | 'vigor';
export const EFFECTS: Effect[] = ['joy', 'calm', 'vision', 'vigor'];
export interface Use { n: number; liking: number; last: number; shared: number }
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 10000) / 10000;

/** What a kind does when eaten at a mild dose, if anything, read from its toxin and the lineage's own draw. */
export function effectOf(w: NativeCivilization, id: string, toxin: number): { effect: Effect; potency: number } | undefined {
  if (!INTOX.on || toxin < INTOX.LOW || toxin > INTOX.HIGH || u(w.descent.seed, 'psy', id) > INTOX.SHARE * 2) return;
  return { effect: EFFECTS[Math.floor(u(w.descent.seed, 'psyk', id) * EFFECTS.length)]!, potency: toxin };
}
/** The pull toward taking it again. */
export const craving = (p: NativePerson, kind: string) => { const x = p.use?.[kind]; return x ? INTOX.SEEK * x.liking : 0; };
/** She took it. Returns whether it stayed mild (otherwise it was a poison after all). */
export function take(w: NativeCivilization, p: NativePerson, kind: string, fx: { effect: Effect; potency: number }): boolean {
  const use = ((p.use ??= {})[kind] ??= { n: 0, liking: 0.3, last: w.ticks, shared: 0 }), tol = Math.min(0.8, INTOX.TOL * use.n), strength = fx.potency * (1 - tol), over = use.n > 10 && strength < fx.potency * 0.4;
  use.n++; use.last = w.ticks;
  if (over) { use.liking *= 0.7; return false; } // the dose that was mild no longer is
  const mood = (p.mood ?? 0);
  if (fx.effect === 'joy') p.mood = Math.min(1, mood + 0.6 * strength); else if (fx.effect === 'calm') p.mood = Math.min(1, mood + 0.3 * strength + 0.05); else if (fx.effect === 'vigor') p.health = Math.min(1, (p.health ?? 1) + 0.2 * strength);
  else { lean(w, p, 'flexibility', 0.004); lean(w, p, 'sensing', 0.003); noteLife(w, 'deed', p, 0.03, undefined, `vision:${kind}`); }
  use.liking = Math.min(1, use.liking + 0.12 * (1 - use.liking) + 0.1 * strength);
  return true;
}
/** A contact between two who have lately taken the same thing, at the same place, binds them: a rite. */
export function rite(w: NativeCivilization, a: NativePerson, b: NativePerson) {
  if (!INTOX.on || a.siteId !== b.siteId || !a.use || !b.use) return;
  for (const k of Object.keys(a.use)) { const x = a.use[k]!, y = b.use[k]; if (!y || w.ticks - x.last > INTOX.RITE_WINDOW || w.ticks - y.last > INTOX.RITE_WINDOW || w.ticks - Math.max(x.shared, y.shared) < INTOX.RITE_WINDOW) continue;
    x.shared = y.shared = w.ticks; const key = `${a.id}>${b.id}`, key2 = `${b.id}>${a.id}`; w.affinity = { ...(w.affinity ?? {}), [key]: (w.affinity?.[key] ?? 0) + 0.04, [key2]: (w.affinity?.[key2] ?? 0) + 0.04 };
    lean(w, a, 'cohesion', 0.003); lean(w, b, 'cohesion', 0.003);
    w.records.push({ id: `rite:${a.id}:${b.id}:${w.ticks}`, parents: [a.id, b.id, k], step: w.ticks, domain: 'usage', process: 'two who had taken the same thing sat together', parts: ['tether'], values: { n: Math.min(x.n, y.n) }, reason: 'Having taken it lately, each knew what the other had felt; the taking together bound them.' });
  }
}
export function intoxicantReport(w: NativeCivilization) {
  let users = 0, uses = 0, shared = 0; const byKind: Record<string, number> = {};
  for (const p of w.people) { if (p.diedAt !== undefined || !p.use) continue; users++; for (const [k, x] of Object.entries(p.use)) { uses += x.n; byKind[k] = (byKind[k] ?? 0) + x.n; } }
  for (const r of w.records) if (r.id.startsWith('rite:')) shared++;
  return { users, uses, rites: shared, byKind };
}
