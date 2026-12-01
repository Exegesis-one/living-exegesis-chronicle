import { describe, expect, it } from 'vitest';
import { practiceLines } from '@/lib/practice-lineage';
import type { NativeCivilization } from '@/lib/native-civilization';

const t = (o: Record<string, unknown>) => ({ domain: 'craft', material: 'stone', method: 'm', form: {}, fit: .5, gen: 1, tick: 10, ...o });
const world = (people: unknown[]) => ({ ticks: 100, sites: [{ id: 's2', name: 'Far Hollow' }], people } as unknown as NativeCivilization);

describe('recorded practice lineage', () => {
  const teacher = { id: 'b', name: 'Bera', siteId: 's2', tech: [t({ id: 'tb', name: 'banked fire', by: 'b', domain: 'hearth' })] };
  const me = { id: 'a', name: 'Ama', siteId: 's1', tech: [
    t({ id: 'ta', name: 'ringed hearth', by: 'a', domain: 'hearth', from: 'tb', tick: 50 }),
    t({ id: 'tm', name: 'joined hook', by: 'a', mix: 'tb', tick: 60 }),
    t({ id: 'tf', name: 'paved road', by: 'a', far: 'b', tick: 70 }),
    t({ id: 'tx', name: 'plain basket', by: 'a', tick: 80 }),
    t({ id: 'later', name: 'future hearth', by: 'a', domain: 'hearth', tick: 200 }),
  ] };
  const lines = practiceLines(world([teacher, me]), me as never);
  it('lists hearth, hybrid and far-learned practices only, newest first, nothing after now', () => {
    expect(lines.map(l => l.id)).toEqual(['tf', 'tm', 'ta']);
  });
  it('uses only recorded names and holders', () => {
    expect(lines.find(l => l.id === 'ta')?.from).toEqual({ name: 'banked fire', holder: 'Bera' });
    expect(lines.find(l => l.id === 'tm')?.mix).toEqual({ name: 'banked fire', holder: 'Bera' });
    expect(lines.find(l => l.id === 'tf')?.far).toEqual({ person: 'Bera', place: 'Far Hollow' });
  });
  it('leaves a link out when the record does not hold it', () => {
    const lone = { id: 'c', name: 'Cal', siteId: 's1', tech: [t({ id: 'tc', name: 'odd road', by: 'c', far: 'ghost', mix: 'missing' })] };
    const [line] = practiceLines(world([lone]), lone as never);
    expect(line).toEqual({ id: 'tc', name: 'odd road', domain: 'craft', tick: 10 });
  });
});
