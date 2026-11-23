// Who may bond with whom when others want the same ones. A person holds as many bonds as her standing and holdings let her keep (one, or two where she has far more than most); a person already at that many is not simply
// open to a new warmth: she turns from the one she has only where she is warmer to the newcomer than to her weakest bond (she chooses), and the one left, and any who wanted the same person, bear a grudge against the one who won.
// So a mate can be won by warmth, by holdings and standing, or by being the one chosen over another, and whoever is passed over carries it. Nothing here hands out outcomes: the pairings come from the affinities the contacts already made.
// Engine posits (bounded): the margin by which a new warmth must beat an old one, and the size of the grudges.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { slight } from './native-grievance';
import { standingOf } from './native-power';
import { willOf } from './native-psyche';
import { wealthOf } from './native-property';
import { fancy } from './native-choice';

export const MATING = { on: false, CHOSEN: 1.3, LEFT: 0.35, JEALOUS: 0.12 };
const alive = (p: NativePerson) => p.diedAt === undefined;
const open = (w: NativeCivilization, id: string) => (w.bonds ?? []).filter(b => !b.endedAt && (b.a === id || b.b === id));
const partner = (b: { a: string; b: string }, id: string) => (b.a === id ? b.b : b.a);
/** How many bonds she can keep: one, or two where her standing is high and her holdings are far above the others at her place. */
export function capacityOf(w: NativeCivilization, p: NativePerson): number {
  if (w.people.filter(q => alive(q) && q.siteId === p.siteId && (q.bornAt === undefined || w.ticks - q.bornAt > 600)).length < 6) return 2; // where too few are left to go round, no one is held to one (engine posit)
  if (standingOf(w, p) < 0.55) return 1;
  const ws = w.people.filter(q => alive(q) && q.siteId === p.siteId).map(q => wealthOf(w, q)).sort((a, b) => a - b), med = ws[ws.length >> 1] ?? 0;
  return wealthOf(w, p) >= 1.5 * Math.max(0.2, med) ? 2 : 1;
}
/** Whether a and b may bond now, and what it costs others; applies the costs when it goes ahead. Returns false when one of them is held by what she already has. */
export function court(w: NativeCivilization, a: NativePerson, b: NativePerson): boolean {
  if (!MATING.on) return true;
  const aff = w.affinity ?? {}, left: { id: string; by: string }[] = [];
  for (const [x, y] of [[a, b], [b, a]] as const) {
    const have = open(w, x.id);
    if (have.length < capacityOf(w, x)) continue;
    const weakest = have.map(bd => ({ bd, f: aff[`${x.id}>${partner(bd, x.id)}`] ?? 0 })).sort((p, q) => p.f - q.f)[0]!;
    const old = w.people.find(q => q.id === partner(weakest.bd, x.id)); if ((aff[`${x.id}>${y.id}`] ?? 0) * fancy(w, x, y) < MATING.CHOSEN * Math.max(0.1, weakest.f) * (old ? fancy(w, x, old) : 1)) return false;
    left.push({ id: partner(weakest.bd, x.id), by: x.id }); weakest.bd.endedAt = w.ticks;
  }
  for (const l of left) { const q = w.people.find(p => p.id === l.id), winner = l.by === a.id ? b : a; if (q && alive(q)) slight(w, q, winner.id, MATING.LEFT, `bond:${a.id}:${b.id}`); }
  for (const [winner, prize] of [[a, b], [b, a]] as const) for (const r of w.people) {
    if (!alive(r) || r.id === winner.id || r.id === prize.id || r.siteId !== prize.siteId || r.sex !== winner.sex || left.some(l => l.id === r.id)) continue;
    if ((aff[`${r.id}>${prize.id}`] ?? 0) >= 0.7 * 0.6 && open(w, r.id).length < capacityOf(w, r)) slight(w, r, winner.id, MATING.JEALOUS * (0.4 + willOf(w, r)), `bond:${a.id}:${b.id}`);
  }
  return true;
}
