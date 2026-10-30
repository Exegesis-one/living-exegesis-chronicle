import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac } from '@/lib/amnesiac';
import { classifyDeclaration, freshParley, parley } from '@/lib/parley';
import { heroOf } from '@/lib/encounter';
import { ownedItems } from '@/lib/inventory';

const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };

describe('parley', () => {
  it('hears the request inside an apology and recruitment over confession', () => {
    expect(classifyDeclaration('sorry. Can you lend me a hand')).toBe('help');
    expect(classifyDeclaration('I am trying to recruit you for my army')).toBe('recruit');
    expect(classifyDeclaration('help me take over the world')).toBe('ambition');
    expect(classifyDeclaration('just your time')).toBe('terms');
    expect(classifyDeclaration('what is the weather')).toBeUndefined();
  });

  it('hears recognition, army plans and rebukes, and never repeats a line in the transcript', () => {
    expect(classifyDeclaration('do you know me')).toBe('recognition');
    expect(classifyDeclaration('I need to form an army')).toBe('recruit');
    expect(classifyDeclaration('You should know more')).toBe('rebuke');
    const s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7), 60), 'Crard', 'n', 'm');
    const r = s.characters.find(c => c.communityId)!;
    let p = freshParley(), st = s; const replies: string[] = [];
    for (const q of ['do you know me', 'WIll you help me', 'I need to form an army', 'You should know more']) {
      const x = parley(st, r.id, q, p); expect(x.handled).toBe(true); st = x.state; p = x.parley; replies.push(x.reply);
    }
    expect(new Set(replies).size).toBe(4);
    expect(replies[3]).toMatch(/army/);
    expect(p.claims.map(c => c.kind)).toEqual(['recognition', 'help', 'recruit', 'rebuke']);
  });

  it('accumulates claims and answers repeated asks as persistence', () => {
    const s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7)), 'Crard', 'n', 'm');
    const r = s.characters.find(c => c.communityId)!;
    let p = freshParley(), st = s;
    for (const q of ['help me take over the world', 'I am trying to recruit you for my army']) { const x = parley(st, r.id, q, p); st = x.state; p = x.parley; }
    expect(p.claims.map(c => c.kind)).toEqual(['ambition', 'recruit']);
    const first = parley(st, r.id, 'Will you come with me?', p);
    if (first.joined) return;
    const second = parley(first.state, r.id, 'Will you come with me?', first.parley);
    expect(second.reply).not.toBe(first.reply);
    expect(second.parley.patience).toBeLessThan(first.parley.patience);
  });

  it('retains the promoted adult’s real possessions rather than replacing them with a second starter pack', () => {
    const before = beginAmnesiac(seq(0.1, 0.3, 0.7));
    const hero = heroOf(before); if (!hero) throw new Error('No protagonist');
    const inherited = ownedItems(before, { kind: 'character', id: hero.id });
    const s = awaken(before, 'Crard', 'n', 'm');
    const items = ownedItems(s, { kind: 'character', id: hero.id });
    if (inherited.length) expect(items).toEqual(inherited);
    else { expect(items.length).toBeGreaterThanOrEqual(8); expect(items.length).toBeLessThanOrEqual(10); }
  });
});
