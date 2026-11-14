import type { ContestedCause, Reading } from './contested-causes';
import type { NativePerson } from './native-civilization';

/**
 * Controversy membership: which reading each living person inhabits, derived only from their own records.
 * A school is never assigned; it is read off what the person holds and what has happened to them:
 *  - credits the practice to this cause, own contradictions mostly on other ground -> Ground reading
 *  - credits it to this cause otherwise -> Founder reading (keeps the inherited attribution)
 *  - credits the same practice to a teller instead -> Teller reading
 *  - credits it to another organism/material instead -> Skeptical reading (the attribution never worked)
 * Every reason cites receipt or etiology ids; teachers come from posit teacherId edges, kin from parentIds.
 */
export interface InhabitantProfile {
  personId: string; stance: Reading['stance']; reason: string;
  ownContradictions: number; groundDivergences: number; citedIds: string[];
  rivalCauseId?: string; teacherIds: string[]; parentIds: string[]; deadParentHolders: string[];
  practisesIt: boolean;
}

export function controversyMembers(c: ContestedCause, people: readonly NativePerson[]): InhabitantProfile[] {
  const practices = new Set(c.anomalies.map(a => a.practiceKey)), byId = new Map(people.map(p => [p.id, p]));
  const holds = (p: NativePerson | undefined) => !!p?.etiologies?.some(e => e.causeId === c.causeId && practices.has(e.practiceId));
  const out: InhabitantProfile[] = [];
  for (const p of people) {
    if (p.diedAt !== undefined) continue;
    const own = (p.etiologies ?? []).filter(e => practices.has(e.practiceId));
    if (!own.length) continue;
    const mine = own.find(e => e.causeId === c.causeId), rival = own.find(e => e.causeId !== c.causeId);
    const anomalies = c.anomalies.filter(a => a.holderId === p.id), gd = anomalies.filter(a => a.kind === 'GROUND_DIVERGENCE');
    const parentIds = p.parentIds ?? [], deadParentHolders = parentIds.filter(id => { const q = byId.get(id); return q?.diedAt !== undefined && holds(q); });
    const teacherIds = [...new Set((p.posits ?? []).filter(x => practices.has(x.aboutId) && x.teacherId).map(x => x.teacherId!))];
    const base = { personId: p.id, ownContradictions: anomalies.length, groundDivergences: gd.length, teacherIds, parentIds, deadParentHolders, practisesIt: [...practices].some(k => !!p.known[k]) };
    if (mine && anomalies.length && gd.length * 2 >= anomalies.length)
      out.push({ ...base, stance: 'Ground reading', reason: `${gd.length} of their ${anomalies.length} contradictions came on other ground`, citedIds: [mine.id, ...gd.slice(0, 3).map(a => a.contradiction.receiptId)] });
    else if (mine)
      out.push({ ...base, stance: 'Founder reading', reason: anomalies.length ? `keeps the attribution through ${anomalies.length} contradiction${anomalies.length === 1 ? '' : 's'} of their own` : 'keeps the attribution; nothing has yet contradicted them', citedIds: [mine.id, ...(mine.grounds.slice(0, 1)), ...anomalies.slice(0, 2).map(a => a.contradiction.receiptId)] });
    else if (rival)
      out.push({ ...base, stance: rival.causeKind === 'teller' ? 'Teller reading' : 'Skeptical reading', rivalCauseId: rival.causeId, reason: rival.causeKind === 'teller' ? 'credits the same work to the one who taught it' : `credits the same work to a different ${rival.causeKind}`, citedIds: [rival.id, ...rival.grounds.slice(0, 1)] });
  }
  return out;
}
