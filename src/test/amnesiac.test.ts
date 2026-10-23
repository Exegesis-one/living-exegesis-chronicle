import { describe, expect, it } from 'vitest';
import { addCharacter, advancePhase, applyRoll, chartPlace, drawCard, emptyAmnesiac, inscribe, readOn, resolvePage, rollDice, writeJournal } from '@/lib/amnesiac';
import { getBook } from '@/lib/library';

const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]!; };

describe('Exegesis Amnesiac rules', () => {
  it('halves an overflowing page until it fits the book', () => {
    expect(resolvePage(400, 25)).toEqual({ page: 25, halvings: 4 });
    expect(resolvePage(0, 25).page).toBe(1);
  });
  it('D6 picks one of six books; D50 tens and D9 ones give the page', () => {
    const r = rollDice(seq(5.5 / 6, 1.2 / 50, 7.5 / 10));
    expect(r.d6).toBe(6); expect(getBook(r.bookId).title).toBe('The Piazza Tales');
    expect(r.raw).toBe(17);
  });
  it('reads the first sentence and can read on to the next', () => {
    const s = applyRoll(emptyAmnesiac(), rollDice(seq(0, 0.1, 0.1)));
    const next = readOn(s);
    expect(s.current?.index).toBe(0); expect(next.current?.text).not.toBe(s.current?.text);
  });
  it('every interpretation is cited in the journal', () => {
    let s = applyRoll(emptyAmnesiac(), rollDice(seq(0.3, 0.5, 0.5)));
    s = chartPlace(s, 'Surturbrand', 'region', 'A coal-black coast.');
    expect(s.places[0]?.citation.cite).toContain('folio'); expect(s.journal[0]?.citation?.cite).toBe(s.places[0]?.citation.cite);
    s = addCharacter(applyRoll(s, rollDice(seq(0.6, 0.2, 0.2))));
    s = inscribe(s, 'c1', 'Skills', 'Leadership', '', 5, 'He commands the drowned.');
    expect(s.characters[0]?.entries[0]?.points).toBe(5);
  });
  it('cannot interpret without a passage', () => {
    const s = emptyAmnesiac();
    expect(drawCard(s, 'quest', 'Find the father', 'x')).toBe(s);
    expect(writeJournal(s, 'a', 'b').journal[0]?.citation).toBeNull();
  });
  it('chapters cycle development → exploration → resolution → next chapter', () => {
    const s = advancePhase(advancePhase(advancePhase(emptyAmnesiac())));
    expect(s.chapter).toBe(2); expect(s.phase).toBe('development');
  });
});

import { characterStats, FIELDS, suggestEntry, suggestPoints } from '@/lib/amnesiac';
describe('default suggestions', () => {
  const t = 'The sea rose black beneath the dead king and his ashes.';
  it('fills every entry type with a title and interpretation', () => {
    for (const k of ['journal', 'place', 'character', 'quest', 'revelation', 'action'] as const) expect(suggestEntry(t, k).note.length).toBeGreaterThan(40);
  });
  it('is reproducible and offers alternative readings', () => {
    expect(suggestEntry(t, 'place')).toEqual(suggestEntry(t, 'place'));
    expect(suggestEntry(t, 'place', {}, 1).note).not.toBe(suggestEntry(t, 'place', {}, 0).note);
  });
});

describe('minimal balanced character cards', () => {
  it('starts with modest combat baselines and neutral skills without fabricated citations', () => {
    const c = addCharacter(emptyAmnesiac()).characters[0];
    if (!c) throw new Error('Missing new character');
    expect(characterStats(c, 'Combat').map(r => [r.field, r.value])).toEqual([
      ['Armor Class', '10'], ['Attack Bonus', '0'], ['Damage', '1d4'], ['Hit Points', '10'], ['Initiative', '0'],
    ]);
    expect(FIELDS.Skills).toEqual([]);
    expect(characterStats(c, 'Skills')).toEqual([]);
    expect(c.entries).toEqual([]);
  });
  it('uses the latest edited skill points and preserves the rolled citation after save restoration', () => {
    let s = addCharacter(applyRoll(emptyAmnesiac(), rollDice(seq(0.3, 0.5, 0.5))));
    const cite = s.current?.cite;
    s = inscribe(s, 'c1', 'Skills', 'Leadership', '', 1, 'A narrow confidence.');
    s = applyRoll(s, rollDice(seq(0.2, 0.4, 0.6)));
    s = inscribe(s, 'c1', 'Skills', 'Leadership', '', 2, 'An edited interpretation.');
    const restored = JSON.parse(JSON.stringify(s));
    const row = characterStats(restored.characters[0], 'Skills').find(r => r.field === 'Leadership');
    expect(row?.value).toBe('+2');
    expect(row?.entry?.citation.note).toBe('An edited interpretation.');
    expect(s.characters[0]?.entries[0]?.citation.cite).toBe(cite);
  });
  it('overrides combat baselines with the players inscribed values', () => {
    const s = inscribe(addCharacter(applyRoll(emptyAmnesiac(), rollDice(seq(0.3, 0.5, 0.5)))), 'c1', 'Combat', 'Hit Points', '12', null, 'Survived a difficult journey.');
    const c = s.characters[0];
    if (!c) throw new Error('Missing character');
    expect(characterStats(c, 'Combat').find(r => r.field === 'Hit Points')?.value).toBe('12');
  });
  it('keeps suggested starting skill and combat values modest', () => {
    for (let i = 0; i < 100; i++) {
      const text = `The traveller crossed the water near the gate ${i}.`;
      expect(suggestPoints(text)).toBeGreaterThanOrEqual(-1);
      expect(suggestPoints(text)).toBeLessThanOrEqual(2);
      const hp = suggestEntry(text, 'character', { section: 'Combat', field: 'Hit Points' });
      expect(Number(hp.title)).toBeGreaterThanOrEqual(10);
      expect(Number(hp.title)).toBeLessThanOrEqual(12);
    }
  });
  it('offers distinct reproducible interpretive lenses for one passage', () => {
    const text = 'The traveller carried a silver lantern through the water.';
    const drafts = Array.from({ length: 12 }, (_, i) => suggestEntry(text, 'journal', {}, i));
    expect(new Set(drafts.map(d => d.note)).size).toBe(12);
    expect(drafts[5]).toEqual(suggestEntry(text, 'journal', {}, 5));
  });
});

