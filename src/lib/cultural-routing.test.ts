import { describe, expect, it } from 'vitest';
import type { FailureCluster } from './prediction-problem-extractor';
import { addLineageNode, ancestryOf, beginLineage, classifyQuadrant, seedFromCluster } from './cultural-routing';
import { generateEtiologicalFigure, generateInstitutionalTitle, generateNickname, generateObserverRole, generateThresholdRite } from './cultural-morphology';

const cluster = (kind: FailureCluster['kind'], n: number, m: number, s: number, l: number): FailureCluster =>
  ({ kind, domain: 'ecological', eventIds: Array.from({ length: n }, (_, i) => `${kind}-${i}`), years: [], recurrence: n, mortality: m, subsistence: s, labor: l });

const wreck = seedFromCluster(cluster('wreck', 3, 0.8, 0.4, 0.5), 'alpha');
const fever = seedFromCluster(cluster('fever', 4, 0.9, 0.2, 0.2), 'alpha');
const smuggling = seedFromCluster(cluster('illicit_trade', 22, 0.05, 0.2, 0.1), '101');
const lone = seedFromCluster(cluster('illicit_trade', 1, 0.05, 0.2, 0.1), '101');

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
    expect(generateObserverRole(fever)).toBeNull();
    expect(generateInstitutionalTitle(smuggling)).toBeNull();
    expect(generateEtiologicalFigure(wreck)).toBeNull();
    expect(generateNickname(wreck)).toBeNull();
    expect(generateNickname(lone)).toBeNull();
  });
  it('produces grammatically distinct forms per archetype', () => {
    expect(generateObserverRole(wreck)).toMatch(/^(Bar|Breaker|Wrack)-(Heeder|Reader|Sounder)$/);
    expect(generateInstitutionalTitle(wreck)).toMatch(/^(Warden|Keeper|Reeve) of the /);
    expect(generateEtiologicalFigure(fever)).toMatch(/-(Thief|Wife|Stealer|Catcher)$/);
    expect(generateThresholdRite(fever)).toMatch(/-at-the-/);
    expect(generateNickname(smuggling)).toMatch(/^(Night|Back-Lane|Lantern)-(Ear|Listener|Watcher)$/);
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
