import { describe, it, expect } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '../lib/amnesiac';
import { buildCompendiumEntry, epistemicTerms } from '../lib/compendium';

const cite = { text: 'Water and work.', cite: 'Ecclesiastes 1.1.1', note: '' };
const person = (id: string, trade: string, communityId = 'g'): CharacterCard => ({ id, communityId, entries: [
  { section: 'Basics', field: 'Name', value: id, points: null, citation: cite, chapter: 1 },
  { section: 'Basics', field: 'Occupation', value: trade, points: null, citation: cite, chapter: 1 }] });
const world = (): AmnesiacState => ({ ...emptyAmnesiac(),
  characters: [person('herder', 'horse breaker'), person('weaver', 'weaver'), person('stranger', 'mason', 'far')],
  items: [{ id: 'cloak', name: 'Felted cloak', kind: 'tool', description: 'Felted cloak. Obtained in a household exchange in year -7.', owner: { kind: 'character', id: 'herder' }, citation: cite } as never,
    { id: 'shirt', name: 'Linen shirt', kind: 'tool', description: 'Linen shirt. Made through weaver work in year 2.', owner: { kind: 'character', id: 'weaver' }, citation: cite } as never],
  world: { ticks: 0, communities: [{ id: 'g', name: 'Reed Common', siteId: 'site', residents: ['herder', 'weaver'], customs: [], visits: 0 }, { id: 'far', name: 'Far', siteId: 'site', residents: ['stranger'], customs: [], visits: 0 }],
    infill: [{ id: 'site', name: 'Reed Bank', x: 10, y: 10, terrain: 'marsh', description: 'Reeds.', anchors: [], rule: 'survey' }] } } as AmnesiacState);

describe('lived mind', () => {
  it('never lists universal dictionary words like shirt, bread or salt for someone without contact', () => {
    const s = world(), herder = s.characters[0]!;
    const words = epistemicTerms(s, herder).map(t => t.text.toLowerCase());
    for (const w of ['shirt', 'coat', 'bread', 'salt', 'water']) expect(words).not.toContain(w);
  });
  it('lists only clothing the person actually holds, with how they came by it', () => {
    const s = world(), herder = s.characters[0]!;
    const items = epistemicTerms(s, herder).filter(t => t.kind === 'item');
    expect(items.map(i => i.entityId)).toEqual(['cloak']);
    expect(items[0]?.contact).toEqual({ kind: 'direct', why: 'Obtained in a household exchange in year -7' });
  });
  it('excludes people from another community with no tie', () => {
    const s = world();
    expect(epistemicTerms(s, s.characters[0]!).some(t => t.entityId === 'stranger')).toBe(false);
  });
  it('every listed term carries a contact path', () => {
    const s = world();
    for (const t of epistemicTerms(s, s.characters[0]!)) expect(t.contact?.why).toBeTruthy();
  });
  it('an article states why the observer knows its subject', () => {
    const s = world();
    expect(buildCompendiumEntry(s, s.characters[0]!, 'cloak', 'Felted cloak').contact?.kind).toBe('direct');
  });
});
