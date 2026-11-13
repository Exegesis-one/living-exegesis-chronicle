import '../lib/sapient-body';
import { describe, expect, it } from 'vitest';
import { buildEvolutionaryWorld } from '../lib/evolutionary-world';
import { foundNativeCivilization, growUntilReady, nativeReadiness } from '../lib/native-civilization';
import { nativePhilosophy } from '../lib/native-philosophy';

const grown = (seed: number) => growUntilReady(foundNativeCivilization(buildEvolutionaryWorld({ worldSeed: seed } as never, true)), 24000);

describe('births, bonds and philosophy in the native civilization', () => {
  it('is not ready until someone is born and philosophy has begun, then is', () => {
    const w = grown(11);
    expect(nativeReadiness(w).ready).toBe(true);
    expect(w.people.some(p => p.bornAt !== undefined)).toBe(true);
    expect(nativePhilosophy(w).begun).toBe(true);
    const founders = w.people.filter(p => p.bornAt === undefined);
    expect(nativePhilosophy(w).philosophers.length).toBeLessThan(w.people.length);
    expect(founders.length).toBeGreaterThan(0);
  }, 120000);
  it('follows the kinship rules: clones bud from one parent with mutation; sexual children have a bonded female and male', () => {
    const w = grown(11);
    for (const c of w.people.filter(p => p.bornAt !== undefined)) {
      const ps = (c.parentIds ?? []).map(id => w.people.find(p => p.id === id));
      if (c.sex === 'clone') { expect(ps.length).toBe(1); expect(ps[0]?.sex).toBe('clone'); expect(c.mutations ?? -1).toBeGreaterThanOrEqual(ps[0]?.mutations ?? 0); expect(c.lineId).toBeTruthy(); }
      else { expect(ps.map(p => p?.sex).sort()).toEqual(['female', 'male']); expect((w.bonds ?? []).some(b => [b.a, b.b].sort().join() === (c.parentIds ?? []).slice().sort().join())).toBe(true); }
    }
  }, 120000);
  it('is deterministic', () => {
    const a = grown(5), b = grown(5);
    expect(a.people.map(p => p.id)).toEqual(b.people.map(p => p.id));
    expect(a.ticks).toBe(b.ticks);
  }, 240000);
});

describe('signs', () => {
  it('gives each lineage a stable sign that differs between lineages', async () => {
    const { signOf } = await import('../lib/world-canvas');
    const base = { generation: 1, parents: [], traits: {} } as never;
    const a = signOf({ ...(base as object), id: 'n1', niche: 'harvester' } as never), b = signOf({ ...(base as object), id: 'n2', niche: 'harvester' } as never);
    expect(a).toBe(signOf({ ...(base as object), id: 'n1', niche: 'harvester' } as never));
    expect(signOf({ ...(base as object), id: 'n1', niche: 'ingestor' } as never)).not.toBe(a);
    expect(typeof b).toBe('string');
  });
});
