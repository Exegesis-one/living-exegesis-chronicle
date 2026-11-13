import { describe, expect, it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growUntilReady, nativeAccount } from '@/lib/native-civilization';

describe('embodied native testimony', () => {
  it('never says "used X for X", drops lab jargon, and keeps clickable links', () => {
    const w = growUntilReady(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 777 }, true)), 24000);
    for (const p of w.people) for (const s of p.stories.slice(0, 20)) {
      const a = nativeAccount(w, p, s); if (!a) continue;
      expect(a.text).not.toMatch(/We used (\S+) for \1/);
      expect(a.text).not.toMatch(/Our forms matched|took less effort after earlier attempts|I took it that/);
      if (s.kind === 'received') expect(a.text).not.toMatch(/Watching closely/);
      expect(a.segments.some(x => x.target === a.episode.id)).toBe(true);
    }
  }, 120000);
});
