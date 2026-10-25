import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { answerDialogue } from '../lib/dialogue';
import { checkCoherence, iterateReading, METHODS, OPERATORS } from '../lib/hermeneutics';
import { genesisTales, livingTales } from '../lib/etiology';
import { readingProfile } from '../lib/character-reading';
import { classifyQuery, hermeneuticReply, type DialogueContext } from '../lib/hermeneutic-dialogue';

const s = beginAmnesiac(rng(7));
const g = s.world!.communities[0]!;
const resident = s.characters.find(x => x.communityId === g.id)!;
const council: DialogueContext = { kind: 'council', disputeId: 'q1', claim: { subject: 'Who gave the keeper the right to decide for the neighbours', predicate: 'who may bind other households', questionId: 'q1', evidenceIds: [] } };

describe('genesis etiology', () => {
  it('each community starts with two or three tales', () => {
    for (const c of s.world!.communities) { const n = genesisTales(s, c).length; expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(3); }
  });
  it('tales are deterministic and keep their genesis recension', () => {
    expect(livingTales(s, g).map(t => t.current)).toEqual(livingTales(s, g).map(t => t.current));
    expect(livingTales(s, g).every(t => t.versions[0]!.kind === 'genesis')).toBe(true);
  });
});

describe('seven methods', () => {
  it('every method produces a distinct, coherent proposition', () => {
    const outs = METHODS.map(m => OPERATORS[m]('The keeper holds the nets for the households', 'the whale breaks the boats on the water'));
    expect(new Set(outs).size).toBe(7);
  });
  it('coherence penalises tautology and noise', () => {
    expect(checkCoherence('debt is debt')).toBeLessThan(0.3);
    expect(checkCoherence('The keeper may bind households only while the labour is witnessed')).toBeGreaterThan(0.6);
  });
  it('iteration keeps an append-only ancestry', () => {
    const c = iterateReading({ text: 'The tide rises because the lung breathes', label: 'tale' }, [{ method: 'skeptical', lens: { text: 'nets and boats', label: 'a' } }, { method: 'dialectical', lens: { text: 'debt and labour', label: 'b' } }], g.id, resident.id, 3);
    expect(c.ancestry.length).toBe(2);
    expect(c.ancestry[1]!.sourceText).toBe(c.ancestry[0]!.outputProposition);
  });
});

describe('character reading', () => {
  it('every adult resident holds a traceable current claim', () => {
    const adults = s.characters.filter(c => c.communityId);
    for (const c of adults) expect(readingProfile(s, c).currentClaim?.ancestry.length ?? 0).toBeGreaterThan(0);
  });
  it('residents of one community diverge in their claims', () => {
    const folk = s.characters.filter(c => c.communityId === g.id);
    const claims = new Set(folk.map(c => readingProfile(s, c).currentClaim?.proposition));
    expect(claims.size).toBeGreaterThan(1);
  });
});

describe('context-first council dialogue', () => {
  it('classifies the Derevo presses', () => {
    expect(classifyQuery('Decide what?').kind).toBe('what-is-decided');
    expect(classifyQuery('Why?').kind).toBe('why');
    expect(classifyQuery('Trace your argument').kind).toBe('trace');
    expect(classifyQuery('What do you mean by debt?')).toEqual({ kind: 'what-does-X-mean', word: 'debt' });
  });
  it('"Decide what?" in council returns the subject and stake, not a family tree', () => {
    const a = answerDialogue(s, resident, 'Decide what?', '', undefined, council);
    expect(a.body).toMatch(/keeper/);
    expect(a.body).toMatch(/what rides on it for me/);
    expect(a.body).not.toMatch(/child|line here|joined to/);
  });
  it('a neighbour question in council never recites kinship', () => {
    const a = answerDialogue(s, resident, 'you said who gave the keeper the right to decide for the neighbours and I am asking what specifically is going to be decided upon?', '', undefined, council);
    expect(a.body).not.toMatch(/child|joined to|line here/);
  });
  it('repeated "why" walks further up the chain', () => {
    const a = answerDialogue(s, resident, 'Why?', '', undefined, council);
    const b = answerDialogue(s, resident, 'Why?', '', a.memory, council);
    expect(b.memory.reading?.level).toBe(1);
    expect(b.body).not.toBe(a.body);
  });
  it('trace walks from source to position', () => {
    const r = hermeneuticReply(s, resident, 'Trace your argument', council)!;
    expect(r.body).toMatch(/^Source:/);
    expect(r.body).toMatch(/My position:/);
  });
  it('unclassifiable council input asks for clarification instead of bewilderment', () => {
    const a = answerDialogue(s, resident, 'flibberty gibbet wobble', '', undefined, council);
    expect(a.body).not.toMatch(/heard stranger talk|talk in riddles/);
    expect(a.body).toMatch(/matter before us/);
  });
});
