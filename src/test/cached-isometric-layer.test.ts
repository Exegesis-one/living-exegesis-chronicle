import { describe, expect, it } from 'vitest';
import { composeIsometricDepth } from '@/lib/cached-isometric-layer';
import { earthHumanToken } from '@/lib/earth-human-sprites';

describe('single-pass isometric composition', () => {
  it('draws overlapping scenery once, in front of the rear walker and behind the front walker', () => {
    const drawn: string[] = [];
    composeIsometricDepth([{ id: 'ground', depth: 0 }, { id: 'tree', depth: 2 }, { id: 'house', depth: 4 }],
      [{ id: 'rear', depth: 1 }, { id: 'front', depth: 3 }], s => drawn.push(s.id), w => drawn.push(w.id));
    expect(drawn).toEqual(['ground', 'rear', 'tree', 'front', 'house']);
    expect(drawn.filter(id => id === 'tree')).toHaveLength(1);
  });
  it('retains scenery with no walkers instead of needing overlap masks', () => {
    const drawn: number[] = [];
    composeIsometricDepth([{ depth: 0 }, { depth: 4 }], [], s => drawn.push(s.depth), () => drawn.push(-1));
    expect(drawn).toEqual([0, 4]);
  });
});

describe('Earth-human controlled walker', () => {
  it('has one head, two arms and two legs in every walking pose, independently of native anatomy', () => {
    for (let frame = 0; frame < 4; frame++) {
      const parts = earthHumanToken(frame);
      expect(parts.filter(p => p.kind === 'head')).toHaveLength(1);
      expect(parts.filter(p => p.kind === 'arm')).toHaveLength(2);
      expect(parts.filter(p => p.kind === 'foot')).toHaveLength(2);
      expect(parts.filter(p => p.kind === 'shadow')).toHaveLength(1);
      for (const q of parts) { expect(q.x - q.rx).toBeGreaterThanOrEqual(0); expect(q.y + q.ry).toBeLessThanOrEqual(100); }
    }
  });
});