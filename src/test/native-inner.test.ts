import { describe, expect, it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization } from '@/lib/native-civilization';
import { LENS_FACETS, lensOf } from '@/lib/native-inner';
import { contactDigest, derivePosits } from '@/lib/braid-prototype';

const start = () => foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 23 }, true));
describe('inner life, witnesses, warnings, lens', { timeout: 240000 }, () => {
  const w0 = start(), w = growNativeCivilization(w0, 3000, false);
  const kinds = (k: string) => (w.lifeEvents ?? []).filter(l => l.kind === k);
  it('people have solitary episodes grounded in something they hold', () => {
    expect(kinds('recall').length).toBeGreaterThan(0);
    for (const l of kinds('recall')) { const p = w.people.find(x => x.id === l.personId)!; expect(p.stories.some(s => s.id === l.ref)).toBe(true); }
    expect(w.people.some(p => Object.keys(p.rehearsed ?? {}).length > 0)).toBe(true);
  });
  it('witnesses are recorded on the contact and form beliefs that regenerate from the digest', () => {
    const seen = w.episodes.filter(e => e.witnesses?.length);
    expect(seen.length).toBeGreaterThan(0);
    const stored = new Set(w.people.flatMap(p => (p.posits ?? []).map(x => `${p.id}|${x.aboutId}|${x.state}|${x.episodeId}`)));
    const derived = new Set(derivePosits(contactDigest(w)).map(d => `${d.holder}|${d.about}|${d.state}|${d.episodeId}`));
    expect([...stored].filter(x => !derived.has(x))).toEqual([]); expect([...derived].filter(x => !stored.has(x))).toEqual([]);
  });
  it('growing never edits the world it was given, and the same growth is the same', () => {
    const before = JSON.stringify(w0.people.map(p => p.stories)), again = growNativeCivilization(w0, 3000, false);
    expect(JSON.stringify(w0.people.map(p => p.stories))).toBe(before);
    expect(JSON.stringify(again.lifeEvents)).toBe(JSON.stringify(w.lifeEvents));
  }, 120000);
  it('the lens has every facet in range, and people differ', () => {
    const lenses = w.people.map(p => lensOf(w, p));
    for (const f of LENS_FACETS) { const v = lenses.map(l => l[f]); expect(Math.min(...v)).toBeGreaterThanOrEqual(0); expect(Math.max(...v)).toBeLessThanOrEqual(1); }
    expect(LENS_FACETS.filter(f => new Set(lenses.map(l => l[f].toFixed(2))).size > 3).length).toBeGreaterThanOrEqual(5);
  });
});
