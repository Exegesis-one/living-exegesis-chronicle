import { describe, expect, it } from 'vitest';
import { buildingPlan } from '@/lib/isometric-architecture';
import type { Shelter } from '@/lib/native-shelter';

const shelter = (over: Partial<Shelter> = {}): Shelter => ({ id: 'house', kind: 'built', tx: 2, ty: 3, quality: .5, room: 4, opening: 1, features: [], materials: ['stone', 'thatch'], by: [], since: 20, ...over });

describe('recorded isometric architecture', () => {
  it('uses the shelter’s actual stone, timber and thatch rather than one stock house', () => {
    expect(buildingPlan(shelter(), ['wall', 'roof'])).toMatchObject({ masonry: true, timber: false, thatch: true, roof: true });
    expect(buildingPlan(shelter({ materials: ['wood'] }), ['wall', 'roof'])).toMatchObject({ masonry: false, timber: true, thatch: false });
  });
  it('does not draw an unrecorded roof, chimney or workshop awning', () => {
    expect(buildingPlan(shelter(), ['wall'])).toMatchObject({ roof: false, chimney: false, awning: false });
    expect(buildingPlan(shelter(), ['wall', 'roof', 'hearth']).chimney).toBe(true);
    expect(buildingPlan(shelter({ kind: 'workshop' }), ['wall']).awning).toBe(false);
    expect(buildingPlan(shelter({ kind: 'workshop' }), ['wall', 'roof']).awning).toBe(false);
    expect(buildingPlan(shelter({ kind: 'workshop', materials: ['wood', 'thatch'] }), ['wall', 'roof']).awning).toBe(true);
  });
  it('gives recorded halls and roomier houses a different elevation without mutating them', () => {
    const home = shelter(), before = JSON.stringify(home);
    expect(buildingPlan(shelter({ kind: 'hall' }), ['wall', 'roof']).width).toBeGreaterThan(buildingPlan(home, ['wall', 'roof']).width);
    expect(buildingPlan(shelter({ room: 8 }), ['wall', 'roof']).storeys).toBe(2);
    expect(JSON.stringify(home)).toBe(before);
  });
});
