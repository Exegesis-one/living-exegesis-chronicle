import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '@/lib/amnesiac';
import { AXIOMS, contradicts, findContradiction, judgeArguments, propositionOf, reasonFor, webOf, type Argument } from '@/lib/belief-web';
import { answerDialogue } from '@/lib/dialogue';

const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };
const book = () => beginAmnesiac(seq(0.1, 0.3, 0.7), 60);
const arg = (speakerId: string, o: Partial<Argument>): Argument => ({ speakerId, claim: 'the ground is ours', ground: undefined, grounded: false, selfContradicts: false, bluster: false, line: '', ...o });

describe('webs of belief', () => {
  it('puts non-contradiction at the core of every web', () => {
    const s = book();
    for (const c of s.characters.slice(0, 6)) expect(webOf(s, c).nodes.some(n => n.id === AXIOMS[0]!.id && n.layer === 'core')).toBe(true);
  });
  it('detects p and not-p', () => {
    expect(contradicts(propositionOf('I have no coin')!, propositionOf('I have coin to pay')!)).toBe(true);
    expect(findContradiction(['I am a herder'], 'I am not a herder')).toBeDefined();
    expect(findContradiction(['I am a herder'], 'I like horses')).toBeUndefined();
    expect(propositionOf('do you have coin?')).toBeUndefined();
  });
  it('no coherence is perfect', () => {
    const s = book();
    for (const c of s.characters) expect(webOf(s, c).coherence).toBeLessThan(1);
  });
  it('a resident answers "why?" with a ground and catches a contradiction', () => {
    const s = book(), c = s.characters.find(x => x.communityId)!;
    expect(reasonFor(s, c, undefined)).toMatch(/because|reason|blood|say it|enough/i);
    const a = answerDialogue(s, c, 'I have no coin', 'lore');
    const b = answerDialogue(s, c, 'I have coin for you', 'lore', a.memory);
    expect(b.intent).toBe('contradict');
  });
  it('a grounded argument beats self-contradicting bluster before a neutral arbiter', () => {
    const s = book();
    const v = judgeArguments(s, undefined, arg('a', { grounded: true, ground: { kind: 'witnessed', text: 'I was there' } }), arg('b', { bluster: true, selfContradicts: true }));
    expect(v.winner).toBe('asker');
  });
});
