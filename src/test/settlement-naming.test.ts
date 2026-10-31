import { describe, expect, it } from 'vitest';
import { advanceLivingAtlas, applyRoll, chartPlace, emptyAmnesiac, foundFrontier, rollDice, type AmnesiacState } from '../lib/amnesiac';
import { classifyNameGround, foundingSettlementName, growSettlementNames, repairSettlementNames } from '../lib/settlement-naming';
import { decodeBook, encodeBook } from '../lib/book-save';
import type { InfillSite } from '../lib/atlas';
import type { Geography } from '../lib/connected-geography';
import type { ApparatusReplicator, CounterformReplicator } from '../lib/replicators';
import { ZERO_TRANSFORM } from '../lib/apparatus-types';

function book() {
  let s = emptyAmnesiac();
  for (let i = 0; i < 3; i++) s = chartPlace(applyRoll(s, rollDice(() => 0)), `Hill ${i}`, 'region', 'A terraced hillside above a tidal coast.');
  return advanceLivingAtlas(s, 15000);
}
const site: InfillSite = { id: 'local', x: 50, y: 50, name: 'Old pool', terrain: 'lake', description: 'A cut-off loop of old channel holds still water.', anchors: [], rule: 'drainage hollow' };

describe('grounded settlement naming', () => {
  it('takes an oxbow only from the local inscription, not terrain alone', () => {
    expect(classifyNameGround(emptyAmnesiac(), site).feature).toBe('Oxbow');
    expect(classifyNameGround(emptyAmnesiac(), { ...site, description: 'Still water.' }).feature).toBe('Mere');
  });
  it('requires joining channels rather than high Strahler order for a confluence', () => {
    const local = { ...site, terrain: 'plain' as const, description: 'Open grass.' };
    const geo: Geography = { step: 2, border: [], cells: [{ id: 0, x: 50, y: 50, height: 0.3, filled: 0.3, order: 3, water: false }], rivers: [{ order: 3, points: [{ x: 48, y: 50 }, { x: 50, y: 50 }] }] };
    expect(classifyNameGround(emptyAmnesiac(), local, geo).feature).toBe('Reach');
    expect(classifyNameGround(emptyAmnesiac(), local, { ...geo, rivers: [...geo.rivers, { order: 2, points: [{ x: 50, y: 48 }, { x: 50, y: 50 }] }] }).feature).toBe('Meet');
  });
  it('wires ordinary and frontier founding without moving or renaming inscribed places', () => {
    const s = book(), g = s.world?.communities[0];
    expect(g?.naming?.layers).toHaveLength(1);
    expect(g?.name.endsWith('Commons')).toBe(false);
    const frontier = foundFrontier(s);
    expect(frontier.world?.communities.at(-1)?.naming?.layers).toHaveLength(1);
    expect(frontier.world?.communities.at(-1)?.name.endsWith('Commons')).toBe(false);
    expect(frontier.places.slice(0, 3)).toEqual(s.places);
    expect(book()).toEqual(s);
  });
  it('repairs exact generated legacy names without rewriting historical records or authored names', () => {
    const s = book(), world = s.world, g = world?.communities[0];
    if (!world || !g) throw new Error('Missing community');
    const local = world.infill.find(p => p.id === g.siteId), anchor = s.places.find(p => p.id === local?.anchors[0]);
    const oldName = `${anchor?.name.split(',')[0]} Commons`;
    const { naming: _naming, ...unnamed } = g;
    const legacy = { ...s, world: { ...world, communities: [{ ...unnamed, name: oldName }] } };
    const repaired = repairSettlementNames(legacy);
    expect(repaired.world?.communities[0]?.naming?.legacyName).toBe(oldName);
    expect(repaired.journal).toEqual(s.journal);
    expect(repairSettlementNames(repaired)).toBe(repaired);
    const authored = { ...legacy, world: { ...legacy.world, communities: [{ ...unnamed, name: 'Chosen Commons' }] } };
    expect(repairSettlementNames(authored)).toBe(authored);
    expect(decodeBook(encodeBook(repaired)).world?.communities[0]?.naming).toEqual(repaired.world?.communities[0]?.naming);
  });
  it('does not rename a place simply because the survey or weather changes', () => {
    const s = book(), g = s.world?.communities[0];
    if (!g || !s.world) throw new Error('Missing community');
    const expanded = { ...s, world: { ...s.world, ticks: 192, infill: [...s.world.infill, site] } };
    expect(growSettlementNames(expanded)).toBe(expanded);
    const a = foundingSettlementName(emptyAmnesiac(), site, 'community-a');
    expect(a).toEqual(foundingSettlementName(emptyAmnesiac(), site, 'community-a'));
  });
  it('requires a recorded ancestor and two living carriers before a counterform leaves a name', () => {
    const s = book(), world = s.world, g = world?.communities[0], person = s.characters[0];
    if (!world || !g || !person) throw new Error('Missing population');
    const citation = person.entries[0]?.citation ?? { text: '', cite: '', note: '' };
    const form: CounterformReplicator = { id: 'form', familyId: 'form', domain: 'counterform', origin: { kind: 'event', eventId: 'wound' }, originPersonId: person.id, contributorId: person.id, communityId: g.id, parentIds: [], tick: 24, generation: 0, fidelity: 1, prestige: 0.2, salience: 0.6, payload: { species: 'grief', mode: 'exact lament', medium: 'sound', incidentEventId: 'wound', subject: 'the lost catch', tensionRelease: 0.2, prestigeDrag: 0 } };
    const other = { ...person, id: 'second', communityId: g.id };
    const state: AmnesiacState = { ...s, characters: [person, other].map(c => ({ ...c, cultural: { positions: { form: { attention: 1, adoption: 0.9, rejection: 0, tick: 24 } } } })), world: { ...world, ticks: 144, communities: [{ ...g, residents: [person.id, other.id] }], knowledge: { version: 1, nodes: [form], lastTick: 144, scannedEvents: 0 }, events: [] } };
    expect(growSettlementNames(state)).toBe(state);
    if (!state.world) throw new Error('Missing world');
    const recorded: AmnesiacState = { ...state, world: { ...state.world, events: [{ id: 'wound', kind: 'wreck', year: 2, tick: 24, text: 'The catch was lost in a wreck.', motifs: [], citation, settlementId: g.id }] } };
    const onlyOne = { ...recorded, characters: recorded.characters.slice(0, 1) };
    expect(growSettlementNames(onlyOne)).toBe(onlyOne);
    const named = growSettlementNames(recorded);
    expect(named.world?.communities[0]?.naming?.layers[1]?.evidence.at(-1)?.eventId).toBe('wound');
    expect(named.world?.events).toEqual(recorded.world?.events);
  });
  it('earns one name from paid apparatus operations and preserves the earlier layer', () => {
    const s = book(), world = s.world, g = world?.communities[0], person = s.characters[0];
    if (!world || !g || !person) throw new Error('Missing population');
    const node: ApparatusReplicator = { id: 'instrument', familyId: 'instrument', domain: 'apparatus', origin: { kind: 'event', eventId: 'need' }, originPersonId: person.id, contributorId: person.id, communityId: g.id, parentIds: [], tick: 24, generation: 0, fidelity: 1, prestige: 0.2, salience: 0.6, payload: { name: 'Resin register', niche: 'Memory', medium: 'inscription', material: 'timber', substance: 'resin', process: 'record', building: 'archive', detail: '', dependencies: [], efficacy: 1, maintenance: 1, attentionShift: {}, worldTransform: ZERO_TRANSFORM, pressure: 1, attentionBasis: [] } };
    const fixture: AmnesiacState = { ...s, world: { ...world, ticks: 144, knowledge: { version: 1, nodes: [node], lastTick: 144, scannedEvents: 0 }, buildings: [{ id: 'archive', name: 'Register house', communityId: g.id, builderId: person.id, kind: 'workshop', description: '', citation: person.entries[0]?.citation ?? { text: '', cite: '', note: '' }, x: 50, y: 50, progress: 1, startedTick: 1, completedTick: 12, chapter: 1 }], communities: [{ ...g, apparatuses: [{ nodeId: node.id, buildingId: 'archive', operatorId: person.id, installedTick: 48, operations: 2, lastOperationTick: 144 }] }] } };
    expect(growSettlementNames(fixture)).toBe(fixture);
    const paid = { ...fixture, world: { ...fixture.world, ticks: 144, infill: world.infill, communities: [{ ...g, apparatuses: [{ nodeId: node.id, buildingId: 'archive', operatorId: person.id, installedTick: 48, operations: 3, lastOperationTick: 144 }] }] } } as AmnesiacState;
    const named = growSettlementNames(paid);
    expect(named.world?.communities[0]?.naming?.layers).toHaveLength(2);
    expect(named.world?.communities[0]?.naming?.layers[0]?.name).toBe(g.name);
    expect(named.world?.communities[0]?.naming?.layers[1]?.evidence.at(-1)?.sourceId).toBe('instrument');
    expect(growSettlementNames(named)).toBe(named);
    expect(decodeBook(encodeBook(named)).world?.communities[0]?.naming).toEqual(named.world?.communities[0]?.naming);
  });
});