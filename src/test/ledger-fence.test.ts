import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac, type AmnesiacState } from '../lib/amnesiac';
import { ledgerOf, recordWorldEvent, type WorldEvent } from '../lib/events';
import { recordVisitInteraction } from '../lib/text-interactions';
import { cluesFor } from '../lib/clues';
import { explainEvent } from '../lib/world-facts';
import { decodeBook, encodeBook } from '../lib/book-save';

const base = awaken(beginAmnesiac(() => 0.3, 60), 'Visitor', 'n', 'm');
const resident = base.characters.find(c => c.communityId && c.communityId !== base.playerCommunityId);
if (!resident?.communityId || !base.world) throw new Error('Need a cross-community resident');
const citation = resident.entries[0]?.citation;
if (!citation) throw new Error('Need a citation');
const speech = 'The stranger and Galecasten Fwilcroft spoke: "Watching you at work is dumb"';
const legacy: WorldEvent = { id: `text-visit-${resident.id}-1419`, kind: 'trade', year: 6, tick: 60, text: speech, citation, motifs: ['memory'], settlementId: resident.communityId, witnesses: [resident.id] };
const contaminated: AmnesiacState = { ...base, world: { ...base.world, events: [...ledgerOf(base), legacy] } };

describe('Phase 1 ledger fence', () => {
  it('recording a spoken visit does not add a historical event', () => {
    const next = recordVisitInteraction(base, resident.communityId ?? '', speech, citation, resident.id);
    expect(ledgerOf(next)).toEqual(ledgerOf(base));
  });
  it('legacy dialogue cannot become a conversational event clue', () => {
    expect(cluesFor(contaminated, resident).some(c => c.id === `event:${legacy.id}`)).toBe(false);
  });
  it('a resident cannot witness a dialogue transcript as historical evidence', () => {
    expect(explainEvent(contaminated, resident, `Why did ${speech}?`)).toBeUndefined();
  });
  it('loading an old book removes speech from historical storage', () => {
    const loaded = decodeBook(encodeBook(contaminated));
    expect(loaded.world?.events?.some(e => e.id === legacy.id)).toBe(false);
  });
  it('real cross-community rulings and transactions remain historical', () => {
    const ruling: WorldEvent = { ...legacy, id: 'text-resolution-case', kind: 'ruling', text: 'The council upheld the common boundary.' };
    const trade: WorldEvent = { ...legacy, id: 'barter-accepted', text: 'The fisher exchanged a net for bread.' };
    const next = recordWorldEvent(recordWorldEvent(base, ruling), trade);
    expect(ledgerOf(next).filter(e => [ruling.id, trade.id].includes(e.id))).toHaveLength(2);
  });
});