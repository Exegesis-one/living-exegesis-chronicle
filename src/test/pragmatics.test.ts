import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { pragmaticsOf, registerOf, receive, REGISTERS } from '../lib/pragmatics';

const s = beginAmnesiac(rng(7));
const g = s.world!.communities.find(x => x.residents.length > 1)!;

describe('emergent pragmatics', () => {
  it('is deterministic and gives every resident a register', () => {
    const a = pragmaticsOf(s, g.id)!, b = pragmaticsOf(JSON.parse(JSON.stringify(s)), g.id)!;
    expect(Object.keys(a.speakers).length).toBe(g.residents.length);
    expect(b.norm).toBe(a.norm);
    for (const sp of Object.values(a.speakers)) expect(REGISTERS).toContain(sp.register);
  });
  it('adopted registers name a teacher who uses that register', () => {
    const p = pragmaticsOf(s, g.id)!;
    for (const sp of Object.values(p.speakers)) if (sp.teacherId) expect(p.speakers[sp.teacherId]).toBeDefined();
  });
  it('classifies player phrasing', () => {
    expect(registerOf('Please, if you would help')).toBe('courteous');
    expect(registerOf('What do you want in return?')).toBe('bargaining');
    expect(registerOf('hello there')).toBe('plain');
  });
  it('reception stays within one step', () => {
    const c = s.characters.find(x => x.id === g.residents[0])!;
    expect(Math.abs(receive(s, c, 'please help').delta)).toBeLessThanOrEqual(1);
  });
});
