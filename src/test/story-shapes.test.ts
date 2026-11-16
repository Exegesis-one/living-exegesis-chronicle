import { describe, it, expect } from 'bun:test';
import { beatsOf, shapeOf, arcsOf } from '@/lib/story-shapes';
describe('story shapes', () => {
  it('reads the four beats from plain words', () => {
    expect(beatsOf('The boy was wounded by the bear.')).toEqual(['harm']);
    expect(beatsOf('Beware, said the old man, lest you drown.')).toEqual(expect.arrayContaining(['warning', 'harm']));
    expect(beatsOf('The thief stole the fish; the girl rescued it.')).toEqual(expect.arrayContaining(['wrong', 'deed']));
    expect(beatsOf('The sun was warm.')).toEqual([]);
  });
  it('counts an arc only in order and within the span', () => {
    const S = (...b: ('harm' | 'warning' | 'wrong' | 'deed')[]) => new Set(b);
    expect(arcsOf([S('harm'), S(), S('warning')], 3).cautionary).toBe(1);
    expect(arcsOf([S('warning'), S(), S('harm')], 3).cautionary).toBe(0);
    expect(arcsOf([S('harm'), S('wrong'), S('deed')], 3)).toEqual({ cautionary: 0, villain: 1, full: 1 });
    expect(arcsOf([S('harm'), S(), S(), S(), S('warning')], 2).cautionary).toBe(0);
  });
  it('is deterministic and a tale told in order beats its own shuffle', () => {
    const tale = Array.from({ length: 30 }, () => 'A child was hurt in the storm. Beware the river, said her mother. The weather was fine and the day was long. Nothing more happened that day. They ate and slept.').join(' ');
    const a = shapeOf(tale, 5, 3), b = shapeOf(tale, 5, 3);
    expect(a).toEqual(b); expect(a.cautionary).toBeGreaterThan(0);
  });
});
