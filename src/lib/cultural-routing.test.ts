import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from './amnesiac';
import type { FailureCluster } from './prediction-problem-extractor';
import { addLineageNode, ancestryOf, beginLineage, classifyQuadrant, seedFromCluster } from './cultural-routing';
import { generateEtiologicalFigure, generateInstitutionalTitle, generateNickname, generateObserverRole, generateThresholdRite } from './cultural-morphology';

const cluster = (kind: FailureCluster['kind'], n: number, m: number, s: number, l: number): FailureCluster =>
  ({ kind, domain: 'ecological', eventIds: Array.from({ length: n }, (_, i) => `${kind}-${i}`), years: [], recurrence: n, mortality: m, subsistence: s, labor: l });

// A real world so word generation reads real local substrate, not a hand-rolled fixture with none.
const rng = (n: number) => () => ((n = (n * 1103515245 + 12345) >>> 0) / 2 ** 32);
const s = beginAmnesiac(rng(12));
const ALPHA = s.world!.communities[0]!.id, HUNDREDONE = s.world!.communities[1]!.id;

const wreck = seedFromCluster(cluster('wreck', 3, 0.8, 0.4, 0.5), ALPHA);
const fever = seedFromCluster(cluster('fever', 4, 0.9, 0.2, 0.2), ALPHA);
const smuggling = seedFromCluster(cluster('illicit_trade', 22, 0.05, 0.2, 0.1), HUNDREDONE);
const lone = seedFromCluster(cluster('illicit_trade', 1, 0.05, 0.2, 0.1), HUNDREDONE);

describe('cultural routing', () => {
  it('classifies the four quadrants', () => {
    expect(classifyQuadrant(0.8, 0.6)).toBe('SpecialistWatcher');
    expect(classifyQuadrant(0.8, 0.1)).toBe('ApotropaicRite');
    expect(classifyQuadrant(0.1, 0.6)).toBe('VigilantHabit');
    expect(classifyQuadrant(0.1, 0.1)).toBe('DissolvedNothing');
  });
  it('routes wreck, fever, smuggling and one-off noise to distinct organs', () => {
    expect(wreck.archetype).toBe('SpecialistWatcher');
    expect(fever.archetype).toBe('ApotropaicRite');
    expect(smuggling.archetype).toBe('VigilantHabit');
    expect(lone.archetype).toBe('DissolvedNothing');
    expect(fever.sourceEventIds).toHaveLength(4);
  });
  it('morphology refuses the wrong quadrant', () => {
    expect(generateObserverRole(s, ALPHA, fever)).toBeNull();
    expect(generateInstitutionalTitle(s, HUNDREDONE, smuggling)).toBeNull();
    expect(generateEtiologicalFigure(s, ALPHA, wreck)).toBeNull();
    expect(generateNickname(s, ALPHA, wreck)).toBeNull();
    expect(generateNickname(s, HUNDREDONE, lone)).toBeNull();
  });
  it('produces grammatically distinct forms per archetype, from real local substrate, not a fixed vocabulary', () => {
    // Words are now generated from each community's own derived phonemes (phoneme-emergence.ts),
    // so this checks grammar shape, not specific English stems. A community may carry a tone axis
    // (humidity-derived, see phoneme-emergence.ts), which spells as a combining grave/acute accent
    // on the vowel (U+0300/U+0301), so the word fragment allows those alongside plain letters.
    // Unanchored on its own (anchors only go on the composed, whole-string pattern below) — an
    // embedded `^...$` here would assert start/end mid-string and could never match anything.
    const word = '[a-z̀́]+';
    expect(generateObserverRole(s, ALPHA, wreck)).toMatch(new RegExp(`^${word}-${word}$`, 'i'));
    expect(generateInstitutionalTitle(s, ALPHA, wreck)).toMatch(new RegExp(`^${word} of the ${word}$`, 'i'));
    expect(generateEtiologicalFigure(s, ALPHA, fever)).toMatch(new RegExp(`^${word}-${word}$`, 'i'));
    expect(generateThresholdRite(s, ALPHA, fever)).toMatch(new RegExp(`^${word}-at-${word}$`, 'i'));
    expect(generateNickname(s, HUNDREDONE, smuggling)).toMatch(new RegExp(`^${word}-${word}$`, 'i'));
  });
  it('lineage is a graph anchored at the question; dissolved has none', () => {
    expect(beginLineage(lone)).toBeNull();
    let l = beginLineage(wreck)!;
    l = addLineageNode(l, 'observer', 'Bar-Heeder', l.nodes[0]!.id);
    l = addLineageNode(l, 'institution', 'Keeper of the Shingle-Spit', l.nodes[1]!.id);
    const path = ancestryOf(l, l.nodes[2]!.id).map(n => n.stage);
    expect(path).toEqual(['institution', 'observer', 'question']);
    expect(() => addLineageNode(l, 'idiom', 'x', 'missing')).toThrow();
  });
});
