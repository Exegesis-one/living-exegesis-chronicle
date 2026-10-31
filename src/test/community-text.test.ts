import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type Community, type AmnesiacState } from '../lib/amnesiac';
import { appendMutation, calculateIntelligibility, createCommunityText, intelligibilityLabel, mutateCommunityText, protectPassage, textOf, addressLabel, passageIn, type CommunityText } from '../lib/community-text';
import { recursiveReading, lensDepth } from '../lib/recursive-reading';
import { endLife, rebirth, fragmentIn } from '../lib/rebirth';
import { recordWorldEvent } from '../lib/events';
import { openDispute, resolveDispute } from '../lib/dispute';
import { compressBook, encodeBook, decodeBook } from '../lib/book-save';

const town = (id: string): Community => ({ id, name: id, siteId: id, residents: [], customs: [], visits: 0, foundedTick: 0, text: createCommunityText(id) });
const A = town('A'), B = town('B');
const source = textOf(A).passages.findIndex(p => /\broad\b/i.test(p.currentForm));
const leaf = textOf(A).passages[source];
if (!leaf?.sourceAddress) throw new Error('Corpus must contain road');
const coordinate = leaf.sourceAddress;
const cite = { text: leaf.currentForm, cite: addressLabel(coordinate), note: '' };
const drift = (g: Community) => ({ ...g, text: appendMutation(textOf(g), source, 'semantic-drift', leaf.currentForm, 'old-moral-metaphor', 504, { word: 'road', sourceDenotation: 'physical path', localDenotation: 'covenant', divergedAt: 504 }) });
const state = (a = A, b = B): AmnesiacState => ({ ...emptyAmnesiac(), worldSeed: 123, playerCommunityId: a.id, world: { ticks: 600, infill: [], communities: [a, b], events: [] }, characters: [] });
describe('community manuscripts', () => {
  it('reuses comprehension for new wrappers but invalidates changed leaves and indexed readings', () => {
    const result = calculateIntelligibility(A, B);
    expect(calculateIntelligibility({ ...textOf(A), lastMutatedTick: 1000 }, B)).toBe(result);
    expect(passageIn(A, coordinate)).toBe(leaf);
    const changed = { ...A, text: appendMutation(textOf(A), source, 'substitution', 'A changed road.', 'local', 8) };
    expect(passageIn(changed, coordinate)?.currentForm).toBe('A changed road.');
    expect(passageIn(A, coordinate)).toBe(leaf);
    expect(calculateIntelligibility(changed, B)).not.toBe(result);
  });
  it('compact saves restore every leaf and log without repeating the source', () => {
    const s = state(A, drift(B)), encoded = encodeBook(s);
    expect(encoded.length).toBeLessThan(JSON.stringify(s).length / 10);
    expect(decodeBook(encoded)).toEqual(s);
    expect(decodeBook(compressBook(s))).toEqual(s);
  });
  it('all communities receive the entire identical corpus independently', () => {
    expect(textOf(A).passages.length).toBeGreaterThan(1000);
    expect(textOf(A).passages).toEqual(textOf(B).passages);
    expect(textOf(A).passages).not.toBe(textOf(B).passages);
    expect(calculateIntelligibility(A, B).score).toBe(1);
  });
  it('keeps source coordinates and all prior mutations unchanged, including loss', () => {
    const first = appendMutation(textOf(A), source, 'substitution', 'The channel keeps faith.', 'coast', 8);
    const second = appendMutation(first, source, 'lacuna', '[lost]', 'generational-loss', 16);
    expect(second.passages[source]?.sourceAddress).toBe(coordinate);
    expect(second.passages[source]?.transmissionLog[0]).toBe(first.passages[source]?.transmissionLog[0]);
    expect(second.passages[source]?.transmissionLog[1]?.before).toBe('The channel keeps faith.');
    expect(second.passages[source]?.divergenceScore).toBe(1);
    expect(textOf(A).passages[source]?.currentForm).toBe(leaf.currentForm);
  });
  it('never mutates sacred passages', () => {
    const protectedTown = protectPassage(A, source, true);
    expect(appendMutation(textOf(protectedTown), source, 'lacuna', '[lost]', 'ascetic-creed', 8)).toBe(textOf(protectedTown));
  });
  it('replays deterministically across ticks and save reloads without random calls', () => {
    const run = () => { let g = town('isolated'); const s = state(g); for (let tick = 8; tick <= 1600; tick += 8) g = mutateCommunityText(g, s, tick); return g; };
    const x = run(), y = run(); expect(x).toEqual(y); expect(JSON.parse(JSON.stringify(x))).toEqual(x);
    expect(textOf(x).lastMutatedTick).toBeGreaterThan(0);
  });
  it('reports dangerous same-word/different-meaning agreement and invalidates cached results', () => {
    const old = calculateIntelligibility(A, B); expect(calculateIntelligibility(A, B)).toBe(old);
    const result = calculateIntelligibility(A, drift(B));
    expect(result.semanticFalseMatches).toContainEqual({ word: 'road', meaningInA: 'physical path', meaningInB: 'covenant', dangerLevel: 'dangerous' });
    expect(result).not.toBe(old); expect(result.score).toBeLessThan(1);
  });
  it.each([[0.85, 'Full comprehension'], [0.70, 'Minor divergence'], [0.55, 'Significant divergence'], [0.40, 'Partial comprehension'], [0.25, 'Ritual comprehension'], [0.10, 'False comprehension'], [0, 'Mutual incomprehension']])('labels score %s as %s', (score, label) => expect(intelligibilityLabel(Number(score))).toBe(label));
  it('reports one-sided lacunae and excludes lost leaves from translation bridges', () => {
    const b = { ...B, text: appendMutation(textOf(B), source, 'lacuna', '[lost]', 'loss', 8) };
    const result = calculateIntelligibility(A, b);
    expect(result.lacunae).toContain(cite.cite);
    expect(result.bridgePassages.every(p => p.currentForm !== '[lost]')).toBe(true);
  });
});
describe('recursive lenses and returning lives', () => {
  it.each([[49, 2], [50, 3], [199, 3], [200, 4], [499, 4], [500, 6]])('age %s permits depth %s', (age, depth) => expect(lensDepth(age)).toBe(depth));
  it('uses the current local form and preceding frame, with myth only in ancient communities', () => {
    const changed = { ...A, text: appendMutation(textOf(A), source, 'substitution', 'The road carries our gold and memory.', 'resource', 8) };
    const young = recursiveReading(changed, coordinate, 49), old = recursiveReading(changed, coordinate, 600);
    expect(young.finalOutput.mythicAccretions).toHaveLength(0);
    expect(old.passes[0]?.input).toBe('The road carries our gold and memory.');
    expect(old.passes[1]?.input).toContain('Inherited reading:');
    expect(old.finalOutput.mythicAccretions).toHaveLength(2);
    expect(old.sourceAddress).toEqual(coordinate);
  });
  it('extends prior records without revising them when a passage is inspected later', () => {
    const young = recursiveReading(A, coordinate, 49), old = recursiveReading(A, coordinate, 600, young);
    expect(old.passes.slice(0, 2)).toEqual(young.passes);
    expect(old.depth).toBe(6);
  });
  it('death and rebirth apply once and carry 1–2 immutable deepest fragments', () => {
    const s = { ...state(), characters: [{ id: 'hero', communityId: A.id, entries: [], reading: recursiveReading(A, coordinate, 600), memory: { text: 'A life', myth: '', citation: cite } }] };
    const dead = endLife(s, 'hero'); expect(endLife(dead, 'hero')).toBe(dead);
    const born = rebirth(dead, 'hero', B.id), c = born.characters[0];
    expect(c?.previousLifeId).toBe('hero'); expect(c?.rebirthFragments?.length).toBeGreaterThanOrEqual(1); expect(c?.rebirthFragments?.length).toBeLessThanOrEqual(2);
    expect(c?.rebirthFragments?.[0]?.sourceAddress).toEqual(coordinate); expect(rebirth(born, 'hero', B.id)).toBe(born);
    const fragment = c?.rebirthFragments?.[0]; if (!fragment) throw new Error('No fragment');
    const lost = { ...B, text: appendMutation(textOf(B), source, 'lacuna', '[lost]', 'loss', 600) };
    expect(fragmentIn(state(A, lost), fragment, B.id).status).toBe('sole-copy');
    const foreign: CommunityText = { ...textOf(B), passages: textOf(B).passages.map(p => ({ ...p, currentForm: 'zqx foreign utterance', divergenceScore: 1 })) };
    expect(fragmentIn(state(A, { ...B, text: foreign }), fragment, B.id).status).toBe('unknown');
  });
  it('records actual cross-community interactions with dangerous conflict metadata', () => {
    const s = { ...state(A, drift(B)), characters: [{ id: 'a', communityId: A.id, entries: [] }, { id: 'b', communityId: B.id, entries: [] }] };
    const next = recordWorldEvent(s, { id: 'trade-test', kind: 'trade', year: 51, tick: 600, text: 'Both promised to keep the road.', motifs: ['memory'], citation: cite, witnesses: ['a', 'b'] });
    expect(next.world?.events?.at(-1)?.textInteraction?.conflicts[0]?.dangerLevel).toBe('dangerous');
  });
  it('cross-community disputes expose divergence and mark unclarified rulings unstable', () => {
    const q = { id: 'q', askerId: 'a', targetKind: 'resident' as const, text: 'Who keeps the road?', motifs: ['memory'] as const, citation: cite, createdTick: 600, targetResidentId: 'b', claimFragment: 'The road is ours', targetId: 'b' };
    const s: AmnesiacState = { ...state(A, drift(B)), characters: [{ id: 'a', communityId: A.id, entries: [], questions: [{ ...q, motifs: ['memory'] }] }, { id: 'b', communityId: B.id, entries: [] }] };
    const d = openDispute(s, 'a', 'q'); if (!d) throw new Error('No dispute');
    expect(d.intelligibility?.semanticFalseMatches[0]?.word).toBe('road');
    expect(resolveDispute(s, d, 'common').state.world?.events?.at(-1)?.textInteraction?.unstable).toBe(true);
  });
});