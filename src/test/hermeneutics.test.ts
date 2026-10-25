import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { answerDialogue } from '../lib/dialogue';
import { claimChain, contestsAuthority, reasonAbout, traceClaim } from '../lib/hermeneutics';

const s = beginAmnesiac(rng(7));
const resident = s.characters.find(x => x.communityId);
if (!resident) throw new Error('Opening world must have residents');

describe('hermeneutical reasoning', () => {
  it('every resident has an inspectable claim chain with a source', () => {
    const chain = claimChain(s, resident);
    expect(chain.length).toBeGreaterThan(0);
    expect(chain.some(p => p.cite)).toBe(true);
  });
  it('recognises questions that contest authority', () => {
    expect(contestsAuthority('Who gave the keeper the right to decide for the neighbours?')).toBe(true);
    expect(contestsAuthority('what is the weather like')).toBe(false);
  });
  it('answers an authority challenge from the claim chain, never bewildered', () => {
    const a = answerDialogue(s, resident, 'Who gave the keeper the right to decide for the neighbours?', '');
    expect(a.intent).toBe('reasoned');
    expect(a.body).not.toMatch(/heard stranger talk|talk in riddles|come at that another way/);
    expect(a.memory.fact?.source).toBe('interpretation');
    expect(a.memory.thread?.kind).toBe('belief');
  });
  it('a short press on the open claim walks one step deeper', () => {
    const first = answerDialogue(s, resident, 'Who gave the keeper the right to decide for the neighbours?', '');
    const second = answerDialogue(s, resident, 'Decide what?', '', first.memory);
    expect(second.intent).toBe('reasoned');
    expect(second.body).not.toBe(first.body);
    expect(second.body).not.toMatch(/heard stranger talk/);
  });
  it('a why-followup on a reasoned claim gives the ground, not a loop', () => {
    const first = answerDialogue(s, resident, 'Who gave the keeper the right to decide for the neighbours?', '');
    const third = answerDialogue(s, resident, 'why?', '', { ...first.memory, turns: 2 });
    expect(third.body).not.toMatch(/heard stranger talk/);
    expect(third.memory.fact?.claim).toBe(first.memory.fact?.claim);
  });
  it('reasoning is deterministic across identical runs', () => {
    const a = reasonAbout(s, resident, 'Who gave the keeper the right to decide for the neighbours?');
    const b = reasonAbout(s, resident, 'Who gave the keeper the right to decide for the neighbours?');
    expect(a?.body).toBe(b?.body);
  });
  it('a claim can be traced back to its immutable source', () => {
    const chain = claimChain(s, resident);
    const steps = traceClaim(s, resident, chain[0]!.id);
    expect(steps.length).toBeGreaterThanOrEqual(3);
    expect(steps.at(-1)).toMatch(/^Source: /);
  });
  it('unrelated nonsense still bewilders — the chain is not a universal answer', () => {
    const a = answerDialogue(s, resident, 'flibberty gibbet wobble', '');
    expect(a.intent).not.toBe('reasoned');
  });
});
