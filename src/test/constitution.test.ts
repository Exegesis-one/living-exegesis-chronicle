import { describe, expect, it, vi } from 'vitest';
import { beginAmnesiac, type CharacterCard } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { answerDialogue, type ConversationMemory } from '../lib/dialogue';
import { settlementInquiries } from '../lib/settlement-inquiries';
import { contextualAnswer, type ConversationContext } from '../lib/conversation-context';
import { jurisdictionOf } from '../lib/jurisdiction';
import * as events from '../lib/events';
import * as beliefs from '../lib/belief-web';
import * as bodily from '../lib/bodily-beliefs';

const base = beginAmnesiac(rng(7));
const found = base.characters.find(c => c.communityId);
if (!found) throw new Error('Missing resident');
const resident: CharacterCard = { ...found, entries: found.entries.map(e => e.field === 'Occupation' ? { ...e, value: 'Net mender' } : e) };
const state = { ...base, characters: base.characters.map(c => c.id === resident.id ? resident : c) };
const ask = (text: string, prior?: ConversationMemory) => answerDialogue(state, resident, text, '', prior);

describe('live constitutional dispatch', () => {
  it('labor observation is not a fauna inquiry', () => {
    const r = ask('Watching you at the horse breaker work makes me tired');
    expect(r.memory.attention?.scope).toBe('LaborCopresenceScope');
    expect(r.memory.attention?.layer).toBe('material');
    expect(r.memory.attention?.domain).toBe('work');
  });
  it('a specific habit cannot escape to civic beliefs when no incident matches', () => {
    const r = ask('Why do you squint at strangers?');
    expect(r.memory.attention?.scope).toBe('PersonalTraitScope');
    expect(r.memory.attention?.layer).toBe('personal');
    expect(r.memory.attention?.trail.every(n => n.id.startsWith('incident:'))).toBe(true);
  });
  it('a foreign craft demurs at the material layer without claiming the speaker does it', () => {
    const r = ask('Why do you salt the hide?');
    expect(r.memory.attention?.scope).toBe('LaborCopresenceScope');
    expect(r.memory.attention?.certainty).toBe('unknown');
    expect(r.memory.attention?.exhausted).toBe(true);
    expect(r.memory.attention?.layer).toBe('material');
    expect(r.memory.attention?.trail).toEqual([]);
  });
  it('an unrecorded practice stays unknown without inventing a customary history', () => {
    const r = ask('Why do you hang dry reeds above the door?');
    expect(r.memory.attention?.scope).toBe('HistoricalCivicScope');
    expect(r.memory.attention?.certainty).toBe('unknown');
    expect(r.memory.attention?.trail).toEqual([]);
    expect(r.memory.fact).toBeUndefined();
    const saved = { ...resident, recollections: [{ withId: 'player', tick: 0, cite: '', stance: 'asked' as const, text: 'Question', conversation: r.memory }] };
    const leads = settlementInquiries({ ...state, characters: state.characters.map(c => c.id === saved.id ? saved : c) });
    const gap = leads.find(l => l.id.startsWith(`gap:${resident.id}:`));
    expect(gap?.question).toBe('Why do you hang dry reeds above the door?');
    expect(gap?.eventId).toBeUndefined();
  });
  it('a warrant question uses the active statement even when it mentions theft', () => {
    const prior: ConversationMemory = { asked: 'A claim', reply: 'I suspect Seaner took it.', turns: 1, recent: [], fact: { topic: 'claim', claim: 'I suspect Seaner took it', source: 'interpretation' } };
    const r = ask('Why did you just claim that Seaner was a thief?', prior);
    expect(r.memory.attention?.scope).toBe('DiscourseEpistemicScope');
    expect(r.memory.attention?.trail.map(n => n.claim)).toEqual(['I suspect Seaner took it']);
    expect(r.memory.attention?.trail.some(n => n.eventId)).toBe(false);
  });
  it('short presses retain the work drawer after save and stop at its last edge', () => {
    let r = ask('Teach me about your work');
    for (let i = 0; i < 3; i++) {
      const before = r.memory.attention;
      r = ask('Why?', JSON.parse(JSON.stringify(r.memory)));
      expect(r.memory.attention?.scope).toBe('LaborCopresenceScope');
      expect(r.memory.attention?.depth ?? 0).toBeLessThanOrEqual((before?.depth ?? 0) + 1);
      expect(r.memory.attention?.trail.some(n => n.layer === 'mythic')).toBe(false);
    }
    expect(r.memory.attention?.exhausted).toBe(true);
  });
  it('personal and labor drawers never retrieve civic history or the global belief web', () => {
    const ledger = vi.spyOn(events, 'ledgerOf');
    const web = vi.spyOn(beliefs, 'webOf');
    try {
      for (const q of ['Why do you squint at strangers?', 'Watching you at the horse breaker work makes me tired', 'Why do you salt the hide?']) {
        const r = contextualAnswer(state, resident, q);
        expect(r?.context.scope).toBeDefined();
      }
      expect(ledger).not.toHaveBeenCalled();
      expect(web).not.toHaveBeenCalled();
    } finally { vi.restoreAllMocks(); }
  });
  it('empty historical and discourse drawers never query childhood as replacement evidence', () => {
    const habits = vi.spyOn(bodily, 'bodilyReply');
    const ledger = vi.spyOn(events, 'ledgerOf');
    try {
      const unknown = contextualAnswer(state, resident, 'Why do you hang dry reeds above the door?');
      const warrant = contextualAnswer(state, resident, 'Why did you just say Seaner stole it?', { asked: '', reply: 'I suspect it.', turns: 1, recent: [] });
      expect(unknown?.context.certainty).toBe('unknown');
      expect(warrant?.context.scope).toBe('DiscourseEpistemicScope');
      expect(habits).not.toHaveBeenCalled();
      expect(ledger).not.toHaveBeenCalled();
    } finally { vi.restoreAllMocks(); }
  });
  it('one press follows one supported edge and cannot skip from material to mythic', () => {
    const attention: ConversationContext = { scope: 'LaborCopresenceScope', domain: 'work', subject: 'craft', object: 'bone', inquiry: 'cause', question: 'Why bone?', depth: 0, layer: 'material', certainty: 'observed', cursor: 0, trail: [
      { id: 'a', claim: 'Material account', layer: 'material', certainty: 'observed', nextId: 'b' },
      { id: 'b', claim: 'Personal account', layer: 'personal', certainty: 'remembered', nextId: 'c' },
      { id: 'c', claim: 'Institutional account', layer: 'institutional', certainty: 'reported', nextId: 'd' },
      { id: 'd', claim: 'Mythic account', layer: 'mythic', certainty: 'interpretation' },
    ] };
    let memory: ConversationMemory = { asked: '', reply: '', turns: 1, recent: [], attention };
    for (const layer of ['personal', 'institutional', 'mythic']) {
      const r = ask('Why?', memory); memory = r.memory;
      expect(memory.attention?.layer).toBe(layer);
    }
    const illegal = { ...attention, trail: [{ ...attention.trail[0], id: 'a', claim: 'Material account', layer: 'material' as const, certainty: 'observed' as const, nextId: 'd' }, attention.trail[3]].filter((n): n is NonNullable<typeof n> => !!n) };
    const end = ask('Why?', { ...memory, attention: illegal });
    expect(end.memory.attention?.cursor).toBe(0);
    expect(end.memory.attention?.exhausted).toBe(true);
    expect(end.memory.attention?.layer).toBe('material');
  });
  it('a practising tanner answers materially, while an explicit myth remains a distinct question', () => {
    const tanner = { ...resident, entries: resident.entries.map(e => e.field === 'Occupation' ? { ...e, value: 'Tanner' } : e) };
    const r = answerDialogue(state, tanner, 'Why do you salt the hide?', '');
    expect(r.memory.attention?.trail[0]?.id).toBe('work:hide-preservation');
    expect(r.memory.attention?.layer).toBe('material');
    expect(jurisdictionOf('What is your reading of the flood myth?')).toBeUndefined();
    expect(jurisdictionOf('Can I help you salt the hide?')).toBeUndefined();
  });
});
describe('Bartlett schema engine', () => {
  it('a pressed unrecorded practice is rationalized by the dominant schema, labelled as hearsay', async () => {
    const { schemaWeights, rationalizePractice } = await import('../lib/schemas');
    const first = ask('Why do you hang dry reeds above the door?');
    expect(first.memory.attention?.certainty).toBe('unknown');
    const r = ask('Why?', first.memory);
    expect(r.memory.attention?.layer).toBe('mythic');
    expect(r.memory.attention?.certainty).toBe('interpretation');
    expect(r.memory.fact?.source).toBe('interpretation');
    const g = state.world!.communities.find(x => x.id === resident.communityId)!;
    const w = schemaWeights(state, g);
    const top = (Object.keys(w) as (keyof typeof w)[]).sort((a, b) => w[b] - w[a] || a.localeCompare(b))[0];
    const rat = rationalizePractice(state, resident, 'Why do you hang dry reeds above the door?')!;
    expect(rat.primary).toBe(top);
    expect(rat.omitted).toContain('dry');
    expect(rat.practice).toBe('hang reeds above the door');
    expect(r.body ?? (r as any).reply?.body).toContain('people here say');
  });
  it('schema choice follows community values, not randomness', async () => {
    const { schemaWeights } = await import('../lib/schemas');
    const g = state.world!.communities[0]!;
    const pious = schemaWeights(state, { ...g, culture: { piety: 3, openness: -3 }, resentment: 0 });
    const aggrieved = schemaWeights(state, { ...g, culture: { order: 3, thrift: 3 }, resentment: 12 });
    expect(pious.purifying).toBeGreaterThan(pious.contractual);
    expect(aggrieved.contractual).toBeGreaterThan(aggrieved.purifying);
  });
});
