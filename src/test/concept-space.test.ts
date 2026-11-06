import { describe, expect, it } from 'vitest';
import { CONCEPT_DIMENSIONS, categoryStrain, collide, conceptVector, nearestGloss } from '@/lib/concept-space';
import { driftStep, innovationSurplus, resistance } from '@/lib/concept-evolution';

const native = conceptVector({ agency_locus: -0.9, temporal_orientation: -0.7, normative_ground: -0.6 });
const gloss = conceptVector({ agency_locus: 0.9, normative_ground: 0.8, culpability_restitution: 0.8 });

describe('concept space', () => {
  it('freezes exactly eight dimensions', () => expect(CONCEPT_DIMENSIONS).toHaveLength(8));
  it('strain is 0 for identity and 1 for full opposition', () => {
    expect(categoryStrain(native, native)).toBe(0);
    const all = (v: number) => conceptVector(Object.fromEntries(CONCEPT_DIMENSIONS.map(d => [d, v])));
    expect(categoryStrain(all(1), all(-1))).toBeCloseTo(1);
  });
  it('reports lost and invented distinctions', () => {
    const c = collide(native, gloss);
    expect(c.lost).toEqual(['agency_locus', 'temporal_orientation', 'normative_ground']);
    expect(c.invented).toEqual(['culpability_restitution']);
  });
  it('nearest gloss ignores input order', () => {
    const a = { id: 'a', vector: gloss }, b = { id: 'b', vector: native };
    expect(nearestGloss(native, [a, b])?.gloss.id).toBe('b');
    expect(nearestGloss(native, [b, a])?.gloss.id).toBe('b');
  });
});

describe('concept evolution', () => {
  it('fully resistant axes never move and bedrock is untouched', () => {
    const e = driftStep({ bedrock: native, contact: gloss, current: native }, 1, resistance({}, 1), resistance({}, 1));
    expect(e.current).toEqual(native);
    expect(e.bedrock).toBe(native);
  });
  it('drift is bidirectional', () => {
    const e = driftStep({ bedrock: native, contact: gloss, current: native }, 0.5, resistance({}, 0.5), resistance({}, 0.5));
    expect(e.current.agency_locus).toBeGreaterThan(native.agency_locus);
    expect(e.contact.agency_locus).toBeLessThan(gloss.agency_locus);
  });
  it('innovation surplus is zero when nothing has drifted from the stronger parent', () => {
    expect(innovationSurplus({ bedrock: native, contact: gloss, current: gloss })).toBeLessThanOrEqual(0);
  });
});
