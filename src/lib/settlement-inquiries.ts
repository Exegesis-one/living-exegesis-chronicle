// Field notes point at existing gaps and disagreements; they do not assign quests or invent lore.
import { characterName, type AmnesiacState } from './amnesiac';
import { ledgerOf } from './events';
import { conversationOf } from './followups';
import { eventQuestion } from './world-facts';

export type InquiryKind = 'Missing origins' | 'Broken chain' | 'Missing witness' | 'Competing explanations' | 'Rumors';
export interface SettlementInquiry { id: string; kind: InquiryKind; question: string; detail: string; residentId: string; communityId: string; eventId?: string | undefined; cite?: string; weight: number }
const cache = new WeakMap<AmnesiacState, SettlementInquiry[]>();
export function settlementInquiries(s: AmnesiacState, communityId?: string): SettlementInquiry[] {
  let all = cache.get(s);
  if (!all) {
    all = [];
    const history = ledgerOf(s);
    for (const g of s.world?.communities ?? []) {
      const people = s.characters.filter(c => c.communityId === g.id && c.diedAt === undefined);
      const first = people[0];
      if (!first) continue;
      for (const c of people) {
        const a = conversationOf(c)?.attention;
        if (a?.exhausted) all.push({ id: `gap:${c.id}:${a.entityId ?? a.object}`, kind: 'Broken chain', question: /^(why|how so|how come)[?.!]*$/i.test(a.question.trim()) ? a.domain === 'work' ? 'Who taught you your work?' : `What can you establish about ${a.object}?` : a.question, detail: `${characterName(c, 0)} reached the limit of their account of ${a.object}.`, residentId: c.id, communityId: g.id, eventId: a.domain === 'event' ? a.entityId : undefined, weight: 10 });
      }
      const local = history.filter(e => e.settlementId === g.id || (!e.settlementId && e.kind !== 'founding'));
      const dispute = [...local].reverse().find(e => e.arbitration && e.arbitration.pair.length >= 2 && e.arbitration.reasons && e.arbitration.reasons.length >= 2);
      if (dispute?.arbitration) {
        const c = people.find(p => dispute.arbitration?.pair.includes(p.id));
        if (c) all.push({ id: `competing:${dispute.id}`, kind: 'Competing explanations', question: eventQuestion(dispute), detail: `Two sides gave grounds about ${dispute.arbitration.domain}; a verdict need not settle their disagreement.`, residentId: c.id, communityId: g.id, eventId: dispute.id, cite: dispute.citation.cite, weight: 9 });
      }
      const event = [...local].reverse().find(e => !['birth', 'marriage', 'craft', 'trade', 'founding'].includes(e.kind));
      if (event) {
        const witness = people.find(c => event.witnesses?.includes(c.id));
        const c = witness ?? first;
        all.push({ id: `history:${g.id}:${event.id}`, kind: witness ? 'Missing origins' : 'Missing witness', question: eventQuestion(event), detail: `${g.name} · year ${event.year} · ${witness ? 'What happened is recorded. Its cause is still a question.' : 'No living local witness is named in this account.'}`, residentId: c.id, communityId: g.id, eventId: event.id, cite: event.citation.cite, weight: 7 });
      }
      const questioner = people.find(c => c.questions?.length);
      const q = questioner?.questions?.[0];
      if (questioner && q) all.push({ id: `question:${q.id}`, kind: 'Rumors', question: q.text.replace(/^(At|Concerning) [^:]+:\s*/, ''), detail: `${characterName(questioner, 0)} has raised a question in ${g.name}; no answer is assumed.`, residentId: questioner.id, communityId: g.id, cite: q.citation?.cite, weight: 6 });
    }
    all.sort((a, b) => b.weight - a.weight || a.id.localeCompare(b.id));
    cache.set(s, all);
  }
  const eligible = communityId ? all.filter(x => x.communityId === communityId) : all;
  // Keep different settlements and evidence visible rather than four copies of one episode.
  const selected: SettlementInquiry[] = [], used = new Set<string>(), kinds = new Set<InquiryKind>();
  const varied = eligible.filter(lead => { if (kinds.has(lead.kind)) return false; kinds.add(lead.kind); return true; });
  for (const lead of [...varied, ...eligible]) {
    const key = lead.eventId ?? lead.id;
    if (used.has(key)) continue;
    used.add(key); selected.push(lead);
    if (selected.length === 4) break;
  }
  return selected;
}