import { descriptor } from '@/lib/amnesiac';
import { FIGURE_OPTIONS, FIGURE_SLOTS, figureFor } from '@/lib/portrait';
describe('descriptors and portraits', () => {
  it('picks the descriptive role phrase, not the first noun', () => {
    expect(descriptor('The singular alternations of courtesy and ill-breeding in the Spanish captain were unaccountable.', 'character')).toBe('The Spanish Captain');
  });
  it('picks a place phrase for places', () => {
    expect(descriptor('As he neared the blackened coal coastline the wind rose.', 'place')).toMatch(/Coastline|Coal/);
  });
  it('offers at least 50 options for every figure feature', () => {
    for (const k of FIGURE_SLOTS) expect(FIGURE_OPTIONS[k].length).toBeGreaterThanOrEqual(50);
  });
  it('explains a "sink" nickname with a runny long nose, and the figure gets that nose', () => {
    const note = suggestEntry('The constitution of the man was such that the composition failed.', 'character', { field: 'Name', section: 'Basics' }).note;
    const sketch = suggestEntry('x', 'character', { field: 'Name', section: 'Basics' }).note;
    expect(sketch).not.toMatch(/nickname/);
    const c = { id: 'c1', entries: [{ section: 'Basics' as const, field: 'Name', value: 'The Man Sink', points: null, chapter: 1, citation: { text: '', cite: '', note: 'The man had a long nose that always ran, and his colleagues invented the nickname "Man Sink".' } }] };
    const nose = FIGURE_OPTIONS.nose[figureFor(c).nose];
    expect(nose?.name.startsWith('Long')).toBe(true);
    expect(note).toMatch(/^The man had /);
  });
  it('saved player choices override the automatic figure', () => {
    const c = { id: 'c1', entries: [], figure: { hair: 7 } };
    expect(figureFor(c).hair).toBe(7);
  });
});

import { personName, placeName, wager, anglicize } from '@/lib/naming';
describe('exegetic naming, earned skills and gambles', () => {
  const t = 'The singular alternations of courtesy and ill-breeding in the Spanish captain were unaccountable, except in innocent lunacy or wicked imposture.';
  it('builds a reproducible two-part name from a translated keyword, plus a nickname for a rich passage', () => {
    const n = personName(t);
    expect(n).toEqual(personName(t));
    expect(n.name.split(' ')).toHaveLength(2);
    expect(n.nickname).toBe('The Singular Captain');
    expect(n.origin).toMatch(/Gaelic|Japanese|Hindi|Spanish/);
  });
  it('gives no nickname for a thin passage', () => { expect(personName('x').nickname).toBeNull(); });
  it('anglicizes foreign sounds', () => { expect(anglicize('kuro')).toBe('cor'); expect(anglicize('uisce')).toBe('wisk'); });
  it('names a coastline with a coastal ending and terrain', () => {
    const p = placeName('The fir and pine were mineralized by the sea along the coal shore of Iceland.');
    expect(p.terrain).toBe('coast');
    expect(p.name).toMatch(/(ness|haven|strand|mouth)$/);
  });
  it('heads makes the stake positive, tails negative, clamped to 1–5', () => {
    expect(wager(3, 'Heads')).toBe(3); expect(wager(3, 'Tails')).toBe(-3); expect(wager(9, 'Heads')).toBe(5); expect(wager(0, 'Tails')).toBe(-1);
  });
  it('a gamble adds an earned skill with the same citation, and only earned skills are listed', () => {
    let s = addCharacter(applyRoll(emptyAmnesiac(), rollDice(seq(0.3, 0.5, 0.5))));
    s = inscribe(s, 'c1', 'Basics', 'Name', 'Corwin Crowley', null, 'A name.', { name: 'Tide-Reading', stake: 4, face: 'Tails' });
    const c = s.characters[0]!;
    expect(characterStats(c, 'Skills').map(r => [r.field, r.value])).toEqual([['Tide-Reading', '-4']]);
    expect(c.entries[1]?.citation.cite).toBe(c.entries[0]?.citation.cite);
  });
  it('a place gamble is stored as an attribute', () => {
    const s = chartPlace(applyRoll(emptyAmnesiac(), rollDice(seq(0.3, 0.5, 0.5))), 'Gwalness', 'region', 'Coal shore.', { name: 'Danger', stake: 2, face: 'Heads' });
    expect(s.places[0]?.attributes?.[0]?.value).toBe(2);
  });
});
