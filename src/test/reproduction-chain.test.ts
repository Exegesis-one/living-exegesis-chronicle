import { describe, expect, it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { bodyParts, REPRO_KINDS } from '@/lib/body-parts';
import { foundNativeCivilization } from '@/lib/native-civilization';
import { reproductiveMorphology } from '@/lib/reproductive-morphology';

const build = (worldSeed: number) => buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed }, true);
describe('reproduction runs from the world to the body', { timeout: 240000 }, () => {
  const clonal = build(1388), sexual = build(7);
  const living = (d: ReturnType<typeof build>) => d.radiation.nodes.filter(n => n.extinctAt === undefined && n.niche !== 'virus');
  it('a world whose exchange never took hold has no exchanging lineage and nothing that needs a mate', () => {
    expect(clonal.reproduction?.origin?.established).toBeUndefined();
    for (const n of clonal.radiation.nodes) { expect(!!n.exchange).toBe(false); expect(['courtship', 'vector']).not.toContain(n.mating?.mode); expect(n.mating?.display ?? 0).toBe(0); }
    expect(clonal.reproduction?.mode).toBe('clonal');
  });
  it('where exchange took hold, lineages took it up and the sapient line decides its people', () => {
    expect(living(sexual).some(n => n.exchange)).toBe(true);
    expect(sexual.radiation.records.some(r => r.id.startsWith('exchange:'))).toBe(true);
    const line = sexual.radiation.nodes.find(n => n.id === sexual.radiation.sapientId)!;
    expect(sexual.reproduction?.mode === 'clonal').toBe(line.exchange === false);
  });
  it('strategy differs between kinds of life and is never a bare label: it is parts with origins', () => {
    const modes = new Set(living(sexual).map(n => `${n.niche}:${n.mating?.mode}`)); expect(modes.size).toBeGreaterThan(3);
    const byId = new Map(sexual.radiation.nodes.map(n => [n.id, n]));
    let seen = 0;
    for (const n of living(sexual)) {
      const parts = bodyParts(n, byId), has = (k: string) => parts.some(p => p.kind === k), m = n.mating!;
      expect(has('store')).toBe(m.investment > 0.3); expect(has('lure')).toBe(m.mode === 'vector'); expect(has('bud')).toBe(m.mode === 'budding'); expect(has('cloud')).toBe(m.mode === 'broadcast');
      for (const p of parts.filter(p => REPRO_KINDS.includes(p.kind))) { seen++; expect(byId.has(p.origin)).toBe(true); }
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('a lineage that does not exchange cannot carry a carrier-borne gamete lure', () => {
    for (const n of [...clonal.radiation.nodes, ...sexual.radiation.nodes]) if (!n.exchange && n.repro) expect(n.mating?.mode).not.toBe('vector');
  });
  it('people of an exchanging line differ by sex in display and in care, by the lineage\'s evolved loci', () => {
    const w = foundNativeCivilization(sexual), rows = w.people.filter(p => p.sex === 'female' || p.sex === 'male').map(p => ({ sex: p.sex, m: reproductiveMorphology(w, p) })).filter(r => r.m && !r.m.clonal);
    const mean = (sex: string, f: (m: NonNullable<typeof rows[number]['m']>) => number) => { const v = rows.filter(r => r.sex === sex).map(r => f(r.m!)); return v.reduce((a, b) => a + b, 0) / Math.max(1, v.length); };
    expect(rows.length).toBeGreaterThan(2);
    expect(Math.abs(mean('female', m => m.display) - mean('male', m => m.display))).toBeGreaterThan(0.01);
    expect(Math.sign(mean('female', m => m.display) - mean('male', m => m.display))).toBe(-Math.sign(mean('female', m => m.investment) - mean('male', m => m.investment)));
  });
});
