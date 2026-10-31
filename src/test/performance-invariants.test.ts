import { describe, expect, it } from 'vitest';
import { cite, getBook, getParagraph, motifs, passageForMotif, rng, TOTAL_BOOKS, type Motif, type Passage } from '../lib/library';
import { emptyAmnesiac } from '../lib/amnesiac';
import { ledgerOf, type WorldEvent } from '../lib/events';

describe('performance invariants', () => {
  it('cached motif selections retain the original corpus order and exact source coordinates', () => {
    const pools = new Map<Motif, Passage[]>();
    for (let id = 0; id < TOTAL_BOOKS; id++) {
      const book = getBook(id);
      for (let page = 1; page <= book.pages; page++) for (let paragraph = 1; paragraph <= 4; paragraph++) {
        getParagraph(book, page, paragraph).forEach((text, i) => {
          const base = { book, page, paragraph, sentence: i + 1 };
          for (const motif of motifs(text)) {
            const pool = pools.get(motif) ?? []; pool.push({ ...base, text, cite: cite(base) }); pools.set(motif, pool);
          }
        });
      }
    }
    for (const [motif, pool] of pools) for (const seed of [0, 123, 4294967295]) {
      expect(passageForMotif(motif, seed)).toEqual(pool[Math.floor(rng(seed)() * pool.length)]);
    }
  });
  it('cached ledger fences exclude appended speech and retain appended real deeds', () => {
    const event: WorldEvent = { id: 'deed', year: 2, kind: 'trade', text: 'A real trade', motifs: [], citation: { text: '', cite: '', note: '' } };
    const s = { ...emptyAmnesiac(), world: { ticks: 24, infill: [], communities: [], events: [event] } };
    expect(ledgerOf(s)).toBe(s.world.events);
    const next = { ...s, world: { ...s.world, events: [...s.world.events, { ...event, id: 'visit-talk' }, { ...event, id: 'later-deed' }] } };
    expect(ledgerOf(next).map(e => e.id)).toEqual(['deed', 'later-deed']);
    expect(ledgerOf(next)).toBe(ledgerOf(next));
  });
});