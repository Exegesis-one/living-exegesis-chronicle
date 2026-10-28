import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac } from '@/lib/amnesiac';
import { answerDialogue } from '@/lib/dialogue';
import { satisfy, sceneOf } from '@/lib/scene-model';
import { FRAMES, frameCounts, framed } from '@/lib/sentence-frames';
import { weatherAt } from '@/lib/hydrology';

const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };
const s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7), 60), 'Crard', 'n', 'm');
const c = s.characters.find(x => x.communityId)!;

describe('scene questions are true or false in the world model', () => {
  it('answers rain by the actual sky', () => {
    const w = weatherAt(s.world?.ticks ?? 0, s.worldSeed ?? 0, 0.5);
    const r = satisfy(sceneOf(s, c), 'Is it raining?')!;
    expect(r.holds).toBe(w.sky === 'rain' || w.sky === 'drizzle');
    expect(r.polar).toBe(true);
  });
  it('denies owning what is not among their things', () => {
    const r = satisfy(sceneOf(s, c), 'do you have a zeppelin?')!;
    expect(r.holds).toBe(false);
  });
  it('a polar scene question gets a yes or no, never a word association', () => {
    const a = answerDialogue(s, c, 'Are you busy?', '');
    expect(a.body).toMatch(/\b(Yes|No)\b/);
    expect(a.body).not.toMatch(/puts me in mind|runs to/);
  });
  it('leaves non-scene sentences to other rules', () => {
    expect(satisfy(sceneOf(s, c), 'tell me a story')).toBeUndefined();
  });
});

describe('learned sentence frames', () => {
  it('counts frames from the bundled books', () => {
    const total = Object.values(frameCounts(0)).reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThan(2);
  });
  it('keeps both claim and ground in every frame', () => {
    for (const f of FRAMES) { const t = f.render('the vat is hot', 'the fire is high'); expect(t).toMatch(/vat is hot/); expect(t).toMatch(/fire is high/); }
  });
  it('is deterministic for the same seed', () => {
    expect(framed(s, c, 'a', 'b', 'x').text).toBe(framed(s, c, 'a', 'b', 'x').text);
  });
});
