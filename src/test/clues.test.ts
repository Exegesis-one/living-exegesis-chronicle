import { describe, it, expect } from 'vitest';
import { cluesNow } from '@/lib/clues';
import { parley } from '@/lib/parley';
import { beginAmnesiac } from '@/lib/amnesiac';

describe('conversational clues', () => {
  const s0 = beginAmnesiac(7) as any;
  const c = s0.characters.find((x: any) => !x.protagonist) ?? s0.characters[0];
  it('offers at most four distinct clues and drops spent ones', () => {
    const a = cluesNow(s0, c, 0);
    expect(a.length).toBeGreaterThan(0); expect(a.length).toBeLessThanOrEqual(4);
    expect(new Set(a.map(x => x.id)).size).toBe(a.length);
    expect(cluesNow(s0, c, 0, [a[0]!.id]).some(x => x.id === a[0]!.id)).toBe(false);
  });
  it('a companion is never re-recruited or refused', () => {
    const s = { ...s0, characters: s0.characters.map((x: any) => x.id === c.id ? { ...x, companion: true } : x) };
    const r = parley(s, c.id, 'Will you come with me?');
    expect(r.reply).not.toMatch(/won't tend themselves|Asking again/);
    expect(r.state.characters.find((x: any) => x.id === c.id).companion).toBe(true);
  });
});
