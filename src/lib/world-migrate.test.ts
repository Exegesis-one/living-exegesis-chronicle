import { describe, expect, it } from 'vitest';
import { FORMAT, PACKED, migrateWorld, stamp, stampPacked } from './world-migrate';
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
  it('moves legacy scalar regard and death exposure without changing social regard or film snapshots', () => {
    const world = { ...base, format: 3, people: [
      { id: 'legacy', regard: 0.7, seen: 0.4 },
      { id: 'current-shape', regard: { 'other': { n: 1 } }, seen: { h: 0.8, s: 3, l: 1 } },
    ] };
    const out = migrateWorld<typeof world & { format: number }>(world)!;
    expect(out.people[0]).toMatchObject({ esteem: 0.7, deathExposure: 0.4 });
    expect(out.people[0]).not.toHaveProperty('regard');
    expect(out.people[0]).not.toHaveProperty('seen');
    expect(out.people[1]).toEqual(world.people[1]);
  });
  it('opens a packed baked file: sparse flora and genomes stored as differences come back exactly', () => {
    const g = (w: number) => [{ id: 'g:a', family: 'harvest', w, origin: 'o:a' }, { id: 'g:b', family: 'size', w: 0.5, origin: 'o:b' }];
    const nodes = [{ id: 'n0', parents: [], genome: g(0.1) }, { id: 'n1', parents: ['n0'], genome: [...g(0.2), { id: 'g:c', family: 'memory', w: 0.3, origin: 'o:c' }] }, { id: 'n2', parents: ['n1'], genome: [{ id: 'g:z', family: 'size', w: 1, origin: 'o:z' }] }];
    const world = { ...base, descent: { radiation: { nodes } } }, before = JSON.stringify(world), packed = stampPacked(packWorld(world as never)) as unknown as { format: number };
    expect(packed.format).toBe(PACKED); expect(JSON.stringify(packed)).not.toBe(before);
    const out = migrateWorld<typeof world & { format: number }>(JSON.parse(JSON.stringify(packed)))!;
    expect(out.format).toBe(FORMAT); expect(JSON.stringify({ ...out, format: undefined })).toBe(JSON.stringify({ ...world, format: undefined }));
  });
});
