import type { ContestedCause } from './contested-causes';

/**
 * Commentary Record: the append-only chronology of a controversy, projected from records already in the world.
 * It begins with the earliest interpretive moves (receipt, attribution, survival past a holder, contradiction,
 * qualification, school split), not with councils. Nothing is saved or invented: an entry exists only when its
 * record exists. Council kinds are reserved for later saved rulings, which append and never replace.
 */
export type CommentaryKind = 'receipt' | 'formation' | 'ritualization' | 'contradiction' | 'school_split' | 'qualification' | 'normative_ruling' | 'preserved_dissent' | 'minority_revival';
export interface CommentaryEntry { id: string; tick: number; kind: CommentaryKind; speakerIds: string[]; citedEntryIds: string[]; gloss: string }
export interface CommentaryPerson { id: string; diedAt?: number | undefined; etiologies?: { id: string; practiceId: string; causeKind: string; causeId: string; grounds: string[] }[] | undefined }

export function commentaryOf(c: ContestedCause, people: readonly CommentaryPerson[], tickOf: (episodeId: string) => number | undefined, name: (id: string) => string): CommentaryEntry[] {
  const out: CommentaryEntry[] = [];
  const practices = new Set(c.anomalies.map(a => a.practiceKey));
  const held = people.flatMap(p => (p.etiologies ?? []).filter(e => e.causeId === c.causeId && practices.has(e.practiceId)).map(e => ({ p, e, t: tickOf(e.grounds[0] ?? '') })))
    .filter((x): x is typeof x & { t: number } => x.t !== undefined).sort((a, b) => a.t - b.t);
  const first = held[0];
  if (first) {
    const r = first.e.grounds[0]!;
    out.push({ id: `receipt:${r}`, tick: first.t, kind: 'receipt', speakerIds: [first.p.id], citedEntryIds: [r], gloss: `The working ${name(first.e.practiceId)} is recorded.` });
    out.push({ id: `formation:${first.e.id}`, tick: first.t, kind: 'formation', speakerIds: [first.p.id], citedEntryIds: [r, first.e.id], gloss: `${name(first.p.id)} credits ${name(first.e.practiceId)} to ${name(c.causeId)}.` });
  }
  // The claim outlives a holder: the first holder to die while another still holds it.
  const dead = held.filter(x => x.p.diedAt !== undefined).sort((a, b) => a.p.diedAt! - b.p.diedAt!)[0];
  if (dead && held.some(x => x.p.id !== dead.p.id && (x.p.diedAt ?? Infinity) > dead.p.diedAt!))
    out.push({ id: `ritualization:${dead.p.id}`, tick: dead.p.diedAt!, kind: 'ritualization', speakerIds: [dead.p.id], citedEntryIds: [dead.e.id], gloss: `${name(dead.p.id)} dies; others keep the claim without them.` });
  const byTick = [...c.anomalies].sort((a, b) => a.contradiction.tick - b.contradiction.tick);
  const fc = byTick[0];
  if (fc) out.push({ id: `contradiction:${fc.id}`, tick: fc.contradiction.tick, kind: 'contradiction', speakerIds: [fc.holderId], citedEntryIds: [fc.contradiction.receiptId], gloss: `The working ${fc.contradiction.success ? 'succeeds without' : 'fails with'} ${name(c.causeId)} present.` });
  const q = byTick.find(a => a.kind === 'GROUND_DIVERGENCE');
  if (q) out.push({ id: `qualification:${q.id}`, tick: q.contradiction.tick, kind: 'qualification', speakerIds: [q.holderId], citedEntryIds: [q.contradiction.receiptId, ...(q.counterReceiptId ? [q.counterReceiptId] : [])], gloss: `The same work gives another result on other ground.` });
  // A school split: someone credits the same practice to a different cause.
  let split: CommentaryEntry | undefined;
  for (const p of people) for (const e of p.etiologies ?? []) {
    if (!practices.has(e.practiceId) || e.causeId === c.causeId) continue;
    const t = tickOf(e.grounds[0] ?? ''); if (t === undefined || (split && split.tick <= t)) continue;
    split = { id: `school_split:${e.id}`, tick: t, kind: 'school_split', speakerIds: [p.id], citedEntryIds: [e.id], gloss: `${name(p.id)} credits ${name(e.practiceId)} to ${name(e.causeId)} instead.` };
  }
  if (split) out.push(split);
  return out.sort((a, b) => a.tick - b.tick);
}
