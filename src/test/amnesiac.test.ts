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

import { suggestEntry } from '@/lib/amnesiac';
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
