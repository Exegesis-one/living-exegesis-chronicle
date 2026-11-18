// Craft handed down. A way of getting a living is only alive while someone knows how, so each skill a person holds keeps where it came from: devised by them,
// shown by a visitor, worked out beside someone, or raised into by a parent (children take it up faster from their own parents and from older children).
// Nothing here is told afterwards: `learnt` is written when the skill is learned, and `craftLineage` only walks those entries back from whoever keeps the practice
// now, through each teacher, to the person who first devised it, and counts the hands and the years between.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { juvenile } from './native-grammar';

export type LearntHow = 'devised' | 'shown' | 'worked' | 'raised' | 'told';
export interface Learnt { tick: number; how: LearntHow; from?: string | undefined }
/** `on` lets kinship and childhood speed the passing on (the draw is the same one, only its threshold moves). */
export const CRAFT = { on: false, KIN: 3, CHILD: 1.6, KIDS: 1.3 };

export function noteLearnt(p: NativePerson, k: string, tick: number, how: LearntHow, from?: string) {
  const l = (p.learnt ??= {}); if (!l[k]) l[k] = from ? { tick, how, from } : { tick, how };
}
/** How much easier this pairing makes it: a parent to their own child, anyone to a child, a child to a younger one. */
export function passOn(w: NativeCivilization, teacher: NativePerson, learner: NativePerson): { mult: number; how: LearntHow } {
  if (!CRAFT.on) return { mult: 1, how: 'worked' };
  const kin = !!learner.parentIds?.includes(teacher.id), child = juvenile(learner, w.ticks);
  return { mult: (kin ? CRAFT.KIN : 1) * (child ? CRAFT.CHILD : 1) * (child && juvenile(teacher, w.ticks) ? CRAFT.KIDS : 1), how: kin && child ? 'raised' : 'worked' };
}

export interface Hand { id: string; tick: number; how: LearntHow }
export interface Lineage {
  kind: string; siteId: string; keepers: number;
  /** origin first, the person who keeps it now last */
  line: Hand[]; hands: number; since: number; originSite?: string | undefined; known: boolean;
}
/** The longest unbroken line of teaching behind a practice kept at a site, back to whoever first devised it (or as far as the record goes). */
export function craftLineage(w: NativeCivilization, siteId: string, kind: string): Lineage {
  const byId = new Map(w.people.map(p => [p.id, p])), keepers = w.people.filter(p => p.diedAt === undefined && p.siteId === siteId && p.skills?.includes(kind as never));
  let best: Hand[] = [];
  for (const k of keepers) {
    const chain: Hand[] = [], seen = new Set<string>(); let cur: NativePerson | undefined = k;
    while (cur && !seen.has(cur.id)) { seen.add(cur.id); const l: Learnt | undefined = cur.learnt?.[kind]; if (!l) { chain.push({ id: cur.id, tick: 0, how: 'told' }); break; } chain.push({ id: cur.id, tick: l.tick, how: l.how }); cur = l.from ? byId.get(l.from) : undefined; }
    if (chain.length > best.length || (chain.length === best.length && best.length && chain[0]!.id < best[0]!.id)) best = chain;
  }
  const line = best.reverse(), first = line[0], known = !!first && first.how === 'devised';
  const originSite = first ? Object.entries(w.eco?.sites ?? {}).find(([, e]) => e.access.some(a => a.kind === kind && a.by === first.id))?.[0] : undefined;
  return { kind, siteId, keepers: keepers.length, line, hands: Math.max(0, line.length - 1), since: known && first ? w.ticks - first.tick : 0, originSite, known };
}
