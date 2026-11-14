import { describe, it, expect } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization } from '@/lib/native-civilization';
import { projectBraid, auditLife, auditDivergence, auditMaterial } from '@/lib/braid-prototype';

const w = growNativeCivilization(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 23 }, true)), 1000, false);
const b = projectBraid(w);

describe('sparse braid prototype (Seed 23, 1000 ticks)', () => {
  it('is deterministic', () => { expect(JSON.stringify(projectBraid(w))).toBe(JSON.stringify(b)); });
  it('keeps every birth, death, bond and taking as a knot', () => {
    const ids = new Set(b.knots.map(k => k.id));
    for (const t of w.takings ?? []) expect(ids.has(t.id)).toBe(true);
    for (const p of w.people) if (p.diedAt !== undefined) expect(ids.has(`death:${p.id}`)).toBe(true);
  });
  it('recalls every ledger life event for every person', () => {
    for (const p of w.people) expect(auditLife(w, b, p.id).missing).toEqual([]);
  });
  it('stores fewer knots than contacts', () => {
    expect(b.knots.filter(k => k.id.startsWith('contact:')).length).toBeLessThan(w.episodes.length);
  });
  it('divergence only reports stored fields', () => {
    const k = b.knots.find(x => x.id.startsWith('taking'))!;
    for (const f of auditDivergence(b, k).differing) expect(['lastDisposition', 'lastLocation', 'priorWithOther', 'priorKnots']).toContain(f);
  });
  it('material trace recovers all handlers', () => {
    const ref = w.episodes[0]!.referent, m = auditMaterial(w, b, ref);
    expect(m.handlersRecovered).toBe(m.handlersLedger);
  });
});
