import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from './amnesiac';
import { communityStratigraphy, sampleForLabel } from './cultural-archaeology';
import { crystallizedInstitutionalTitle } from './cultural-crystallization';
import { generateInstitutionalTitle } from './cultural-morphology';
import { routeCulturalSeeds } from './cultural-routing';

const rng = (n: number) => () => ((n = (n * 1103515245 + 12345) >>> 0) / 2 ** 32);
const s = beginAmnesiac(rng(12));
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
  // Real communities from the same beginAmnesiac(rng(12)) world as above, so word generation reads
  // each one's own real local substrate (not a hand-rolled, substrate-free fixture): community-0
  // ('home'), community-2 (a distinct independent coinage) and community-10/community-16 (found by
  // search: they independently coin the identical blight title from their own real local substrate,
  // under the same real trade-contact conditions this scenario exercises).
  const HOME = 'community-0', OTHER = 'community-2', AGREE_A = 'community-10', AGREE_B = 'community-16';
  const charOf = (cid: string) => s.characters.find(c => c.communityId === cid)!.id;
  const blightEvents = (communityId: string, idPrefix: string) => Array.from({ length: 2 }, (_, i) =>
    ({ id: `${idPrefix}-${i}`, year: 5 + i * 3, kind: 'blight' as const, text: 'grain failed in the ear', motifs: [], citation: { text: '', cite: '', note: '' }, settlementId: communityId, witnesses: [] }));
  const tradeEvent = (id: string, a: string, b: string) =>
    ({ id, year: 1, kind: 'trade' as const, text: 'trade', motifs: [], citation: { text: '', cite: '', note: '' }, settlementId: a, tick: s.world!.ticks, witnesses: [charOf(a), charOf(b)],
      textInteraction: { communities: [a, b] as [string, string], score: 1, degreeLabel: 'x', conflicts: [], unstable: false } });
  const withEvents = (events: unknown[]) => ({ ...s, world: { ...s.world!, events } }) as any;
  const blightSeed = (events: Parameters<typeof routeCulturalSeeds>[0], communityId: string) =>
    routeCulturalSeeds(events, communityId).find(x => x.failureKind === 'blight')!;

  it('no real contact: a community keeps its own local coinage', () => {
    const events = [...blightEvents(HOME, 'h'), ...blightEvents(OTHER, 'o')];
    const seedHome = blightSeed(events, HOME);
    const w = withEvents(events);
    expect(crystallizedInstitutionalTitle(w, HOME, seedHome)).toBe(generateInstitutionalTitle(w, HOME, seedHome));
  });
  it('one contact, distinct names: a bare tie never overrides the local form', () => {
    const events = [...blightEvents(HOME, 'h'), ...blightEvents(OTHER, 'o'), tradeEvent('t', HOME, OTHER)];
    const seedHome = blightSeed(events, HOME), seedOther = blightSeed(events, OTHER);
    const w = withEvents(events);
    expect(generateInstitutionalTitle(w, HOME, seedHome)).not.toBe(generateInstitutionalTitle(w, OTHER, seedOther)); // fixture assumption
    expect(crystallizedInstitutionalTitle(w, HOME, seedHome)).toBe(generateInstitutionalTitle(w, HOME, seedHome));
    expect(crystallizedInstitutionalTitle(w, OTHER, seedOther)).toBe(generateInstitutionalTitle(w, OTHER, seedOther));
  });
  it('two contacts sharing a name outvote the local coinage: the majority wins, not mere exposure', () => {
    // Real community ids, found by search, that independently coin the identical blight office
    // from their own real local substrate (not a hand-picked hash coincidence).
    const events = [...blightEvents(HOME, 'h'), ...blightEvents(AGREE_A, 'a'), ...blightEvents(AGREE_B, 'b'),
      tradeEvent('t1', HOME, AGREE_A), tradeEvent('t2', HOME, AGREE_B)];
    const seedHome = blightSeed(events, HOME), seedA = blightSeed(events, AGREE_A), seedB = blightSeed(events, AGREE_B);
    const w = withEvents(events);
    expect(generateInstitutionalTitle(w, AGREE_A, seedA)).toBe(generateInstitutionalTitle(w, AGREE_B, seedB)); // fixture assumption: the two neighbours agree
    expect(generateInstitutionalTitle(w, HOME, seedHome)).not.toBe(generateInstitutionalTitle(w, AGREE_A, seedA)); // and home starts out different
    expect(crystallizedInstitutionalTitle(w, HOME, seedHome)).toBe(generateInstitutionalTitle(w, AGREE_A, seedA));
  });
  it('never applies to a non-SpecialistWatcher archetype', () => {
    const events = [{ id: 'f-0', year: 5, kind: 'death' as const, text: 'fever took one', motifs: [], citation: { text: '', cite: '', note: '' }, settlementId: HOME, witnesses: [] }];
    const feverSeed = routeCulturalSeeds(events, HOME).find(x => x.failureKind === 'fever');
    if (feverSeed) expect(crystallizedInstitutionalTitle(withEvents(events), HOME, feverSeed)).toBeNull();
  });
});
