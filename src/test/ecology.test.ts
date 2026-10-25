import { describe, expect, it } from 'vitest';
import { cellLife, growSuccession, isTended, nextStage, surveyCell, SUCCESSION } from '../lib/ecology';
import { applyRoll, chartPlace, emptyAmnesiac, growLivingAtlas, surveyCellAt, rollDice } from '../lib/amnesiac';

const threePlaces = () => {
  let s = emptyAmnesiac();
  for (let i = 0; i < 3; i++) s = chartPlace(applyRoll(s, rollDice(() => 0)), `Place ${i}`, 'region', 'A forested hillside above a river.');
  return s;
};

describe('field guide and cell survey', () => {
  it('the same coordinates always yield the same species', () => {
    expect(cellLife(12.5, 40, 'forest')).toEqual(cellLife(12.5, 40, 'forest'));
    expect(cellLife(12.5, 40, 'forest')).not.toEqual(cellLife(12.5, 41, 'forest'));
  });
  it('every species carries a public-domain citation', () => {
    for (const life of [cellLife(10, 10, 'coast'), cellLife(50, 50, 'forest'), cellLife(80, 20, 'marsh')])
      for (const s of [...life.trees, ...life.plants, ...life.animals]) expect(s.cite).toMatch(/\(\d{4}\)/);
  });
  it('surveys blank ground deterministically and refuses ground already known', () => {
    const s = threePlaces();
    const known = [...s.places, ...(s.world?.infill ?? [])];
    const cell = surveyCell(55, 45, s.places, known);
    expect(cell).toEqual(surveyCell(55, 45, s.places, known));
    expect(cell?.flora.length).toBeGreaterThan(0);
    const first = s.places[0]!;
    expect(surveyCell(first.x, first.y, s.places, known)).toBeNull();
  });
});

describe('ecological succession', () => {
  it('untended ground climbs the ladder and tended ground is cut back', () => {
    expect(nextStage(0, false)).toBe(1);
    expect(nextStage(SUCCESSION.length - 1, false)).toBe(SUCCESSION.length - 1);
    expect(nextStage(3, true)).toBe(2);
    expect(isTended({ x: 10, y: 10 }, [{ x: 12, y: 10 }], [])).toBe(true);
    expect(isTended({ x: 10, y: 10 }, [{ x: 40, y: 10 }], [])).toBe(false);
  });
  it('grows scrub over untended infill while ground near homes stays tended', () => {
    const infill = [
      { id: 'a', x: 0, y: 0, name: 'Far Plot', terrain: 'plain' as const, description: '', anchors: [], rule: 'field survey', stage: 1 },
      { id: 'b', x: 100, y: 100, name: 'Home Plot', terrain: 'plain' as const, description: '', anchors: [], rule: 'field survey', stage: 3 },
    ];
    const grown = growSuccession(infill, [], [{ x: 100, y: 100 }]);
    expect(grown[0]?.stage).toBe(2);
    expect(grown[0]?.tended).toBe(false);
    expect(grown[1]?.stage).toBe(2);
    expect(grown[1]?.tended).toBe(true);
  });
  it('succession rides the living atlas without moving existing sites', () => {
    let s = threePlaces();
    for (let i = 0; i < 6; i++) s = growLivingAtlas(s);
    const before = s.world!.infill.map(i => i.id);
    s = growLivingAtlas(s);
    expect(s.world!.infill.map(i => i.id).slice(0, before.length)).toEqual(before);
    expect(JSON.parse(JSON.stringify(s)).world.infill).toEqual(s.world!.infill);
  });
});

describe('zoomed-in field survey', () => {
  it('clicking blank ground inscribes a cited, deterministic site once', () => {
    const s = threePlaces();
    const after = surveyCellAt(s, 80, 70);
    const site = after.world!.infill.at(-1)!;
    expect(site.rule).toBe('field survey');
    expect(site.flora?.length).toBeGreaterThan(0);
    expect(after.journal.at(-1)?.heading).toBe(`Surveyed: ${site.name}`);
    expect(surveyCellAt(after, 80, 70).world!.infill.length).toBe(after.world!.infill.length);
    expect(surveyCellAt(s, 500, 500).world!.infill.length).toBe(0);
  });
});
