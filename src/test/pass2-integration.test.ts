import { describe, expect, it } from 'vitest';
import { beginAmnesiac, emptyAmnesiac, type AmnesiacState } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { communityClaimsOf, runCrystallizationPass, checkWarrantIntegrityOnDeath } from '../lib/pass2-generation-tick';
import { buildCompendiumEntry, illustrationFidelity, type CompendiumEntry } from '../lib/compendium';
import { detectCompendiumContradiction, recordCompendiumReading, dismantlingEntries } from '../lib/settlement-inquiries';
import { compressBook, decodeBook } from '../lib/book-save';
import { webOf } from '../lib/belief-web';

const base = beginAmnesiac(rng(7), 960);
if (!base.world) throw new Error('Missing world');
// Daughter hearths are founded late now (after individuation), so claims are read on a matured copy.
const mature: AmnesiacState = { ...base, world: { ...base.world, ticks: 960, communities: base.world.communities.map(x => ({ ...x, foundedTick: 0 })) } };
const g = mature.world?.communities.find(g => communityClaimsOf(mature, g).length > 0);
const resident = base.characters.find(c => g?.residents.includes(c.id));
if (!resident) throw new Error('Real opening has no resident');
if (!g) throw new Error('Missing community');
const community = g;
describe('Pass 2 real engine integration', () => {
  it('cadence remains pure and does not duplicate derived claims into saves', () => {
    expect(runCrystallizationPass(mature)).toBe(mature);
    expect(communityClaimsOf(mature, community).length).toBeGreaterThan(0);
    expect(decodeBook(compressBook(mature)).world?.communities.every(g => !Object.hasOwn(g, 'communityClaims'))).toBe(true);
  });
  it('identity requires at least three 240-tick generations', () => {
    const young = { ...mature, world: { ...mature.world, ticks: 719, infill: mature.world?.infill ?? [], communities: mature.world?.communities ?? [] } };
    expect(communityClaimsOf(young, { ...community, foundedTick: 0 })).toEqual([]);
    expect(communityClaimsOf(mature, { ...community, foundedTick: 0 }).length).toBeGreaterThan(0);
  });
  it('losing the last living holder breaks the warrant, not history', () => {
    const claim = communityClaimsOf(mature, community)[0];
    if (!claim || !claim.linkedEntityIds.length) throw new Error('Expected grounded claim');
    const dead = { ...mature, characters: mature.characters.map(c => claim.linkedEntityIds.includes(c.id) ? { ...c, diedAt: 960 } : c) };
    expect(checkWarrantIntegrityOnDeath(dead, claim)).toMatchObject({ warrantIntact: false, provenance: 'schema_rationalization', linkedEntityIds: [] });
    expect(claim.warrantIntact).toBe(true);
  });
  it('projects community beliefs into the resident knowledge web as hearsay', () => {
    const node = webOf(mature, resident).nodes.find(n => n.id.startsWith('community:'));
    expect(node?.ground.kind).toBe('heard');
    expect(node?.ground.text).toContain('belief, not a witnessed origin');
  });
  it('institutional accounts are withheld below rapport 2', () => {
    const entry = buildCompendiumEntry(mature, resident, community.id, community.name, 1);
    expect(entry.layers.some(l => l.kind === 'institutional')).toBe(false);
    expect(entry.layers.some(l => l.kind === 'mythic' && l.schema)).toBe(true);
  });
  it('links only known entities and keeps unknown entries empty of lore', () => {
    const entry = buildCompendiumEntry(mature, resident, community.id, community.name, 3);
    expect(entry.linkedTerms.some(t => t.entityId === resident.id)).toBe(true);
    expect(buildCompendiumEntry(mature, resident, 'unknown-island', 'Atlantis').layers).toHaveLength(1);
    expect(buildCompendiumEntry(mature, resident, 'unknown-island', 'Atlantis').layers[0]?.confidence).toBe(0);
  });
  it('illustration thresholds are exactly .8 and .4', () => {
    expect(illustrationFidelity(.8)).toBe('full'); expect(illustrationFidelity(.799)).toBe('simplified');
    expect(illustrationFidelity(.4)).toBe('simplified'); expect(illustrationFidelity(.399)).toBe('sketch');
  });
  it('compares the same subject, not merely different accounts of different places', () => {
    const a = buildCompendiumEntry(mature, resident, 'concept:water', 'water', 3);
    const b: CompendiumEntry = { ...a, residentId: 'other', layers: [{ kind: 'institutional', text: 'Water is not owed.', confidence: .8, provenance: 'heard', basisId: 'b' }] };
    const earlier: CompendiumEntry = { ...a, layers: [{ kind: 'institutional', text: 'Water is owed.', confidence: .8, provenance: 'heard', basisId: 'a' }] };
    expect(detectCompendiumContradiction(earlier, b)).toBeDefined();
    expect(detectCompendiumContradiction(earlier, { ...b, subjectKey: 'another river' })).toBeUndefined();
    expect(detectCompendiumContradiction(earlier, { ...b, layers: [{ ...b.layers[0], kind: 'institutional', text: 'Water is carried.' } as NonNullable<typeof b.layers[0]>] })).toBeUndefined();
    const state = { ...mature, compendiumReadings: [{ id: 'a', tick: 960, entry: earlier }, { id: 'b', tick: 960, entry: b }] };
    expect(dismantlingEntries(state).some(e => e.id.startsWith('compendium:'))).toBe(true);
  });
  it('reading snapshots save/reload without entering the ledger and reads are idempotent', () => {
    const observed = recordCompendiumReading(mature, resident.id, community.id, community.name);
    expect(recordCompendiumReading(observed, resident.id, community.id, community.name)).toBe(observed);
    expect(observed.world?.events).toBe(mature.world?.events);
    expect(decodeBook(compressBook(observed)).compendiumReadings).toEqual(observed.compendiumReadings);
    expect(decodeBook(compressBook(emptyAmnesiac())).compendiumReadings).toBeUndefined();
  });
});