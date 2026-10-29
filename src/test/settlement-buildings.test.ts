import { describe, expect, it } from 'vitest';
import { advanceLivingAtlas, applyRoll, chartPlace, emptyAmnesiac, rollDice, visitCommunity, writeJournal } from '../lib/amnesiac';
import { surveyBorder, withinSurvey } from '../lib/atlas';
import { readAt } from '../lib/amnesiac';

function frontier() {
  let s = emptyAmnesiac();
  for (let i = 0; i < 3; i++) s = chartPlace(applyRoll(s, rollDice(() => 0)), `Hill ${i}`, 'region', 'A wooded hillside above a tidal shore.');
  return s;
}

describe('resident-built settlements', () => {
  it('residents build from fresh engine readings with saved, resolvable citations', () => {
    const s = advanceLivingAtlas(frontier(), 20_000), b = s.world?.buildings?.[0];
    if (!b) throw new Error('Missing first construction');
    expect(b.kind).toBe('shelter');
    expect(s.characters.find(c => c.id === b.builderId)?.communityId).toBe(b.communityId);
    const sourceMatches = Array.from({ length: 6 }, (_, d6) => Array.from({ length: 500 }, (_, raw) => {
      const r = rollDice(() => 0);
      return readAt({ ...r, bookId: d6, page: 1 + raw % 25 });
    })).flat().some(r => r.text === b.citation.text && r.cite === b.citation.cite);
    expect(sourceMatches).toBe(true);
    expect(b.citation.note).toBe(b.description);
    expect(b.description).toContain('builds a low shelter');
    expect(withinSurvey(b, surveyBorder(s.places))).toBe(true);
    expect(JSON.parse(JSON.stringify(s)).world.buildings).toEqual(s.world?.buildings);
  });
  it('buildings advance automatically during active play and never from inscriptions or visits', () => {
    const initial = advanceLivingAtlas(frontier(), 20_000);
    expect(initial.world?.buildings?.[0]?.progress).toBe(0);
    const reading = applyRoll(initial, rollDice(() => 0));
    expect(writeJournal(reading, 'Pause', 'A pause.').world).toEqual(reading.world);
    const community = reading.world?.communities[0], resident = reading.characters[0];
    if (!community || !resident) throw new Error('Missing settlement');
    expect(visitCommunity(reading, community.id, resident.id, 'work').world?.buildings).toEqual(reading.world?.buildings);
    const progressed = advanceLivingAtlas(reading, 10_000);
    expect(progressed.world?.buildings?.[0]?.progress).toBe(2);
    expect(progressed.world?.buildings?.[0]?.completedTick).toBeUndefined();
    const complete = advanceLivingAtlas(progressed, 5_000);
    expect(complete.world?.buildings?.[0]?.completedTick).toBe(7);
    expect(complete.current).toEqual(reading.current);
    expect(complete.rolls).toBe(reading.rolls);
    expect(complete.places).toEqual(initial.places);
    expect(complete.journal.filter(j => j.heading.startsWith('Built:'))).toHaveLength(1);
  });
  it('constructs shelters before workshops and halls and remains deterministic', () => {
    const s = advanceLivingAtlas(frontier(), 80_000);
    const community = s.world?.communities[0];
    if (!community) throw new Error('Missing community');
    const buildings = s.world?.buildings?.filter(b => b.communityId === community.id) ?? [];
    expect(buildings.slice(0, 3).map(b => b.kind)).toEqual(['shelter', 'workshop', 'hall']);
    expect(buildings.slice(0, 3).every(b => b.completedTick !== undefined)).toBe(true);
    expect(s).toEqual(advanceLivingAtlas(frontier(), 80_000));
    for (const b of s.world?.buildings ?? []) expect(withinSurvey(b, surveyBorder(s.places))).toBe(true);
  });
  it('old saves without a building collection gain construction without rewriting their residents', () => {
    const legacy = advanceLivingAtlas(frontier(), 15_000);
    if (!legacy.world) throw new Error('Missing world');
    delete legacy.world.buildings;
    const restored = JSON.parse(JSON.stringify(legacy));
    expect(advanceLivingAtlas(restored, 0)).toEqual(restored);
    const grown = advanceLivingAtlas(restored, 5_000);
    expect(grown.world?.buildings).toHaveLength(1);
    const strip = (cs: typeof legacy.characters) => cs.map(({ life: _life, bonds: _bonds, cultural: _cultural, ...c }) => c);
    expect(strip(grown.characters)).toEqual(strip(legacy.characters));
  });
});