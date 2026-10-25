import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac } from '@/lib/amnesiac';
import { askOwnQuestion } from '@/lib/dispute';
import { colloquyOf, ERA_TICKS } from '@/lib/colloquy';
import { parseSpeech } from '@/lib/speech';
import { readSentence } from '@/lib/open-sentence';

const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };
const s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7), 60), 'Crard', 'n', 'm');
const g = s.world!.communities.find(x => x.residents.length > 2)!;

describe('open sentences', () => {
  it('hears a vulgar greeting as an insult, not a hello', () => {
    expect(parseSpeech('hi bitch').act).toBe('insult');
  });
  it('reads invitations and trade commands', () => {
    expect(readSentence('want to go swimming?', 'herder').frame).toBe('invitation');
    expect(readSentence('herd me', 'herder').frame).toBe('trade-command');
  });
  it('never parrots an earlier line as the topic', () => {
    const r = s.characters.find(c => c.communityId)!;
    let st = s; const replies: string[] = [];
    for (const q of ['hi bitch', 'herd me', 'you have any cats?', 'want to go swimming?']) { const x = askOwnQuestion(st, r.id, q); st = x.state; replies.push(x.reply); }
    for (const reply of replies) expect(reply).not.toMatch(/I follow you as far as/);
    expect(replies[3]).toMatch(/swim/i);
  });
});

describe('resident conversations', () => {
  it('runs real multi-turn exchanges deterministically', () => {
    const a = colloquyOf(s, g.id)!, b = colloquyOf(JSON.parse(JSON.stringify(s)), g.id)!;
    expect(a.exchanges.length).toBeGreaterThan(0);
    expect(a.exchanges[0]!.lines.length).toBeGreaterThanOrEqual(2);
    expect(b.masterId).toBe(a.masterId);
  });
  it('rewards success by aptitude: a gifted winner gains more than a plain one per turn', () => {
    const col = colloquyOf(s, g.id)!;
    for (const x of col.exchanges.filter(e => e.success)) {
      const t = col.talkers[x.speakerId]!;
      const turns = x.lines.length / 2;
      expect(x.reward).toBeCloseTo(turns * (1 + t.adept * 1.5));
    }
    for (const x of col.exchanges.filter(e => !e.success)) expect(x.reward).toBe(-1);
  });
  it('keeps evolving as active time passes', () => {
    const later = { ...s, world: { ...s.world!, ticks: s.world!.ticks + ERA_TICKS } };
    expect(colloquyOf(later, g.id)!.era).toBe(colloquyOf(s, g.id)!.era + 1);
  });
});
