import type { ContestedCause, Reading } from './contested-causes';
import { controversyMembers } from './controversy-membership';
import type { NativePerson } from './native-civilization';

/**
 * Intellectual genealogy: who a person inherited from, who they credit with teaching them, who credits them,
 * which controversies they stand in, and where they turned from a reading they themselves hold.
 * Every edge is read off saved records (parentIds, teller etiologies, the person's own etiologies); nothing is saved.
 */
export interface Genealogy {
  personId: string; parentIds: string[]; childIds: string[];
  /** Tellers this person credits with work, most-credited first, with the etiology ids. */
  creditsTeachers: { id: string; count: number; etiologyIds: string[] }[];
  /** People who credit this person as teller of some work. */
  creditedBy: { id: string; count: number }[];
  stances: { causeId: string; stance: Reading['stance'] }[];
  /** In this controversy: holds the cause on one practice and a rival on another, the rival's id. */
  turnedFrom?: { etiologyId: string; rivalCauseId: string } | undefined;
}

export function memberIndex(causes: readonly ContestedCause[], people: readonly NativePerson[]) {
  const by = new Map<string, { causeId: string; stance: Reading['stance'] }[]>();
  for (const c of causes) for (const m of controversyMembers(c, people)) (by.get(m.personId) ?? by.set(m.personId, []).get(m.personId)!).push({ causeId: c.causeId, stance: m.stance });
  return by;
}

const tally = (ids: string[]) => { const m = new Map<string, string[]>(); ids.forEach((id, i) => (m.get(id) ?? m.set(id, []).get(id)!).push(String(i))); return m; };

export function genealogyOf(personId: string, c: ContestedCause, people: readonly NativePerson[], index: Map<string, { causeId: string; stance: Reading['stance'] }[]>): Genealogy {
  const p = people.find(x => x.id === personId);
  const ets = p?.etiologies ?? [];
  const tellers = ets.filter(e => e.causeKind === 'teller' && e.causeId !== personId);
  const tm = new Map<string, string[]>(); for (const e of tellers) (tm.get(e.causeId) ?? tm.set(e.causeId, []).get(e.causeId)!).push(e.id);
  const cb: string[] = []; for (const q of people) if (q.id !== personId) for (const e of q.etiologies ?? []) if (e.causeKind === 'teller' && e.causeId === personId) cb.push(q.id);
  const practices = new Set(c.anomalies.map(a => a.practiceKey));
  const own = ets.filter(e => practices.has(e.practiceId));
  const rival = own.some(e => e.causeId === c.causeId) ? own.find(e => e.causeId !== c.causeId) : undefined;
  return {
    personId, parentIds: p?.parentIds ?? [], childIds: people.filter(q => q.parentIds?.includes(personId)).map(q => q.id),
    creditsTeachers: [...tm].map(([id, e]) => ({ id, count: e.length, etiologyIds: e })).sort((a, b) => b.count - a.count),
    creditedBy: [...tally(cb)].map(([id, n]) => ({ id, count: n.length })).sort((a, b) => b.count - a.count),
    stances: index.get(personId) ?? [],
    turnedFrom: rival ? { etiologyId: rival.id, rivalCauseId: rival.causeId } : undefined,
  };
}
