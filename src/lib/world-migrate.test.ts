import { describe, expect, it } from 'vitest';
import { FORMAT, migrateWorld, stamp } from './world-migrate';
import { packWorld } from './world-pack';
const base = { descent: {}, people: [], sites: [], records: [], ticks: 3 };
describe('world migration', () => {
  it('refuses what is not a world', () => { expect(migrateWorld(null)).toBeNull(); expect(migrateWorld({ people: [] })).toBeNull(); expect(migrateWorld('x')).toBeNull(); });
  it('brings a format-1 world forward and unpacks sparse flora', () => {
    const dense: Record<string, number> = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [String(i), i === 5 ? 2 : 0]));
    const packed = packWorld({ ...base, flora: { litter: dense, ab: {}, fruit: {}, seed: {} } });
    const out = migrateWorld<typeof base & { format: number; flora: { litter: Record<string, number> } }>(packed)!;
    expect(out.format).toBe(FORMAT); expect(Object.keys(out.flora.litter).length).toBe(100); expect(out.flora.litter['5']).toBe(2);
  });
  it('leaves a current world alone and keeps a newer one as it is', () => { const w = stamp(base); expect(migrateWorld<typeof w>(w)).toEqual(w); expect(migrateWorld<{ format: number }>({ ...base, format: FORMAT + 3 })?.format).toBe(FORMAT + 3); });
});
