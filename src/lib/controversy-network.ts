import type { NativeCivilization, NativePerson } from './native-civilization';
import type { ContestedCause, Reading } from './contested-causes';
import { controversyMembers } from './controversy-membership';
import { commentaryOf } from './commentary-record';

/**
 * Controversy Network: an observational projection over existing records, never saved.
 * Citation edges are posit teacherId credits; cohorts are positions in historical time (birth tick,
 * founders = no birth record); stances come from controversyMembers; splits from commentaryOf.
 */
export type Stance = Reading['stance'];
export type Cohort = 'Founders' | 'Early-born' | 'Middle-born' | 'Late-born';
export interface CitationHub { personId: string; citations: number; citers: number; dead: boolean }
export interface CohortRow { cohort: Cohort; people: number; stances: Record<Stance, number>; contradictions: number }
export interface Dossier { personId: string; cohort: Cohort; stances: Record<Stance, number>; contradictions: number; controversies: string[]; cites: string[]; citedBy: number }
export interface ControversyNetwork {
  hubs: CitationHub[]; topThreeShare: number; deadShare: number;
  cohorts: CohortRow[]; splits: { causeId: string; tick: number; personId: string; entryId: string }[];
  dossiers: Dossier[];
}

const STANCES: Stance[] = ['Founder reading', 'Ground reading', 'Teller reading', 'Skeptical reading'];
const blank = () => Object.fromEntries(STANCES.map(s => [s, 0])) as Record<Stance, number>;

export function cohortsOf(people: readonly NativePerson[]): Map<string, Cohort> {
  const born = people.filter(p => p.bornAt !== undefined).map(p => p.bornAt!).sort((a, b) => a - b);
  const cut = (q: number) => born[Math.floor((born.length - 1) * q)] ?? 0;
  const a = cut(1 / 3), b = cut(2 / 3);
  return new Map(people.map(p => [p.id, p.bornAt === undefined ? 'Founders' : p.bornAt <= a ? 'Early-born' : p.bornAt <= b ? 'Middle-born' : 'Late-born']));
}

export function controversyNetwork(w: NativeCivilization, causes: readonly ContestedCause[]): ControversyNetwork {
  const byId = new Map(w.people.map(p => [p.id, p]));
  const credits = new Map<string, { n: number; citers: Set<string> }>(), cites = new Map<string, Set<string>>();
  for (const p of w.people) for (const x of p.posits ?? []) if (x.teacherId && x.teacherId !== p.id) {
    const c = credits.get(x.teacherId) ?? { n: 0, citers: new Set<string>() }; c.n++; c.citers.add(p.id); credits.set(x.teacherId, c);
    (cites.get(p.id) ?? cites.set(p.id, new Set()).get(p.id)!).add(x.teacherId);
  }
  const total = [...credits.values()].reduce((s, c) => s + c.n, 0);
  const hubs = [...credits].map(([personId, c]) => ({ personId, citations: c.n, citers: c.citers.size, dead: byId.get(personId)?.diedAt !== undefined }))
    .sort((a, b) => b.citations - a.citations || a.personId.localeCompare(b.personId));
  const share = (xs: CitationHub[]) => total ? xs.reduce((s, h) => s + h.citations, 0) / total : 0;
  const cohort = cohortsOf(w.people), dossiers = new Map<string, Dossier>();
  const ticks = new Map(w.episodes.map(e => [e.id, e.tick])), splits: ControversyNetwork['splits'] = [];
  for (const c of causes) {
    for (const m of controversyMembers(c, w.people)) {
      const d = dossiers.get(m.personId) ?? { personId: m.personId, cohort: cohort.get(m.personId)!, stances: blank(), contradictions: 0, controversies: [], cites: [...(cites.get(m.personId) ?? [])], citedBy: credits.get(m.personId)?.citers.size ?? 0 };
      d.stances[m.stance]++; d.contradictions += m.ownContradictions; d.controversies.push(c.causeId); dossiers.set(m.personId, d);
    }
    for (const e of commentaryOf(c, w.people, id => ticks.get(id), id => id)) if (e.kind === 'school_split')
      splits.push({ causeId: c.causeId, tick: e.tick, personId: e.speakerIds[0]!, entryId: e.citedEntryIds[0]! });
  }
  const order: Cohort[] = ['Founders', 'Early-born', 'Middle-born', 'Late-born'];
  const cohorts = order.map(k => {
    const ds = [...dossiers.values()].filter(d => d.cohort === k), stances = blank();
    for (const d of ds) for (const s of STANCES) stances[s] += d.stances[s];
    return { cohort: k, people: ds.length, stances, contradictions: ds.reduce((s, d) => s + d.contradictions, 0) };
  });
  return { hubs, topThreeShare: share(hubs.slice(0, 3)), deadShare: share(hubs.filter(h => h.dead)), cohorts,
    splits: splits.sort((a, b) => a.tick - b.tick), dossiers: [...dossiers.values()].sort((a, b) => b.controversies.length - a.controversies.length || a.personId.localeCompare(b.personId)) };
}
export { STANCES };
