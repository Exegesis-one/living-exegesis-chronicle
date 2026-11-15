import { describe, it, expect } from 'vitest';
import { familiesOf } from '@/lib/native-families';
const w = { people: [{ id: 'a' }, { id: 'b' }, { id: 'c', parentIds: ['a', 'b'], bornAt: 5 }, { id: 'd', parentIds: ['c'], bornAt: 9 }] } as never;
describe('families', () => {
  it('a grandchild is grouped under the founder of its first parent line', () => {
    const f = familiesOf(w); expect(f.find(x => x.rootId === 'a')?.members.map(p => p.id)).toEqual(['a', 'c', 'd']); expect(f.find(x => x.rootId === 'b')?.members.length).toBe(1);
  });
});
