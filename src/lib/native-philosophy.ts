// The first philosophy of a native people: someone examining their OWN concepts, not just using them.
// Read-time and deterministic over recorded contacts; nothing is stored or scripted. Two kinds of
// inquiry are recognised, each grounded on receipts, and a philosopher is one who has made both and
// can also say of themselves what they say of others:
//  - 'extension': the person calls several things by one form, and has been shown by someone who
//    distinguishes them (different forms for the same things) that their word does not divide where
//    another's does -- a concept's reach has been put in question.
//  - 'dispute': the person holds one reason for a kept form, has been TOLD another's different reason
//    by that very person, and still holds their own -- a concept's ground has been weighed.
// The requirement of both, and of self-reference, is this engine's posit for "analysing one's own
// concepts" (cf. Socratic elenchus; Sellars's Myth of the Given for the self-posit); not every person
// need qualify, and the world is only ready once at least one does.
import type { NativeCivilization } from './native-civilization';

export interface Inquiry { kind: 'extension' | 'dispute'; personId: string; otherId: string; subject: string[]; grounds: string[]; statement: string }
export interface Philosophy { begun: boolean; philosophers: string[]; inquiries: Inquiry[] }

export function nativePhilosophy(w: NativeCivilization): Philosophy {
  const inquiries: Inquiry[] = [], form = (p: NativeCivilization['people'][number], k: string) => p.known[k]?.form.join('|');
  const byPair = new Map<string, Map<string, string>>(); // "actor>listener" -> referent -> episode id
  for (const e of w.episodes) { const key = `${e.actor}>${e.listener}`; (byPair.get(key) ?? byPair.set(key, new Map()).get(key))?.set(e.referent, e.id); }
  const told = new Map<string, Map<string, string>>(); // "teller>hearer" -> referent -> story id
  for (const p of w.people) for (const s of p.stories) if (s.kind === 'received' && s.referent) (told.get(`${s.fromId}>${p.id}`) ?? told.set(`${s.fromId}>${p.id}`, new Map()).get(`${s.fromId}>${p.id}`))?.set(s.referent, s.id);
  for (const p of w.people) {
    if (p.diedAt !== undefined) continue; // survey round R1: residents born during growth reason too; founders alone fall to ~6 by entry
    const groups = new Map<string, string[]>();
    for (const k of Object.keys(p.known)) { const f = form(p, k); if (f) (groups.get(f) ?? groups.set(f, []).get(f))?.push(k); }
    for (const q of w.people) {
      if (q.id === p.id) continue;
      const shown = byPair.get(`${q.id}>${p.id}`);
      if (shown) for (const ks of groups.values()) {
        const seen = ks.filter(k => shown.has(k));
        for (const a of seen) { const b = ks.find(k => k !== a && form(q, k) && form(q, a) && form(q, k) !== form(q, a)); if (b) { inquiries.push({ kind: 'extension', personId: p.id, otherId: q.id, subject: [a, b],
          grounds: [shown.get(a) ?? '', ...(shown.has(b) ? [shown.get(b) ?? ''] : [])].filter(Boolean),
          statement: `${p.name} calls ${a} and ${b} by one form; ${q.name}, who showed ${a}, has two` }); break; } }
      }
      const heard = told.get(`${q.id}>${p.id}`);
      if (heard) for (const [practiceId, mine] of (p.etiologies ?? []).map(x => [x.practiceId, x] as const)) {
        const g = w.practices.find(x => x.id === practiceId), theirs = (q.etiologies ?? []).find(x => x.practiceId === practiceId);
        if (!g || !theirs || !heard.has(g.referent) || (theirs.causeKind === mine.causeKind && theirs.causeId === mine.causeId)) continue;
        inquiries.push({ kind: 'dispute', personId: p.id, otherId: q.id, subject: [g.referent], grounds: [heard.get(g.referent) ?? '', mine.id, theirs.id],
          statement: `${p.name} was told by ${q.name} that ${g.referent} is kept for ${theirs.causeKind} reasons, and holds ${mine.causeKind} reasons still` });
        break;
      }
    }
  }
  const philosophers = w.people.filter(p => (p.posits ?? []).some(x => x.aboutId === p.id) && ['extension', 'dispute'].every(k => inquiries.some(i => i.personId === p.id && i.kind === k))).map(p => p.id);
  return { begun: philosophers.length > 0, philosophers, inquiries };
}

