import { describe, expect, it } from 'vitest';
import { historyOf } from '../lib/caf/narrative-grammar';
import { generateKindScenario, joinKinds } from '../lib/caf/kind-seeds';

const rows = Array.from({ length: 20 }, (_, i) => i + 1).flatMap(w => { const h = historyOf(w); return Array.from({ length: 6 }, (_, i) => ({ h, sc: generateKindScenario(w, i), j: joinKinds(h, generateKindScenario(w, i)) })); });

describe('kind-seeds', () => {
  it('is deterministic', () => { const h = historyOf(3); expect(joinKinds(h, generateKindScenario(3, 2))).toEqual(joinKinds(h, generateKindScenario(3, 2))); });
  it('never contradicts itself: whoever carries is not said to have no hard cover', () => {
    for (const { sc } of rows) if (sc.relation === 'carries') expect(sc.kinds[0].sketch.cover).not.toBe('none');
  });
  it('never contradicts the history (rules restated independently of free-attributes.ts)', () => {
    for (const { h, j } of rows) for (const k of j.kinds) {
      if (k.birth.value === 'egg-clutch') expect(k.body.rearing === 'self-feeding' && (h.world.persistence.value === 'renewed' || h.world.bearing.value === 'buoyant')).toBe(false);
      if (k.cover.value === 'shell') expect(h.pav.mineralPrecipitation === 'evaporite-brine' && h.pav.fluidMedium === 'aqueous-rapid').toBe(false);
      expect(k.reproduction.value).toBe(h.sexual ? 'sexual' : 'clonal');
      if (k.rearing.value === 'suckled') expect(['teeth', 'filter']).toContain(k.body.mouth);
    }
    for (const { j } of rows) if (j.relation.value === 'carries') expect(j.kinds[0]!.cover.value).not.toBe('none');
  });
  it('keeps every refusal with its reason, and revises the seed, not the history', () => {
    for (const { j } of rows) { for (const k of j.kinds) for (const p of [k.mouth, k.rearing, k.birth, k.cover]) if (p.source === 'seed-revised') expect(p.refused.length).toBeGreaterThan(0); }
    expect(rows.some(r => r.j.revisions.length > 0)).toBe(true);
    expect(rows.some(r => r.j.revisions.length === 0)).toBe(true);
  });
  it('accommodates clonal worlds without calling it a revision', () => {
    const clonal = rows.filter(r => r.j.biology.reproduction === 'clonal');
    expect(clonal.length).toBeGreaterThan(0);
    for (const { j } of clonal) expect(j.accommodations.length).toBe(2);
  });
});
