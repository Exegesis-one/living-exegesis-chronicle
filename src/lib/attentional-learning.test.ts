
import { residentLens, lensQuestion, trainResidents } from './attentional-learning';
describe('symmetric 5W1H attention', () => {
  it('phrases each lens differently from the same practice', () => {
    const qs = (['who','what','when','where','how','why'] as const).map(l => lensQuestion(l, 'Why do we leave salt at the door?'));
    expect(new Set(qs).size).toBe(6);
    expect(qs[0]).toBe('Who first began to leave salt at the door?');
  });
  it('wary residents ask who/what', () => {
    const c = { id: 'x', entries: [], capacities: { scruple: 4, plasticity: -2, cunning: 0 } } as any;
    expect(['who','what']).toContain(residentLens(c, 1));
  });
  it('training without a world is a no-op', () => {
    const s = { characters: [] } as any;
    expect(trainResidents(s)).toBe(s);
  });
});
