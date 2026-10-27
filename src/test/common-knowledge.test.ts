import { describe, expect, it } from 'vitest';
import { categoryOf, conceptsIn, conceptsMentioned, knownConcepts, ontology } from '../lib/ontology';
import { advanceLivingAtlas, applyRoll, chartPlace, DEPENDENTS, emptyAmnesiac, rollDice } from '../lib/amnesiac';
import { answerDialogue } from '../lib/dialogue';
import { atlasRoads } from '../lib/atlas';

function frontier() {
  let s = emptyAmnesiac();
  for (let i = 0; i < 3; i++) s = chartPlace(applyRoll(s, rollDice(() => 0)), `Hill ${i}`, 'region', 'A wooded hillside above a tidal shore.');
  return s;
}

describe('common knowledge ontology', () => {
  it('extracts categories from the books with citations', () => {
    expect(categoryOf('shirts')).toBe('clothing');
    expect(categoryOf('hammer')).toBe('tools');
    expect(categoryOf('oak')).toBe('trees');
    expect(conceptsIn('clothing')).toContain('cloak');
    expect([...ontology().values()].some(c => c.source === 'literary' && c.attested > 0 && c.cite)).toBe(true);
  });
  it('a net mender knows nets, boats, fish and rope; a bailiff knows deeds and boundaries', () => {
    expect(knownConcepts('Net mender', 'coast')).toEqual(expect.arrayContaining(['net', 'boat', 'fish', 'rope']));
    expect(knownConcepts('Bailiff', 'plain')).toEqual(expect.arrayContaining(['tax', 'boundary', 'deed', 'storehouse']));
  });
  it('recognises the shirt in "Do you have a shirt?"', () => {
    expect(conceptsMentioned('Do you have a shirt?')[0]).toEqual({ word: 'shirt', category: 'clothing' });
  });
  it('residents answer everyday objects from lived experience, never "I don\'t understand"', () => {
    const s = advanceLivingAtlas(frontier(), 15_000), c = s.characters[0]!;
    for (const q of ['Do you have a shirt?', 'any hammer?', 'how is the weather', 'do you have a mother', 'seen any wolves', 'is there a church']) {
      const r = answerDialogue(s, c, q, 'lore');
      expect(r.intent).toBe(/weather/.test(q) ? 'wellbeing' : 'common');
      expect(r.body).not.toMatch(/understand/i);
    }
  });
});

describe('causal settlements', () => {
  it('a chapel needs a rectory and a farmstead needs a barn', () => {
    expect(DEPENDENTS['chapel']!.map(d => d[0])).toContain('rectory');
    expect(DEPENDENTS['farmstead']!.map(d => d[0])).toContain('barn');
  });
  it('outbuildings follow their finished parent', () => {
    const s = advanceLivingAtlas(frontier(), 200_000);
    const outs = (s.world?.buildings ?? []).filter(b => b.kind === 'outbuilding');
    expect(outs.length).toBeGreaterThan(0);
    for (const o of outs) { const parent = s.world!.buildings!.find(b => b.id === o.parentId); expect(parent?.completedTick).toBeDefined(); expect(parent!.startedTick).toBeLessThan(o.startedTick); }
  });
  it('roads connect every node', () => {
    const nodes = [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 10, y: 0 }, { id: 'c', x: 5, y: 9 }, { id: 'd', x: 30, y: 4 }];
    expect(atlasRoads(nodes)).toHaveLength(3);
  });
});
