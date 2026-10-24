import { describe, expect, it } from 'vitest';
import { beginAmnesiac, growLivingAtlas, type AmnesiacState } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { askOwnQuestion } from '@/lib/dispute';
import { intentOf, rubricReply } from '@/lib/rubric';
import { judgeTale, lifeOf, tenetOf } from '@/lib/livelihood';

const grown = (n: number) => { let s: AmnesiacState = beginAmnesiac(rng(7)); for (let i = 0; i < n; i++) s = growLivingAtlas(s); return s; };

describe('encounter rubric', () => {
  it('classifies intents and continues the last topic on a bare follow-up', () => {
    expect(intentOf('Do you need anything?')).toBe('need');
    expect(intentOf('what has it taught?')).toBe('lore');
    expect(intentOf('and then?', 'story')).toBe('story');
  });
  it('a famished resident asks for food when asked what they need', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    const hungry = { ...c, life: { ...lifeOf(c), food: 0, stores: {} } };
    expect(rubricReply(s, hungry, 'Do you need anything?').reply).toMatch(/Food/);
  });
  it('never echoes the player’s previous question back', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    const a = askOwnQuestion(s, c.id, 'Do you need anything?');
    const b = askOwnQuestion(a.state, c.id, 'what has it taught?');
    expect(b.reply).not.toMatch(/stranger asked/i);
    expect(b.reply).not.toMatch(/can only tell you/);
  });
  it('the part of a tale someone believes depends on how they hold it', () => {
    const tale = 'The reeve walked into the sea — as the fisher tells it, and some swear it will come again';
    expect(tenetOf(tale, 'in part')).toBe('The reeve walked into the sea');
    expect(tenetOf(tale, 'believes')).toContain('some swear');
  });
  it('a listener who distrusts the teller doubts the tale', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    expect(judgeTale('A plain story', { ...c, bonds: { t: -3 } }, 't')).toBe('doubts');
  });
});

describe('regional myth and input reflection', () => {
  it('the opening triangle yields a master myth naming its own places', async () => {
    const { regionMyth } = await import('@/lib/mythos');
    const s = grown(0); const m = regionMyth(s)!;
    expect(s.places.slice(0, 3).some(p => m.telling.includes(p.name))).toBe(true);
  });
  it('reads typos as a hostile social move', async () => {
    const { reflect } = await import('@/lib/mythos');
    expect(reflect('ur customs r outdated').tone).toBe('hostile');
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    expect(rubricReply(s, c, 'your customs are outdated').memory.social?.attitude).toBe('resentment');
  });
  it('distinguishes an insult from a reasoned challenge to custom', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    const a = rubricReply(s, c, 'tis dumb', 'origin'), b = rubricReply(s, c, 'I think your myth is wrong', 'origin');
    expect(a.memory.social?.attitude).toBe('resentment');
    expect(b.memory.social?.move).toMatchObject({ act: 'challenge', status: 'contested', awaiting: 'reason' });
  });
});

describe('biography and settled opening land', () => {
  it('a new book opens already populated, protagonist first', async () => {
    const { beginAmnesiac: begin } = await import('@/lib/amnesiac');
    const s = begin(rng(3));
    expect(s.characters.filter(c => c.communityId).length).toBeGreaterThan(10);
    expect(s.characters[0]!.communityId).toBeUndefined();
  });
  it('residents answer the four anchor questions from their own life', async () => {
    const { biographyOf } = await import('@/lib/biography');
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    const b = biographyOf(s, c);
    expect(b.age).toBeGreaterThanOrEqual(16);
    expect(rubricReply(s, c, 'what would convince you otherwise?').reply).toContain('change my mind');
    expect(rubricReply(s, c, 'how old are you').reply).toContain(String(b.age));
  });
});
