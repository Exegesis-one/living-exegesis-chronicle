import { describe, expect, it } from 'vitest';
import { advanceLivingAtlas, awaken, awakeningDraft, beginAmnesiac, characterName, suggestEntry, type AmnesiacState } from '../lib/amnesiac';
import { makeQuestion, occupationFor, OCCUPATION_TIERS, settlementTier } from '../lib/social';
import { foundationalMemory, hearMemory } from '../lib/memory';
import { chronicleEntries } from '../components/exegesis/Chronicle';
import { peopleByTown } from '../components/exegesis/People';

const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length] ?? 0; };
const cite = { text: 'Remember the river and the king who ruled it.', cite: 'Test · folio 1 ¶1 s.1', note: '' };
const target = { id: 'b', residentId: 'b', kind: 'resident' as const, name: 'Bram', x: 0, y: 0 };

describe('a new book starts in a living world', () => {
  it('charts three cited places and waits for the generated protagonist', () => {
    const s = beginAmnesiac(seq(0.1, 0.3, 0.7, 0.5, 0.2, 0.9));
    expect(s.places.length).toBeGreaterThanOrEqual(3);
    expect(s.places.every(p => p.citation.cite.includes('folio'))).toBe(true);
    expect(s.awakening).toBe(true);
    expect(s.characters[0]?.communityId).toBeUndefined();
    expect(s.characters.length).toBeGreaterThan(10);
    expect(s.current?.text).toBeTruthy();
  });
  it('awakening keeps the renamed name and the edited memory with the passage citation', () => {
    const s = beginAmnesiac(seq(0.1, 0.3, 0.7));
    const woke = awaken(s, 'Seanric Almley', 'A note', 'The winter when the dunes swallowed the eastern road');
    expect(woke.awakening).toBe(false);
    const hero = woke.characters[0];
    if (!hero) throw new Error('Missing protagonist');
    expect(characterName(hero, 0)).toBe('Seanric Almley');
    expect(woke.characters[0]?.memory?.text).toBe('The winter when the dunes swallowed the eastern road');
    expect(woke.characters[0]?.memory?.citation.cite).toBe(s.current?.cite);
    expect(awakeningDraft(s.current?.text ?? '').name).toBeTruthy();
  });
  it('begins populating as soon as play begins', () => {
    const s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7)), 'Crard', 'n', 'm');
    const grown = advanceLivingAtlas(s, 60_000);
    expect(grown.world?.infill.length).toBeGreaterThan(0);
    expect(grown.world?.communities.length).toBeGreaterThan(0);
  });
});

describe('profession as ideology', () => {
  it('asks the trade’s own questions', () => {
    expect(makeQuestion('a', target, cite, 4, 'Copyist')?.text).toMatch(/version of the account|ledger|names are copied/);
    expect(makeQuestion('a', target, cite, 4, 'Provision keeper')?.text).toMatch(/granary|stores|key/);
    expect(makeQuestion('a', target, cite, 4, 'Net mender')?.text).toMatch(/fish|net|boat/);
  });
  it('unlocks civic trades only as the settlement grows', () => {
    expect(settlementTier(0, 1)).toBe(0); expect(settlementTier(2, 3)).toBe(1); expect(settlementTier(5, 3)).toBe(2);
    const frontier = Array.from({ length: 40 }, (_, i) => occupationFor('A book of letters by the sea.', 0, i));
    expect(frontier.every(t => (OCCUPATION_TIERS[0] as readonly string[]).includes(t))).toBe(true);
    expect(occupationFor('He would read every letter in the book.', 2, 0)).toMatch(/Copyist|Chronicler/);
  });
});

describe('foundational memories', () => {
  it('no longer uses the shared temperament sentences', () => {
    for (const text of ['The sea was calm.', 'He walked in darkness.', 'A fair light rose.']) {
      const note = suggestEntry(text, 'character', { field: 'Name' }).note;
      expect(note).not.toMatch(/pity|manners deserve/);
      expect(note).toMatch(/remembers:/);
    }
  });
  it('is reproducible and varies between passages', () => {
    expect(foundationalMemory('The tide came in over the nets.')).toEqual(foundationalMemory('The tide came in over the nets.'));
    const set = new Set(['The tide came in.', 'The king was crowned.', 'The grave was dug.', 'A fire burned.', 'A letter came.'].map(t => foundationalMemory(t).text));
    expect(set.size).toBe(5);
  });
  it('heard memories are kept once and bounded', () => {
    expect(hearMemory(['a'], 'a')).toEqual(['a']);
    expect(hearMemory(['a', 'b', 'c', 'd'], 'e')).toEqual(['b', 'c', 'd', 'e']);
  });
  it('memories spread between residents and can become a community myth', () => {
    let s: AmnesiacState = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7)), 'Crard', 'n', 'm');
    for (let i = 0; i < 80; i++) s = advanceLivingAtlas(s, 5_000);
    expect(s.characters.some(c => c.heard?.length)).toBe(true);
    for (let i = 0; i < 400 && !s.world?.communities.some(g => g.myths?.length); i++) s = advanceLivingAtlas(s, 5_000);
    const myth = s.world?.communities.flatMap(g => g.myths ?? [])[0];
    expect(myth?.citation.cite).toContain('folio');
    expect(chronicleEntries(s).some(([, js]) => js.some(j => j.heading.startsWith('A myth')))).toBe(true);
  });
});

describe('register and chronicle', () => {
  it('lists people alphabetically within their town, the party first', () => {
    let s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7)), 'Crard', 'n', 'm');
    s = advanceLivingAtlas(s, 200_000);
    const groups = peopleByTown(s);
    expect(groups[0]?.[0]).toBe('The party');
    for (const [, people] of groups) {
      const names = people.map(c => c.entries.find(e => e.field === 'Name')?.value ?? '');
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    }
    expect(chronicleEntries(s)[0]?.[0]).toBe(1);
  });
});
