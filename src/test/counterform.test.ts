import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { ensureKnowledge, type CounterformReplicator } from '@/lib/replicators';
import { growCounterforms, stageOf, excavate, livingMeaning, reasonKeepers, HABIT_AGE, RITE_AGE } from '@/lib/counterform';

const citation = { text: 'We record what the hands have tested.', cite: 'folio 1 ¶1 s.1', note: '' };
function world(people = 4, tick = 48): AmnesiacState {
  const chars: CharacterCard[] = Array.from({ length: people }, (_, i) => ({ id: `p${i}`, communityId: 'g', entries: [{ section: 'Basics', field: 'Name', value: `P${i}`, points: null, citation, chapter: 1 }, { section: 'Basics', field: 'Occupation', value: 'Smith', points: null, citation, chapter: 1 }] } as unknown as CharacterCard));
  const s = { ...emptyAmnesiac(), characters: chars, world: { ticks: tick, infill: [{ id: 'site', name: 'Home', x: 20, y: 20, terrain: 'plain', description: 'stone', anchors: [], rule: 'infill' }], communities: [{ id: 'g', name: 'Limestone Edge', siteId: 'site', residents: chars.map(c => c.id), customs: [] }],
    events: [{ id: 'net', year: 4, tick: 40, kind: 'raid', text: 'Raiders netted P1 at the limestone border until dawn', motifs: [], citation, settlementId: 'g', witnesses: ['p1', 'p2'] }] } } as unknown as AmnesiacState;
  return ensureKnowledge(s);
}
const forms = (s: AmnesiacState) => (s.world?.knowledge?.nodes ?? []).filter((n): n is CounterformReplicator => n.domain === 'counterform');
const at = (s: AmnesiacState, ticks: number) => ({ ...s, world: { ...s.world!, ticks } });
const kill = (s: AmnesiacState, ids: string[]) => ({ ...s, characters: s.characters.map(c => ids.includes(c.id) ? { ...c, diedAt: 1 } : c) });

describe('counterforms', () => {
  it('a recorded wound in a small community becomes a grief counterform authored by its sufferer', () => {
    const s = growCounterforms(world()); const [n] = forms(s);
    expect(n?.payload.species).toBe('grief'); expect(n?.payload.incidentEventId).toBe('net');
    expect(['p1', 'p2']).toContain(n?.contributorId);
    expect(forms(growCounterforms(s))).toHaveLength(1);
  });
  it('off-cadence ticks author nothing', () => { expect(forms(growCounterforms(world(4, 50)))).toHaveLength(0); });
  it('the form outlives its reason: habit while remembered, tradition then rite once witnesses die', () => {
    const s = growCounterforms(world()); const n = forms(s)[0]!;
    expect(stageOf(s, n)).toBe('counterform');
    expect(stageOf(at(s, 48 + HABIT_AGE), n)).toBe('habit');
    const gone = kill(at(s, 48 + HABIT_AGE), ['p1', 'p2']);
    expect(stageOf(gone, n)).toBe('tradition');
    const late = at(gone, 48 + RITE_AGE);
    expect(stageOf(late, n)).toBe('rite');
    // The settlement's own name may appear through its myth; the wound itself (the border netting) must not.
    expect(livingMeaning(late, n)).not.toMatch(/limestone border|netted|raid/i);
    expect(excavate(late, n).some(l => l.text.includes('limestone border'))).toBe(true);
  });
  it('a reasonless form younger than 96 ticks is still a counterform, not an instant tradition', () => {
    const s = growCounterforms(world()); const n = forms(s)[0]!;
    expect(stageOf(kill(at(s, 48 + 2), ['p1', 'p2']), n)).toBe('counterform');
    expect(stageOf(kill(at(s, 48 + HABIT_AGE - 1), ['p1', 'p2']), n)).toBe('counterform');
  });
  it('living witnesses aged 55 or more no longer keep the reason', () => {
    const s = growCounterforms(world()); const n = forms(s)[0]!;
    const old = at({ ...s, characters: s.characters.map(c => ['p1', 'p2'].includes(c.id) ? { ...c, kin: { lineage: 'x', generation: 0, sex: 'm', bornYear: -100 } } as CharacterCard : c) }, 48 + HABIT_AGE);
    expect(reasonKeepers(old, n)).toHaveLength(0);
    expect(stageOf(old, n)).toBe('tradition');
  });
  it('a prestige counterform mocks a widely held replicator and lowers its prestige once', () => {
    let s = world(9);
    s = { ...s, world: { ...s.world!, events: [] } };
    const target = { id: 'law', familyId: 'law', domain: 'precedent', origin: { kind: 'custom', communityId: 'g', index: 0 }, originPersonId: 'p0', contributorId: 'p0', communityId: 'g', parentIds: [], tick: 0, generation: 0, fidelity: 1, prestige: 0.6, salience: 0.5, payload: { eventId: 'x', scope: 'settlement', force: 'obligation' } } as import('@/lib/replicators').CulturalReplicator;
    s = { ...s, world: { ...s.world!, knowledge: { ...s.world!.knowledge!, nodes: [...s.world!.knowledge!.nodes, target] } }, characters: s.characters.map((c, i) => i < 5 ? { ...c, cultural: { positions: { law: { attention: 1, adoption: 0.9, rejection: 0, tick: 0 } } } } : c) };
    const out = growCounterforms(s); const n = forms(out)[0]!;
    expect(n.payload.species).toBe('prestige'); expect(n.parentIds).toEqual(['law']);
    const after = out.world!.knowledge!.nodes.find(x => x.id === 'law')!;
    expect(after.prestige).toBeCloseTo(0.6 - n.payload.prestigeDrag, 3);
    expect(forms(growCounterforms(at(out, 96))).filter(f => f.payload.targetNodeId === 'law')).toHaveLength(1);
  });
});
