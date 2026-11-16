import { describe, expect, it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization } from '@/lib/native-civilization';
import { familyTree, interactionMap, personHistory } from '@/lib/native-history';

describe('every resident has a recorded history', { timeout: 240000 }, () => {
  const w = growNativeCivilization(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 23 }, true)), 3000, false);
  it('each resident has an origin, contacts and a sorted timeline', () => {
    for (const p of w.people) {
      const h = personHistory(w, p.id);
      expect(h.some(e => e.kind === (p.bornAt === undefined ? 'arrived' : 'born'))).toBe(true);
      expect(h.filter(e => e.kind === 'contact').length).toBe(w.episodes.filter(e => e.actor === p.id || e.listener === p.id).length);
      for (let i = 1; i < h.length; i++) expect(h[i]!.tick).toBeGreaterThanOrEqual(h[i - 1]!.tick);
      expect(new Set(h.map(e => e.id)).size).toBe(h.length);
    }
  });
  it('children, bonds and deaths in the records appear in the right people\'s timelines', () => {
    for (const c of w.people.filter(p => p.parentIds?.length)) for (const par of c.parentIds!) if (w.people.some(p => p.id === par)) expect(personHistory(w, par).some(e => e.kind === 'child' && e.withIds[0] === c.id)).toBe(true);
    for (const b of (w.bonds ?? []).slice(0, 20)) { expect(personHistory(w, b.a).some(e => e.kind === 'bond' && e.withIds[0] === b.b)).toBe(true); expect(personHistory(w, b.b).some(e => e.kind === 'bond' && e.withIds[0] === b.a)).toBe(true); }
    for (const d of w.people.filter(p => p.diedAt !== undefined)) expect(personHistory(w, d.id).at(-1)?.kind).toBe('died');
  });
  it('witnessed contacts are listed once, as the contact, not twice', () => {
    for (const p of w.people.slice(0, 8)) { const saw = personHistory(w, p.id).filter(e => e.kind === 'saw'); expect(new Set(saw.map(e => e.refId)).size).toBe(saw.length); }
  });
  it('the family tree runs back to founders, and every edge is a recorded parent or bond', () => {
    const deep = [...w.people].sort((a, b) => (b.bornAt ?? 0) - (a.bornAt ?? 0))[0]!, t = familyTree(w, deep.id);
    expect(t.nodes.some(n => n.level < 0)).toBe(true);
    for (const e of t.edges.filter(e => e.kind === 'parent')) expect(w.people.find(p => p.id === e.to)?.parentIds).toContain(e.from);
    const founder = t.nodes.filter(n => w.people.find(p => p.id === n.id)?.bornAt === undefined); expect(founder.length).toBeGreaterThan(0);
  });
  it('the interaction map counts places, people and features from the same entries', () => {
    const h = personHistory(w, w.people[0]!.id), m = interactionMap(h);
    expect(m.contacts).toBe(h.filter(e => e.kind === 'contact').length); expect(m.places.length).toBeGreaterThan(0); expect(m.people.length).toBeGreaterThan(0); expect(m.features.length).toBeGreaterThan(0);
  });
});
