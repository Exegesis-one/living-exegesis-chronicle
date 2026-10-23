import { describe, expect, it } from 'vitest';
import { atlasConnections, landscapeFeatures, nearbyPosition, terrainBridge } from '../lib/atlas';
import { applyRoll, chartPlace, emptyAmnesiac, rollDice } from '../lib/amnesiac';

describe('offline survey atlas', () => {
  it('combines Suenfield hillside terraces, foundations and tide rather than selecting only a wave', () => {
    expect(landscapeFeatures('Suenfield: a hillside of terraces and exposed foundations. A traveller notices tide before noticing the inhabitants.', 'coast')).toEqual(['hill', 'terraces', 'coast', 'ruins']);
  });
  it('does not turn the name etymology or unread source text into terrain', () => {
    expect(landscapeFeatures('An open plain.\n\nName: sea in Japanese is umi; mountain in Gaelic is sliabh.', 'plain')).toEqual([]);
    const s = applyRoll(emptyAmnesiac(), rollDice(() => 0));
    const result = chartPlace({ ...s, current: s.current ? { ...s.current, text: 'A sea beneath a mountain.' } : null }, 'Openfield', 'region', 'An open plain.');
    expect(result.places[0]?.terrain).toBe('plain');
  });
  it('opens with a broad triangle then puts discoveries 24–28 units apart, preserving old places', () => {
    let s = emptyAmnesiac();
    for (let i = 0; i < 40; i++) {
      const old = s.places;
      s = chartPlace(applyRoll(s, rollDice(() => 0)), `Place ${i}`, 'region', 'A terraced hillside.');
      expect(s.places.slice(0, -1)).toEqual(old);
      const latest = s.places.at(-1), prev = old.at(-1);
      if (latest && prev && i >= 3) {
        const distance = Math.hypot(latest.x-prev.x, latest.y-prev.y);
        expect(distance).toBeGreaterThanOrEqual(24 - 1e-8);
        expect(distance).toBeLessThanOrEqual(28 + 1e-8);
        expect(latest.adjoining).toBe(prev.id);
      }
    }
    expect(JSON.parse(JSON.stringify(s)).places).toEqual(s.places);
    expect(nearbyPosition(s.places, 'Next')).toEqual(nearbyPosition(s.places, 'Next'));
  });
  it('gives the first three atlas places a 60-unit equilateral survey, including buildings', () => {
    let s = emptyAmnesiac();
    for (let i=0;i<3;i++) s=chartPlace(applyRoll(s,rollDice(() => 0)),`Place ${i}`,i === 1 ? 'building' : 'region','A hillside.');
    const [a,b,c] = s.places;
    if (!a || !b || !c) throw new Error('Missing triangle');
    expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeCloseTo(60);
    expect(Math.hypot(a.x-c.x,a.y-c.y)).toBeCloseTo(60);
    expect(Math.hypot(b.x-c.x,b.y-c.y)).toBeCloseTo(60);
    expect(Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/2).toBeCloseTo(1558.8457,3);
  });
  it('bridges adjacent discoveries with minimal natural structures, including old saves', () => {
    const hill = { id: 'a', x: 50, y: 50, description: 'A terraced hillside.' };
    const shore = { id: 'b', x: 75, y: 50, description: 'A tidal shore.' };
    expect(terrainBridge(hill, shore)).toBe('shoreline');
    expect(terrainBridge(hill, { ...shore, description: 'A shallow lake.' })).toBe('stream');
    expect(terrainBridge(hill, hill)).toBe('ridge');
    expect(terrainBridge({ ...hill, description: 'A forest.' }, { ...shore, description: 'Open grass.' })).toBe('tree-line');
    expect(atlasConnections([hill, shore])).toEqual([{ from: hill, to: shore, terrain: 'shoreline' }]);
  });
});