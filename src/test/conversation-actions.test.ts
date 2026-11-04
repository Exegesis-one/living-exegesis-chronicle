import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { barter, heroOf } from '../lib/encounter';
import { askOwnQuestion } from '../lib/dispute';
import { answerDialogue } from '../lib/dialogue';
import { freshParley, parley, classifyDeclaration } from '../lib/parley';
import { personaOf } from '../lib/persona';
import { lastTransaction } from '../lib/conversation-actions';
import type { ItemCard } from '../lib/inventory';

const initial = beginAmnesiac(rng(11));
const resident = initial.characters.find(c => c.communityId);
const hero = heroOf(initial);
if (!resident || !hero) throw new Error('Expected a protagonist and resident');
const item: ItemCard = { id: 'test-chisel', name: 'FocalSean Chisel', kind: 'tool', description: 'A stone-cutting chisel', use: 'Cut and shape stone', citation: { text: 'stone', cite: 'test folio', note: '' }, owner: { kind: 'character', id: hero.id }, equipped: false, chapter: 1 };
const state = { ...initial, items: [item] };

describe('grounded action conversation', () => {
  it('life-purpose questions reach personal wants even during price negotiation', () => {
    const q = 'wHAT DO YOU WANT FROM LIFE?';
    expect(classifyDeclaration(q)).toBeUndefined();
    const prior = { ...freshParley(), frame: 'recruitment' as const };
    expect(parley(state, resident.id, q, prior).handled).toBe(false);
    const r = answerDialogue(state, resident, q, '');
    expect(r.intent).toBe('self');
    expect(r.body).toContain(personaOf(state, resident).want);
    expect(answerDialogue(state, resident, q, '', undefined, { kind: 'ambient' }, { simulation: true }).intent).toBe('self');
  });
  it('accepted gifts are observed, remembered after reload, and do not recruit anyone', () => {
    const gift = barter(state, resident.id, [item.id], []);
    expect(gift.accepted).toBe(true);
    expect(gift.state.items?.[0]?.owner.id).toBe(resident.id);
    const restored = JSON.parse(JSON.stringify(gift.state));
    const c = restored.characters.find((x: { id: string }) => x.id === resident.id);
    expect(lastTransaction(c)?.kind).toBe('gift');
    expect(c.companion).toBe(resident.companion);
    const like = askOwnQuestion(restored, resident.id, 'Do you like it');
    expect(like.reply).toContain(item.name);
    const acknowledge = askOwnQuestion(like.state, resident.id, 'I gave you a gift');
    expect(acknowledge.reply).toContain(item.name);
    const remembered = acknowledge.state.characters.find(x => x.id === resident.id)?.recollections?.at(-1)?.conversation;
    expect(remembered?.fact?.source).toBe('observed');
    expect(remembered?.transaction?.received[0]?.id).toBe(item.id);
    expect(parley(like.state, resident.id, 'I gave you a gift', { ...freshParley(), frame: 'recruitment' }).handled).toBe(false);
  });
  it('offers and rejected or stale exchanges never create gift memories', () => {
    const unavailable = barter(state, resident.id, ['missing-item'], []);
    expect(unavailable.accepted).toBe(false);
    expect(unavailable.state).toBe(state);
    const reply = askOwnQuestion(state, resident.id, 'I paid you');
    expect(reply.state.items).toEqual(state.items);
    expect(lastTransaction(reply.state.characters.find(c => c.id === resident.id) ?? resident)).toBeUndefined();
    const asked = reply.state.characters.find(c => c.id === resident.id)?.recollections?.at(-1)?.conversation;
    expect(asked?.fact?.claim).toBe('No completed exchange is recorded');
  });
  it('a two-way exchange remains barter even if later called a gift', () => {
    // Whether a chisel is wanted depends on the resident's work; use the first resident who would trade for it.
    const offer = (r: typeof resident) => { const theirs = { ...item, id: 'their-chisel', name: 'Other Chisel', owner: { kind: 'character' as const, id: r.id } }; const trusted = { ...state, items: [item, theirs], characters: state.characters.map(c => c.id === r.id ? { ...c, bonds: { player: 5 } } : c) }; return { theirs, trade: barter(trusted, r.id, [item.id], [theirs.id]) }; };
    const trader = state.characters.filter(c => c.communityId).find(r => offer(r).trade.accepted) ?? resident;
    const { theirs, trade } = offer(trader);
    expect(trade.accepted).toBe(true);
    const reply = askOwnQuestion(trade.state, resident.id, 'I gave you a gift');
    expect(reply.reply).toContain(theirs.name);
    const memory = reply.state.characters.find(c => c.id === resident.id)?.recollections?.at(-1)?.conversation;
    expect(memory?.transaction?.kind).toBe('barter');
  });
});