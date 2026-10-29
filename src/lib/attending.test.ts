import { describe, expect, test } from 'vitest';
import { checkEvidenceForDiscovery, freshAttending, isReaching, namingPrompt, toDismantlingDisplay, LAYER_DEPTHS, attendingProgress, type DismantlingEntry, type LayerDepth } from './attending';
import { attendingDepth } from './jurisdiction';
import type { CharacterCard } from './amnesiac';

const entry = (id: string, done: LayerDepth[], communityId = 'a', schema: DismantlingEntry['schema'] = 'contractual'): DismantlingEntry => ({
  id, title: 'Why river-clay?', communityId, communityName: communityId, residentId: 'r', question: 'Why river-clay?', practice: 'p', schema,
  layers: LAYER_DEPTHS.map(depth => ({ depth, description: `${depth} text`, investigated: done.includes(depth) })),
});
const open = { shadow: false };

describe('checkEvidenceForDiscovery', () => {
  test('ready after 3 surface layers', () => {
    expect(checkEvidenceForDiscovery({ ...freshAttending(), investigated: ['a|surface', 'b|surface', 'c|surface'] }, [entry('a', ['surface']), entry('b', ['surface']), entry('c', ['surface'])], open)).toEqual({ ready: true, nextCondition: 'map_portal_distinction' });
  });
  test('not ready after 2 surface layers', () => {
    expect(checkEvidenceForDiscovery(freshAttending(), [entry('a', ['surface']), entry('b', ['surface'])], open).ready).toBe(false);
  });
  test('taxonomy trap blocks discovery', () => {
    const dev = { ...freshAttending(), investigated: ['a', 'b', 'c', 'd', 'e', 'f'].map(x => `${x}|surface`) };
    expect(checkEvidenceForDiscovery(dev, ['a', 'b', 'c'].map(x => entry(x, ['surface'])), open).ready).toBe(false);
  });
  test('shadow territory blocks discovery', () => {
    expect(checkEvidenceForDiscovery(freshAttending(), ['a', 'b', 'c'].map(x => entry(x, ['surface'])), { shadow: true }).ready).toBe(false);
  });
  test('naming-function needs one fewer layer than sustained practice', () => {
    const two = [entry('a', ['surface']), entry('b', ['surface'])];
    expect(checkEvidenceForDiscovery(freshAttending(), two, open).ready).toBe(false);
    expect(checkEvidenceForDiscovery(freshAttending(), two, open, 'thera_function').ready).toBe(true);
  });
});

describe('dismantling display', () => {
  test('hidden layers show no description', () => {
    const d = toDismantlingDisplay(entry('a', []), [], []);
    expect(d.layers.find(l => l.depth === 'relational')).toMatchObject({ state: 'hidden' });
    expect(d.layers.find(l => l.depth === 'relational')?.description).toBeUndefined();
  });
  test('where the reaching stopped appears only once the threshold is investigated', () => {
    const all = ['map_portal_distinction', 'angular_proportionality', 'radial_harmonic_spacing'] as const;
    expect(toDismantlingDisplay(entry('a', ['surface']), [...all], []).reachingStopped).toBeUndefined();
    expect(toDismantlingDisplay(entry('a', ['threshold']), [...all], []).reachingStopped).toBe('threshold text');
  });
  test('cross-domain note when the same schema reaches origin in two settlements', () => {
    const a = entry('a', ['origin'], 'a'), b = entry('b', ['origin'], 'b');
    expect(toDismantlingDisplay(a, [], [a, b], id => id === 'b' ? 'Crossford' : id).crossDomain).toContain('Crossford');
    expect(toDismantlingDisplay(a, [], [a, entry('b', ['origin'], 'b', 'lineage')]).crossDomain).toBeUndefined();
  });
  test('progress never shows system condition names', () => {
    expect(attendingProgress(freshAttending(), [])).not.toMatch(/_/);
  });
});

describe('naming-function', () => {
  const c = { id: 'r', entries: [] } as unknown as CharacterCard;
  test('does not fire below rapport 2', () => expect(namingPrompt(c, entry('a', []), 1)).toBeUndefined());
  test('rapport 2 names the observable', () => expect(namingPrompt(c, entry('a', []), 2)).toMatch(/paused|started to say|said that before/));
  test('rapport 3 names the felt quality', () => expect(namingPrompt(c, entry('a', []), 3)).toMatch(/know|knew/));
  test('demands and accusations count as reaching', () => {
    expect(isReaching('Tell me the truth about the clay')).toBe(true);
    expect(isReaching('You paused before you said that.')).toBe(false);
  });
});

test('jurisdiction depth is gated by the matching condition', () => {
  expect(attendingDepth('LaborCopresenceScope', []).deep).toBe(false);
  expect(attendingDepth('LaborCopresenceScope', ['angular_proportionality']).deep).toBe(true);
  expect(attendingDepth('DiscourseEpistemicScope', []).deep).toBe(true);
});
