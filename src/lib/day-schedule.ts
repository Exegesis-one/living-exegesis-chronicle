import { type IsoTile } from './isometric-scene';
import { walkingRoute, type WorldPoint } from './player-navigation';
import { errandOf, errandRoute, leadingAct } from './work-route';
import type { NativeCivilization, NativePerson } from './native-civilization';

/** What a person is shown doing as the hours go round (presentation only, read from the record, never written back):
 *  her work (what she keeps doing), cooking at her own hearth, calling on someone she is drawn to, and her family (children she minds, kin who live apart).
 *  Each is a there-and-back walk to where it is done, a stay, and a rest at home. Who she calls on and who counts as family come from the world's own
 *  records (bonds, affinity, the descent of parents to children), so people differ: a hunter with children and a partner next door is not a hermit who forages. */
export type Doing = 'work' | 'cook' | 'visit' | 'family' | 'rest' | 'walk';
export interface Leg { doing: Doing; route: WorldPoint[]; dwell: number }
const unit = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const far = (a: WorldPoint, b: WorldPoint) => Math.hypot(a.x - b.x, a.y - b.y);

export function scheduleOf(w: NativeCivilization, p: NativePerson, tiles: readonly IsoTile[], home: WorldPoint, doors: ReadonlyMap<string, WorldPoint>): Leg[] {
  const legs: Leg[] = [], key = unit(p.id + ':day');
  const act = leadingAct(p.work, p.id), job = errandRoute(tiles, home, errandOf(act), key);
  if (job.length) legs.push({ doing: 'work', route: job, dwell: 9 });
  const alive = (id: string) => doors.has(id) && w.people.find(q => q.id === id)?.diedAt === undefined;
  const kids = w.people.filter(q => q.diedAt === undefined && q.parentIds?.includes(p.id)), parents = (p.parentIds ?? []).filter(alive);
  // Kin who live apart are called on; kin under the same roof are tended at the door.
  const kin = [...kids.map(q => q.id), ...parents].filter(id => doors.has(id)), apart = kin.filter(id => far(doors.get(id)!, home) > 6).sort((a, b) => far(doors.get(a)!, home) - far(doors.get(b)!, home));
  const partner = (w.bonds ?? []).find(b => b.endedAt === undefined && (b.a === p.id || b.b === p.id)), partnerId = partner ? (partner.a === p.id ? partner.b : partner.a) : undefined;
  const liked = [...doors.keys()].filter(id => id !== p.id && !kin.includes(id)).map(id => [id, (w.affinity ?? {})[`${p.id}>${id}`] ?? 0] as const).filter(([, a]) => a > 0).sort((a, b) => b[1] - a[1]);
  const callOn = (id: string, doing: Doing, dwell: number) => {
    const d = doors.get(id); if (!d || far(d, home) > 60) return false;
    const r = walkingRoute(tiles, home, { x: d.x + 2, y: d.y + 1 }); if (!r.length || r.length > 40) return false; legs.push({ doing, route: r, dwell }); return true;
  };
  // Cooking is at her own door, more for those whose work is making and keeping food.
  const prepares = (p.work?.['make:prepare'] ?? 0) + (p.work?.['keep'] ?? 0) + (p.work?.['serve'] ?? 0);
  if (prepares > 0.5 || unit(p.id + ':cook') < .6) { const r = errandRoute(tiles, home, 'hearth', unit(p.id + ':hearth')); if (r.length) legs.push({ doing: 'cook', route: r, dwell: 7 }); }
  // Family first when there are young to mind, then who she is drawn to.
  if (apart.length) callOn(apart[Math.floor(unit(p.id + ':kin') * Math.min(2, apart.length))]!, 'family', 8);
  else if (kin.length) { const r = errandRoute(tiles, home, 'yard', unit(p.id + ':yard')); if (r.length) legs.push({ doing: 'family', route: r, dwell: 8 }); }
  const friend = partnerId && alive(partnerId) && far(doors.get(partnerId)!, home) > 6 ? partnerId : liked[0]?.[0];
  if (friend) callOn(friend, 'visit', 8);
  // Different people begin their round at different points.
  const turn = Math.floor(unit(p.id + ':turn') * legs.length); return [...legs.slice(turn), ...legs.slice(0, turn)];
}

/** Where along her round she is: [x, y, what she is doing]. */
export function alongSchedule(home: WorldPoint, legs: readonly Leg[], time: number, phase: number, speed = 4): [number, number, Doing] {
  if (!legs.length) return [home.x, home.y, 'rest'];
  const REST = 4, info = legs.map(l => { const pts = [home, ...l.route], cum = [0]; let len = 0; for (let i = 1; i < pts.length; i++) { len += far(pts[i]!, pts[i - 1]!); cum.push(len); } return { l, pts, cum, len, walk: len / speed }; });
  const cycle = info.reduce((a, i) => a + 2 * i.walk + i.l.dwell + REST, 0); let t = (time + phase * 13) % cycle;
  for (const i of info) {
    const span = 2 * i.walk + i.l.dwell + REST; if (t >= span) { t -= span; continue; }
    let d = 0, doing: Doing = 'walk';
    if (t < i.walk) d = t * speed; else if (t < i.walk + i.l.dwell) { d = i.len; doing = i.l.doing; } else if (t < 2 * i.walk + i.l.dwell) d = i.len - (t - i.walk - i.l.dwell) * speed; else doing = 'rest';
    let k = 1; while (k < i.cum.length - 1 && i.cum[k]! < d) k++;
    const a = i.pts[k - 1]!, b = i.pts[k] ?? a, s = i.cum[k]! - i.cum[k - 1]! || 1, f = Math.max(0, Math.min(1, (d - i.cum[k - 1]!) / s));
    return [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, doing];
  }
  return [home.x, home.y, 'rest'];
}
