import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { ensureKnowledge, type LexiconReplicator } from '../lib/replicators';
import { mutateReplicator } from '../lib/transmission';
import { MANNER_STEMS } from './manner-stems';

describe('coined lexicon in a real book', () => {
  const s = ensureKnowledge(beginAmnesiac(rng(11)));
  const words = (s.world?.knowledge?.nodes ?? []).filter((n): n is LexiconReplicator => n.domain === 'lexicon' && n.id.startsWith('rep-word-'));
  it('words are coined (channel and parent recorded), not drawn from the corpus', () => {
    expect(words.length).toBeGreaterThan(0);
    for (const w of words) { expect(w.payload.channel).toBeDefined(); expect(w.payload.parent).toBeDefined(); expect(MANNER_STEMS.has(w.payload.phonemes.join(''))).toBe(false); }
  });
  it('no two words of a community share a form in a channel', () => {
    const seen = new Set<string>();
    for (const w of words) { const k = `${w.communityId}|${w.payload.channel}|${w.payload.phonemes.join('|')}`; expect(seen.has(k)).toBe(false); seen.add(k); }
  });
  it('drift changes exactly one unit to a unit the body can make', () => {
    const w = words[0]!, c = s.characters.find(x => x.communityId === w.communityId)!;
    const m = mutateReplicator(w, c, 9, s);
    if (m.domain !== 'lexicon') throw new Error('domain');
    expect(m.payload.phonemes.length).toBe(w.payload.phonemes.length);
    expect(m.payload.phonemes.filter((u, i) => u !== w.payload.phonemes[i]).length).toBe(1);
    expect(m.payload.drift).toBe(1);
  });
});
