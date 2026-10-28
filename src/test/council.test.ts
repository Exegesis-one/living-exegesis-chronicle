import { describe, expect, it } from 'vitest';
import { advanceLivingAtlas, beginAmnesiac, type AmnesiacState } from '../lib/amnesiac';
import { openDispute } from '../lib/dispute';
import { adjournCouncil, councilRound, openCouncil, speakersOf } from '../lib/council';
import { lendAHand } from '../lib/encounter';

function withQuestion(): { s: AmnesiacState; askerId: string; qid: string } {
  let s = beginAmnesiac();
  s = { ...s, awakening: false };
  for (let i = 0; i < 400; i++) {
    s = advanceLivingAtlas(s, 5_000);
    const c = s.characters.find(x => x.questions?.length && x.communityId);
    if (c) return { s, askerId: c.id, qid: c.questions![0]!.id };
  }
  throw new Error('no question formed');
}

describe('dispute council', () => {
  it('keeps going round after round and every participant speaks each round', () => {
    const { s, askerId, qid } = withQuestion();
    const d = openDispute(s, askerId, qid)!;
    let c = openCouncil(d);
    for (let r = 1; r <= 5; r++) {
      c = councilRound(s, d, c, r % 2 ? 'ask' : 'inspect', 'Why?');
      expect(c.round).toBe(r);
      const lines = c.log.filter(l => l.round === r);
      expect(lines.length).toBe(1 + speakersOf(d).length);
    }
  });
  it('does not repeat the same reasoning ground in consecutive rounds', () => {
    const { s, askerId, qid } = withQuestion();
    const d = openDispute(s, askerId, qid)!;
    const c = councilRound(s, d, councilRound(s, d, openCouncil(d), 'ask', 'Why?'), 'ask', 'Why?');
    const g = c.log.filter(l => l.speakerId === askerId && l.round > 0).map(l => l.grounds);
    expect(g[0]).not.toBe(g[1]);
  });
  it('adjourning keeps the question open', () => {
    const { s, askerId, qid } = withQuestion();
    const d = openDispute(s, askerId, qid)!;
    const after = adjournCouncil(s, d, councilRound(s, d, openCouncil(d), 'press'));
    expect(after.characters.find(c => c.id === askerId)!.questions!.some(q => q.id === qid)).toBe(true);
  });
  it('lending a hand raises trust with the player by one', () => {
    const { s, askerId } = withQuestion();
    const r = lendAHand(s, askerId);
    expect((r.state.characters.find(c => c.id === askerId)!.bonds!['player'] ?? 0) - (s.characters.find(c => c.id === askerId)!.bonds?.['player'] ?? 0)).toBe(1);
  });
});

describe('council inner life', () => {
  it('answers a direct question with something other than the opening question', () => {
    const { s, askerId, qid } = withQuestion();
    const d = openDispute(s, askerId, qid)!;
    const c = councilRound(s, d, openCouncil(d), 'ask', 'how old are you?', askerId);
    const line = c.log.find(l => l.round === 1 && l.speakerId === askerId)!;
    expect(line.text).toMatch(/\d+, by my reckoning/);
  });
  it('repeated presses terminate at a stable evidence boundary', () => {
    const { s, askerId, qid } = withQuestion();
    const d = openDispute(s, askerId, qid)!;
    let c = openCouncil(d);
    for (let r = 0; r < 6; r++) c = councilRound(s, d, c, 'ask', 'Why?');
    const texts = c.log.filter(l => l.speakerId === askerId && l.round > 0).map(l => l.text);
    expect(c.conversations?.[askerId]?.attention?.exhausted).toBe(true);
    expect(c.conversations?.[askerId]?.attention?.depth).toBeLessThan(3);
    expect(texts.at(-1)).toBe(texts.at(-2));
  });
});
