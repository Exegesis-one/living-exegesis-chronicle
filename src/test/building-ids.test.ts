import { describe, expect, it } from 'vitest';
import { uniqueId } from '../lib/library';

describe('uniqueId', () => {
  it('keeps the base id when nothing has taken it', () => {
    expect(uniqueId([], 'community-1-building-0')).toBe('community-1-building-0');
    expect(uniqueId(['community-1-building-1'], 'community-1-building-0')).toBe('community-1-building-0');
  });

  it('never reissues an id that a cleared building once held', () => {
    // A demolition frees the count slot; a rebuilt outbuilding must not reuse the id.
    const taken = ['community-26-building-0', 'community-26-building-6'];
    expect(uniqueId(taken, 'community-26-building-6')).toBe('community-26-building-6-2');
  });

  it('walks past several collisions', () => {
    const taken = ['b-1', 'b-1-2', 'b-1-3'];
    expect(uniqueId(taken, 'b-1')).toBe('b-1-4');
  });
});
