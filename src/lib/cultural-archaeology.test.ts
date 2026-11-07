import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from './amnesiac';
import { communityStratigraphy, sampleForLabel } from './cultural-archaeology';
import { crystallizedInstitutionalTitle } from './cultural-crystallization';
import { generateInstitutionalTitle } from './cultural-morphology';
import { routeCulturalSeeds } from './cultural-routing';

const rng = (n: number) => () => ((n = (n * 1103515245 + 12345) >>> 0) / 2 ** 32);
const s = beginAmnesiac(rng(7));
const g = s.world!.communities[0]!;
const st = communityStratigraphy(s, g);

describe('cultural archaeology', () => {
  it('every surviving form bottoms out in its question and cited ledger events', () => {
    for (const x of st.samples) {
      expect(x.strata[x.strata.length - 1]!.stage).toBe('question');
      expect(x.anchors.length).toBeGreaterThan(0);
    }
  });
  it('a surface label resolves back to its own sample', () => {
    const x = st.samples.find(x => x.strata.length > 1);
    if (!x) return;
    expect(sampleForLabel(st, x.strata[0]!.label)?.seedId).toBe(x.seedId);
  });
  it('fever never surfaces as a watcher or office', () => {
    for (const x of st.samples.filter(x => x.seedId.endsWith(':fever'))) expect(x.strata.some(n => n.stage === 'observer' || n.stage === 'institution')).toBe(false);
  });
});

describe('civic-title crystallization (layer two: local coinage → real contact → majority)', () => {
  const blightEvents = (communityId: string, idPrefix: string) => Array.from({ length: 2 }, (_, i) =>
    ({ id: `${idPrefix}-${i}`, year: 5 + i * 3, kind: 'blight' as const, text: 'grain failed in the ear', motifs: [], citation: { text: '', cite: '', note: '' }, settlementId: communityId, witnesses: [] }));
  const tradeEvent = (id: string, a: string, b: string, tick: number) =>
    ({ id, year: 1, kind: 'trade' as const, text: 'trade', motifs: [], citation: { text: '', cite: '', note: '' }, settlementId: a, tick, witnesses: [`char-${a}`, `char-${b}`],
      textInteraction: { communities: [a, b] as [string, string], score: 1, degreeLabel: 'x', conflicts: [], unstable: false } });
  const worldOf = (ids: string[], events: ReturnType<typeof blightEvents>[number][]) => ({
    characters: ids.map(id => ({ id: `char-${id}`, communityId: id })),
    world: { ticks: 110, communities: ids.map(id => ({ id })), events },
  }) as any;

  it('no real contact: a community keeps its own local coinage', () => {
    const events = [...blightEvents('A', 'a'), ...blightEvents('C', 'c')];
    const seedA = routeCulturalSeeds(events, 'A').find(x => x.failureKind === 'blight')!;
    const result = crystallizedInstitutionalTitle(worldOf(['A', 'C'], events), 'A', seedA);
    expect(result).toBe(generateInstitutionalTitle(seedA));
  });
  it('one contact, distinct names: a bare tie never overrides the local form', () => {
    const events = [...blightEvents('A', 'a'), ...blightEvents('B', 'b'), tradeEvent('t', 'A', 'B', 100)];
    const seedA = routeCulturalSeeds(events, 'A').find(x => x.failureKind === 'blight')!;
    const seedB = routeCulturalSeeds(events, 'B').find(x => x.failureKind === 'blight')!;
    expect(generateInstitutionalTitle(seedA)).not.toBe(generateInstitutionalTitle(seedB)); // fixture assumption
    const w = worldOf(['A', 'B'], events);
    expect(crystallizedInstitutionalTitle(w, 'A', seedA)).toBe(generateInstitutionalTitle(seedA));
    expect(crystallizedInstitutionalTitle(w, 'B', seedB)).toBe(generateInstitutionalTitle(seedB));
  });
  it('two contacts sharing a name outvote the local coinage: the majority wins, not mere exposure', () => {
    // Fixed ids, found by search, that independently coin the same blight office (same hash-chosen stem).
    const events = [...blightEvents('home', 'h'), ...blightEvents('vill0', 'v0'), ...blightEvents('vill8', 'v8'), tradeEvent('t1', 'home', 'vill0', 100), tradeEvent('t2', 'home', 'vill8', 100)];
    const seedHome = routeCulturalSeeds(events, 'home').find(x => x.failureKind === 'blight')!;
    const seedV0 = routeCulturalSeeds(events, 'vill0').find(x => x.failureKind === 'blight')!;
    const seedV8 = routeCulturalSeeds(events, 'vill8').find(x => x.failureKind === 'blight')!;
    expect(generateInstitutionalTitle(seedV0)).toBe(generateInstitutionalTitle(seedV8)); // fixture assumption: the two neighbours agree
    expect(generateInstitutionalTitle(seedHome)).not.toBe(generateInstitutionalTitle(seedV0)); // and home starts out different
    const result = crystallizedInstitutionalTitle(worldOf(['home', 'vill0', 'vill8'], events), 'home', seedHome);
    expect(result).toBe(generateInstitutionalTitle(seedV0));
  });
  it('never applies to a non-SpecialistWatcher archetype', () => {
    const events = [{ id: 'f-0', year: 5, kind: 'death' as const, text: 'fever took one', motifs: [], citation: { text: '', cite: '', note: '' }, settlementId: 'A', witnesses: [] }];
    const feverSeed = routeCulturalSeeds(events, 'A').find(x => x.failureKind === 'fever');
    if (feverSeed) expect(crystallizedInstitutionalTitle(worldOf(['A'], events), 'A', feverSeed)).toBeNull();
  });
});
