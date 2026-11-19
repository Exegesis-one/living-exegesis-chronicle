// The ladder of story forms, read per settlement (a site where people live). Nothing climbs on a timer: a level is crossed when the
// signals it needs are present in the record, and they need not be crossed in order (a place can have gossip with no landmark lore).
// A level that no world's record can ever reach (because the system it needs does not exist yet) simply never shows. These
// thresholds are engine hypotheses, named so a scorecard can calibrate them against worlds.
//  1 alarm trace      a harm or a fear fixation is recorded here
//  2 mimetic          someone here learned a way from another by being shown it or told it, with a harm on record to teach against
//  3 landmark lore    a fear fixation held by several at the same place, lasting past a child's learning
//  4 reputation       deeds are found out and there are enough living here that not everyone saw
//  5 face-saving      wounds misread (she named the place or a person, not the cause) and guilt carried here
//  6 ancestral        someone died here leaving what they held to heirs
//  7 normative        a custom here met enough times to stand on its own
//  8 etiological      two or more residents tell the same folk cause for two or more practices
//  9 heroic           a deed crossed between settlements, or a person was put out
// 10 epic             a world of several settlements at level 7 and one at 9
import type { NativeCivilization } from './native-civilization';
import { LEARNING_PERIOD } from './native-power';
import { theoryOf } from './native-theory';

export const LADDER = { LORE_HOLDERS: 3, LORE_HARMS: 3, GOSSIP_RESIDENTS: 4, MISREAD: 0.3, MISREAD_N: 3, GUILT: 0.1, NORM_TIMES: 3, ETIOLOGY: 2, EPIC_SITES: 3 };
export const LEVELS = ['alarm trace', 'mimetic re-enactment', 'landmark lore', 'reputation gossip', 'face-saving rationalization', 'ancestral exemplar', 'normative parable', 'etiological myth', 'heroic cycle', 'epic'] as const;
export interface Rung { siteId: string; crossed: number[]; why: Record<number, string> }
export function ladderOf(w: NativeCivilization): { sites: Rung[]; world: number[] } {
  const living = w.people.filter(p => p.diedAt === undefined), out: Rung[] = [];
  const woundsAt = new Map<string, number>(); for (const e of w.lifeEvents ?? []) if (e.kind === 'wound') woundsAt.set(e.siteId, (woundsAt.get(e.siteId) ?? 0) + 1);
  const crossedSites = new Set<string>(); for (const d of w.mores?.deeds ?? []) { const v = w.people.find(x => x.id === d.victims[0]); if (v && v.siteId !== d.siteId) crossedSites.add(d.siteId); }
  for (const s of w.sites) {
    const here = living.filter(p => p.siteId === s.id); if (!here.length) continue;
    const why: Record<number, string> = {}, ok = (n: number, t: string) => { why[n] = t; }, fx = (w.fixations ?? []).filter(f => f.kind === 'fear' && f.siteId === s.id), wounds = woundsAt.get(s.id) ?? 0;
    if (fx.length || wounds) ok(1, `${wounds} wounds, ${fx.length} fears`);
    if ((fx.length || wounds) && here.some(p => Object.values(p.learnt ?? {}).some(l => l.from || l.how === 'told'))) ok(2, 'a way learned from another beside a harm');
    const held = Math.max(0, ...fx.map(f => Object.keys(f.holders).length)), aged = fx.some(f => w.ticks - f.since > LEARNING_PERIOD);
    if (held >= LADDER.LORE_HOLDERS && aged) ok(3, `a fear held by ${held}, a generation old`);
    const deeds = (w.mores?.deeds ?? []).filter(d => d.siteId === s.id); if (deeds.some(d => d.found) && here.length >= LADDER.GOSSIP_RESIDENTS) ok(4, `${deeds.filter(d => d.found).length} deeds found out among ${here.length}`);
    const ws = here.flatMap(p => theoryOf(w, p).wounds), mis = ws.filter(x => x.frame !== 'cause').length, guilty = here.filter(p => (p.guilt ?? 0) > LADDER.GUILT).length;
    if (ws.length >= LADDER.MISREAD_N && mis / ws.length >= LADDER.MISREAD && guilty) ok(5, `${mis}/${ws.length} wounds misread, ${guilty} guilty`);
    const heirs = w.people.filter(p => p.diedAt !== undefined && p.siteId === s.id && p.heired).length; if (heirs) ok(6, `${heirs} died leaving heirs`);
    const norms = (w.mores?.norms ?? []).filter(n => n.siteId === s.id && n.times >= LADDER.NORM_TIMES); if (norms.length) ok(7, `${norms.length} customs met ${LADDER.NORM_TIMES}+ times`);
    const etiN = new Map<string, number>(); for (const p of here) for (const e of p.etiologies ?? []) etiN.set(e.practiceId, (etiN.get(e.practiceId) ?? 0) + 1); const shared = [...etiN.values()].filter(n => n >= 2).length; if (shared >= LADDER.ETIOLOGY) ok(8, `${shared} practices whose cause is told the same by two or more`);
    if (crossedSites.has(s.id) || (w.mores?.exiled ?? 0) > 0 && deeds.some(d => d.response === 'expel')) ok(9, 'a deed crossed settlements or someone was put out');
    out.push({ siteId: s.id, crossed: Object.keys(why).map(Number), why });
  }
  const n7 = out.filter(r => r.crossed.includes(7)).length, any9 = out.some(r => r.crossed.includes(9));
  return { sites: out, world: n7 >= LADDER.EPIC_SITES && any9 ? [10] : [] };
}
