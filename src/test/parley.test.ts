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

  it('gives the protagonist 8 to 10 starting items', () => {
    const s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7)), 'Crard', 'n', 'm');
    const n = ownedItems(s, { kind: 'character', id: heroOf(s)!.id }).length;
    expect(n).toBeGreaterThanOrEqual(8);
    expect(n).toBeLessThanOrEqual(10);
  });
});
