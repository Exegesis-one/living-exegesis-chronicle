import { describe, expect, it } from 'vitest';
import { beginAmnesiac, growLivingAtlas, type AmnesiacState } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { gatherFor, lifeOf, moodOf, retellTale } from '@/lib/livelihood';

const grown = (n: number) => { let s: AmnesiacState = beginAmnesiac(rng(7)); for (let i = 0; i < n; i++) s = growLivingAtlas(s); return s; };

describe('livelihoods', () => {
  it('fishers gather fish and herders fleece', () => {
    expect(gatherFor('Net mender', 'open')).toContain('fish');
    expect(gatherFor('Herdsman', 'open')).toContain('fleece');
  });
  it('a resident with no food is famished and desperate', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    const hungry = { ...c, life: { ...lifeOf(c), food: 0, stores: {} } };
    expect(moodOf(hungry).sustenance).toBe('famished');
    expect(moodOf(hungry).temper).toBe('desperate');
  });
  it('retelling bends a tale toward the teller trade without stacking', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    const once = retellTale('The winter the road was lost', c);
    expect(retellTale(once, c)).toBe(once);
  });
  it('background growth gives residents stores and a life log, deterministically', () => {
    const a = grown(120), b = grown(120);
    const lived = a.characters.filter(c => c.life?.log.length);
    expect(lived.length).toBeGreaterThan(0);
    expect(JSON.stringify(a.characters.map(c => c.life))).toBe(JSON.stringify(b.characters.map(c => c.life)));
    expect(lived.every(c => c.life!.log.length <= 8)).toBe(true);
  }, 60000);
});
