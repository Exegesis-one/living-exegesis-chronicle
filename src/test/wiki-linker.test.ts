import { describe, it, expect } from 'vitest';
import { tokenize } from '@/lib/wiki-linker';
describe('wiki linker', () => {
  it('links the longest known name and citations', () => {
    const reg = [{ id: 'b', kind: 'building' as const, label: 'Anothwood Mill' }, { id: 'p', kind: 'person' as const, label: 'Anothwood' }];
    const t = tokenize('Anothwood shaved weights at Anothwood Mill [3.1]', reg);
    expect(t.filter(x => typeof x !== 'string').map(x => 'cite' in x ? x.cite : x.id)).toEqual(['p', 'b', '[3.1]']);
  });
});
