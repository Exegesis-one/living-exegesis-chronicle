import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac } from '@/lib/amnesiac';
import { askOwnQuestion } from '@/lib/dispute';
import { gamesOf, concernsOf, pastimeReply, GAMES } from '@/lib/pastime';

const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };
const s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7), 60), 'Crard', 'n', 'm');
const r = s.characters.find(c => c.communityId)!;

describe('leisure and non-work life', () => {
  it('every resident knows 3 to 4 games with a played record', () => {
    const g = gamesOf(s, r);
    expect(g.length).toBeGreaterThanOrEqual(3);
    expect(g.length).toBeLessThanOrEqual(4);
    expect(g.every(x => x.played > 0 && x.won <= x.played)).toBe(true);
  });
  it('explains a game they know and refuses one they never learned', () => {
    const known = gamesOf(s, r)[0]!.game, unknown = GAMES.find(g => !gamesOf(s, r).some(x => x.game.id === g.id))!;
    expect(pastimeReply(s, r, `do you know ${known.name}?`)).toMatch(/rounds/);
    expect(pastimeReply(s, r, `do you know ${unknown.name}?`)).toMatch(/never learned/);
  });
  it('talks about problems beyond work', () => {
    expect(concernsOf(s, r).length).toBeGreaterThan(0);
    expect(askOwnQuestion(s, r.id, 'what problems worry you?').reply).toMatch(/notion/);
  });
  it('greetings never say they are stuck in the middle of work', () => {
    expect(askOwnQuestion(s, r.id, 'hello').reply).not.toMatch(/middle of my/);
  });
});

describe('residents recruit the player', () => {
  it('asked how to help, a resident names a task tied to their concern and a reward', () => {
    const reply = pastimeReply(s, r, 'How can I help you?')!;
    expect(reply).toContain(concernsOf(s, r)[0]!.text);
    expect(reply).toMatch(/I need someone to/);
  });
});
