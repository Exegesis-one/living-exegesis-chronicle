import { describe, expect, it } from 'vitest';
import { advanceLivingAtlas, applyRoll, chartPlace, emptyAmnesiac, foundFrontier, LAND_BUILDING_CAP, landCapacity, rollDice, type AmnesiacState, type SettlementBuilding } from '../lib/amnesiac';
import { nextInfill, surveyBorder, withinSurvey } from '../lib/atlas';
import { askOwnQuestion, openDispute, PLAYER_ID, resolveDispute, settleAmongNeighbours } from '../lib/dispute';
import { ledgerOf } from '../lib/events';

function land() {
  let s = emptyAmnesiac();
  for (let i = 0; i < 3; i++) s = chartPlace(applyRoll(s, rollDice(() => 0)), `Field ${i}`, 'region', 'Open ground under a wide sky.');
  return s;
}
const grown = advanceLivingAtlas(land(), 5_000 * 120);
function withQuestion(s: AmnesiacState) {
  const asker = s.characters.find(c => c.questions?.length && c.communityId);
  if (!asker?.questions?.[0]) throw new Error('No question grew');
  return { asker, q: asker.questions[0] };
}
const filled = (s: AmnesiacState, n: number): AmnesiacState => {
  const g = s.world!.communities[0]!;
  const dummy = (i: number): SettlementBuilding => ({ id: `x${i}`, communityId: g.id, builderId: g.residents[0]!, name: `B${i}`, kind: 'shelter', description: '', citation: { text: '', cite: '', note: '' }, x: 0, y: 0, progress: 3, startedTick: 0, completedTick: 0, chapter: 1 });
  return { ...s, world: { ...s.world!, buildings: Array.from({ length: n }, (_, i) => dummy(i)) } };
};

describe('disputes', () => {
  it('gives at most one interjecting neighbour, never the asker', () => {
    const { asker, q } = withQuestion(grown);
    const d = openDispute(grown, asker.id, q.id)!;
    expect(d.interjectorId).not.toBe(asker.id);
    expect(d.options.length).toBeLessThanOrEqual(3);
  });
  it('a ruling removes the question once, and the loser remembers the grievance', () => {
    const { asker, q } = withQuestion(grown);
    const d = openDispute(grown, asker.id, q.id)!;
    const { state } = resolveDispute(grown, d, 'interjector');
    const after = state.characters.find(c => c.id === asker.id)!;
    expect(after.questions?.some(x => x.id === q.id)).toBe(false);
    expect(after.bonds?.[PLAYER_ID]).toBe(-1);
    expect(after.recollections?.at(-1)?.stance).toBe('denied');
    if (d.interjectorId) expect(state.characters.find(c => c.id === d.interjectorId)?.bonds?.[PLAYER_ID]).toBe(1);
    expect(resolveDispute(state, d, 'asker').state).toBe(state);
  });
  it('neighbours settle questions themselves with a recorded ruling', () => {
    const { asker, q } = withQuestion(grown);
    const s = settleAmongNeighbours(grown, asker.id, q.id);
    const episode = ledgerOf(s).find(e => e.arbitration?.questionId === q.id && e.arbitration.outcome !== 'appointment');
    expect(['informal', 'self-help', 'formal']).toContain(episode?.arbitration?.outcome);
    expect(s.characters.find(c => c.id === asker.id)?.questions?.some(x => x.id === q.id)).toBe(false);
  });
  it('the player may ask their own question and the resident remembers it', () => {
    const { asker } = withQuestion(grown);
    const r = askOwnQuestion(grown, asker.id, 'Why does this matter?');
    expect(r.state.characters.find(c => c.id === asker.id)?.recollections?.at(-1)?.conversation?.asked).toBe('Why does this matter?');
    expect(r.state.characters.find(c => c.id === asker.id)?.recollections?.at(-1)?.stance).toBe('asked');
  });
});

describe('land capacity and frontiers', () => {
  it('stops building in the first land at 80 buildings', () => {
    expect(LAND_BUILDING_CAP).toBe(80);
    const cap = landCapacity(grown);
    expect(cap % 80).toBe(0);
    const full = filled(grown, cap);
    const later = advanceLivingAtlas(full, 5_000 * 5);
    expect(later.world!.buildings!.length).toBeLessThanOrEqual(landCapacity(later));
    if (landCapacity(later) === cap) expect(later.world!.buildings!.length).toBeLessThanOrEqual(cap);
  });
  it('a pioneer founds a new land outside the old border and capacity grows', () => {
    const s = foundFrontier(grown);
    const border = surveyBorder(grown.places);
    const place = s.places.at(-1)!;
    expect(s.places.length).toBe(grown.places.length + 1);
    expect(withinSurvey(place, border)).toBe(false);
    expect(place.founder).toBeTruthy();
    expect(s.characters.find(c => c.id === place.founder)?.communityId).toBe(s.world!.communities.at(-1)!.id);
    expect(landCapacity(s)).toBe(landCapacity(grown) + 80);
  });
});

describe('ground diversity', () => {
  it('open ground produces more than two kinds of feature, some with wildlife', () => {
    const s = land();
    const infill: ReturnType<typeof nextInfill>[] = [];
    for (let i = 0; i < 30; i++) { const n = nextInfill(s.places, infill.filter(Boolean) as never); if (n) infill.push(n); }
    const names = new Set(infill.map(p => p?.name));
    expect(names.size).toBeGreaterThan(4);
    expect(new Set(infill.map(p => p?.terrain)).size).toBeGreaterThan(2);
    expect(infill.some(p => p?.fauna)).toBe(true);
  });
});
