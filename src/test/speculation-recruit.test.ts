import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { classifyQuery, hermeneuticReply, speculationFrame } from '../lib/hermeneutic-dialogue';
import { livingTales } from '../lib/etiology';
import { barter, heroOf, recruit } from '../lib/encounter';

const s = beginAmnesiac(rng(7));
const g = s.world!.communities[0]!;
const resident = s.characters.find(x => x.communityId === g.id)!;

describe('speculation on framed phrases', () => {
  it('decomposes "tale of the fog" into frame and referent', () => {
    expect(speculationFrame('what is the tale of the fog?')).toEqual({ frame: 'tale', referent: 'fog' });
    expect(classifyQuery('What is the tale of the fog?').kind).toBe('speculate');
  });
  it('a known tale is recounted rather than refused', () => {
    const tale = livingTales(s, g)[0]!;
    const r = hermeneuticReply(s, resident, `What is the tale of ${tale.phenomenon.what}?`, { kind: 'ambient' })!;
    expect(r.body).not.toMatch(/cannot find your meaning/);
    expect(r.body).toContain(tale.current.split(' ')[0]!);
  });
  it('an unknown referent gets speculation, not bewilderment', () => {
    const r = hermeneuticReply(s, resident, 'What is the story of the iron well?', { kind: 'ambient' })!;
    expect(r.kind).toBe('speculate');
    expect(r.body).toMatch(/well/);
  });
});

describe('barter and recruit', () => {
  it('asking for something for nothing is refused and no item moves', () => {
    const hero = heroOf(s)!;
    const item = { id: 'i1', name: 'Rake', kind: 'tool' as const, description: 'a rake', use: 'raking', citation: { text: '', cite: '', note: '' }, owner: { kind: 'character' as const, id: resident.id }, equipped: false, chapter: 1 };
    const st = { ...s, items: [item] };
    const r = barter(st, resident.id, [], ['i1']);
    expect(r.accepted).toBe(false);
    expect(r.state.items![0]!.owner.id).toBe(resident.id);
    void hero;
  });
  it('a resident with a grievance never joins', () => {
    const st = { ...s, characters: s.characters.map(c => c.id === resident.id ? { ...c, bonds: { player: -3 } } : c) };
    const r = recruit(st, resident.id);
    expect(r.outcome).not.toBe('joins');
  });
  it('a trusted resident with no ties joins and is marked a companion', () => {
    const st = { ...s, characters: s.characters.map(c => c.id === resident.id ? { ...c, bonds: { player: 6 }, kin: undefined } : c) };
    const r = recruit(st as typeof s, resident.id);
    expect(r.outcome).toBe('joins');
    expect(r.state.characters.find(c => c.id === resident.id)!.companion).toBe(true);
  });
});