/** A rival theory about one practice: a kind of cause and who holds it. */
export interface Camp { cause: string; holders: string[] }
/** One practice about which the people are divided into standing rival theories. */
export interface School { referent: string; camps: Camp[] }
/**
 * Competing theories, as measured at the end of a world: for some practice, at least two different causes are held, each by at least
 * two living adults, and someone in one camp has been told the other's reason and kept their own (a recorded dispute between camps).
 * Nothing here is assigned: the camps are whatever the people's own etiologies came to, and a world with none reports none.
 */
export function theoriesOf(w: NativeCivilization, inquiries: readonly Inquiry[] = nativePhilosophy(w).inquiries): School[] {
  const out: School[] = [], living = w.people.filter(p => p.diedAt === undefined);
  for (const g of w.practices) {
    const camps = new Map<string, string[]>();
    for (const p of living) { const e = (p.etiologies ?? []).find(x => x.practiceId === g.id); if (e) { const k = `${e.causeKind}:${e.causeId}`; (camps.get(k) ?? camps.set(k, []).get(k))?.push(p.id); } }
    const held = [...camps].filter(([, h]) => h.length >= 2).map(([cause, holders]) => ({ cause, holders }));
    if (held.length < 2) continue;
    const owner = new Map(held.flatMap(c => c.holders.map(h => [h, c.cause] as const)));
    const disputed = inquiries.some(i => i.kind === 'dispute' && i.subject.includes(g.referent) && owner.has(i.personId) && owner.has(i.otherId) && owner.get(i.personId) !== owner.get(i.otherId));
    if (disputed) out.push({ referent: g.referent, camps: held });
  }
  return out;
}

/** Where a world sits on the way to competing theories, step by step; each count is measured, none assigned. */
export interface TheoryFunnel { holders: number; sharedReferents: number; rivalReferents: number; disputedReferents: number; schools: number; causeKinds: number; referents: number }
export function theoryFunnel(w: NativeCivilization, inquiries: readonly Inquiry[] = nativePhilosophy(w).inquiries): TheoryFunnel {
  const byRef = new Map<string, Map<string, Set<string>>>(), kinds = new Set<string>();
  for (const p of w.people) { if (p.diedAt !== undefined) continue; for (const e of p.etiologies ?? []) { const g = w.practices.find(x => x.id === e.practiceId); if (!g) continue; kinds.add(e.causeKind);
    const m = byRef.get(g.referent) ?? byRef.set(g.referent, new Map()).get(g.referent)!, k = `${e.causeKind}:${e.causeId}`; (m.get(k) ?? m.set(k, new Set()).get(k))?.add(p.id); } }
  const holders = new Set(w.people.filter(p => p.diedAt === undefined && (p.etiologies ?? []).length).map(p => p.id)).size, disputed = new Set(inquiries.filter(i => i.kind === 'dispute').flatMap(i => i.subject));
  const rows = [...byRef];
  return { holders, referents: rows.length, causeKinds: kinds.size,
    sharedReferents: rows.filter(([, m]) => new Set([...m.values()].flatMap(s => [...s])).size >= 2).length,
    rivalReferents: rows.filter(([, m]) => m.size >= 2).length,
    disputedReferents: rows.filter(([r, m]) => m.size >= 2 && disputed.has(r)).length,
    schools: rows.filter(([, m]) => [...m.values()].filter(s => s.size >= 2).length >= 2).length };
}
