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

export const LADDER = { NEED: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2, 7: 1 } as Record<number, number>, LORE_HOLDERS: 3, LORE_HARMS: 3, GOSSIP_RESIDENTS: 4, MISREAD: 0.3, MISREAD_N: 3, GUILT: 0.1, NORM_TIMES: 3, ETIOLOGY: 2, EPIC_SITES: 3 };
export const LEVELS = ['alarm trace', 'mimetic re-enactment', 'landmark lore', 'reputation gossip', 'face-saving rationalization', 'ancestral exemplar', 'normative parable', 'etiological myth', 'heroic cycle', 'epic'] as const;
export interface Rung { siteId: string; crossed: number[]; why: Record<number, string>; need: Record<number, number> }
export function ladderOf(w: NativeCivilization): { sites: Rung[]; world: number[] } {
  const living = w.people.filter(p => p.diedAt === undefined), out: Rung[] = [];
  const woundsAt = new Map<string, number>(); for (const e of w.lifeEvents ?? []) if (e.kind === 'wound') woundsAt.set(e.siteId, (woundsAt.get(e.siteId) ?? 0) + 1);
  const crossedSites = new Set<string>(); for (const d of w.mores?.deeds ?? []) { const v = w.people.find(x => x.id === d.victims[0]); if (v && v.siteId !== d.siteId) crossedSites.add(d.siteId); }
  for (const s of w.sites) {
    const here = living.filter(p => p.siteId === s.id); if (!here.length) continue;
    const why: Record<number, string> = {}, ok = (n: number, t: string) => { why[n] = t; }, fx = (w.fixations ?? []).filter(f => f.kind === 'fear' && f.siteId === s.id), wounds = woundsAt.get(s.id) ?? 0;
    // A form is crossed when events here NEED it: something the lower form cannot carry. Each need is a count of such events.
    const need: Record<number, number> = {}, deeds = (w.mores?.deeds ?? []).filter(d => d.siteId === s.id), alive = (id: string) => here.some(p => p.id === id);
    need[1] = fx.length + wounds;
    // 2: a lesson that must reach someone who was not there (born after the harm, or told it)
    need[2] = fx.reduce((n, f) => n + Object.keys(f.holders).filter(id => !f.by.includes(id) && (w.people.find(p => p.id === id)?.bornAt ?? -1) > f.since).length, 0);
    // 3: a fear that outlives everyone who saw its cause, still held by several
    need[3] = fx.filter(f => w.ticks - f.since > LEARNING_PERIOD && !f.by.some(alive) && Object.keys(f.holders).filter(alive).length >= 2).length;
    // 4: a doer who has done before and was found out, among more living here than saw it
    const prior = new Map<string, number>(); let repeats = 0; for (const d of [...deeds].sort((x, y) => x.tick - y.tick)) { if (d.found && (prior.get(d.actor) ?? 0) >= 1) repeats++; prior.set(d.actor, (prior.get(d.actor) ?? 0) + 1); }
    need[4] = here.length >= LADDER.GOSSIP_RESIDENTS ? repeats : 0;
    // 5: the doer defending themselves (denied, blamed, lied) with guilt about, and wounds read as the wrong cause
    const ws = here.flatMap(p => theoryOf(w, p).wounds), mis = ws.filter(x => x.frame !== 'cause').length, guilty = here.filter(p => (p.guilt ?? 0) > LADDER.GUILT).length;
    need[5] = guilty ? deeds.filter(d => d.said === 'denied' || d.said === 'blamed' || d.lie).length + (ws.length >= LADDER.MISREAD_N && mis / ws.length >= LADDER.MISREAD ? 1 : 0) : 0;
    // 6: the dead leaving a claim to a child who lives here
    need[6] = w.people.filter(p => p.diedAt !== undefined && p.siteId === s.id && p.heired && w.people.some(c => c.parentIds?.includes(p.id) && c.diedAt === undefined && c.siteId === s.id)).length;
    // 7: a custom that has been tested: kept three times and the same deed done again and answered
    const norms = (w.mores?.norms ?? []).filter(n => n.siteId === s.id && n.times >= LADDER.NORM_TIMES && deeds.filter(d => d.kind === n.kind && d.tick > n.since && d.response).length >= 2);
    need[7] = norms.length;
    for (const [n, t] of Object.entries(LADDER.NEED)) if ((need[+n] ?? 0) >= t) ok(+n, `${need[+n]} events call for it`);
    const etiN = new Map<string, number>(); for (const p of here) for (const e of p.etiologies ?? []) etiN.set(e.practiceId, (etiN.get(e.practiceId) ?? 0) + 1); const shared = [...etiN.values()].filter(n => n >= 2).length; if (shared >= LADDER.ETIOLOGY) ok(8, `${shared} practices whose cause is told the same by two or more`);
    if (crossedSites.has(s.id) || (w.mores?.exiled ?? 0) > 0 && deeds.some(d => d.response === 'expel')) ok(9, 'a deed crossed settlements or someone was put out');
    out.push({ siteId: s.id, crossed: Object.keys(why).map(Number), why, need });
  }
  const n7 = out.filter(r => r.crossed.includes(7)).length, any9 = out.some(r => r.crossed.includes(9));
  return { sites: out, world: n7 >= LADDER.EPIC_SITES && any9 ? [10] : [] };
}
