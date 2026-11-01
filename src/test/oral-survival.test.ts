import { describe, expect, it } from 'vitest';
import { oralFixture } from './oral-traditions.test';
import { ensureKnowledge, type EtiologyReplicator } from '@/lib/replicators';
import { performOral, growTransmission, mutationPressure } from '@/lib/transmission';
import { planOralPerformance } from '@/lib/oral-performance';
import { acquireMnemonics, choralReinforcement, type PerformanceContext } from '@/lib/oral-mnemonics';
import { driftOral, realizeOral, type OralGeometry } from '@/lib/oral-atoms';
import { buildCompendiumEntry } from '@/lib/compendium';
import { encodeBook, decodeBook } from '@/lib/book-save';
import type { AmnesiacState } from '@/lib/amnesiac';
function fixture() {
  const s = ensureKnowledge(oralFixture());
  s.characters = s.characters.map(c => c.id === 'child' ? { ...c, kin: { ...c.kin, lineage: 'keeper', generation: 1, sex: 'f', bornYear: 0, parents: ['keeper'] } } : c);
  return s;
}
function account(s: AmnesiacState): EtiologyReplicator {
  const n = s.world?.knowledge?.nodes.find(n => n.domain === 'etiology');
  if (n?.domain !== 'etiology') throw Error('account'); return n;
}
const context: PerformanceContext = { id: 'p', kind: 'nursery', tick: 120, sourceId: 'keeper', audienceIds: ['keeper', 'child'], singerIds: ['keeper'], audienceCount: 2, participationRate: 0.5, emotionalIntensity: 0.9, groundId: 'kin:keeper' };
describe('oral survival and error correction', () => {
  it('recorded coercion can seed oral geometry without anonymous or invented witnesses', () => {
    const s = oralFixture(); if (!s.world?.events?.[0]) throw Error('event');
    s.world.events = [{ ...s.world.events[0], kind: 'crime' }];
    const next = ensureKnowledge(s), n = account(next);
    expect(n.payload.oral?.clusterId).toBe('authority-conscience'); expect(n.payload.oral?.atoms[0]?.sourceId).toBe('flood1');
    expect(next.characters[1]?.oralReceipts).toBeUndefined(); expect(next.world?.events).toEqual(s.world.events);
  });
  it('ranks nursery then work then mourning then festival under equal conditions', () => {
    const values = (['nursery', 'work', 'mourning', 'festival'] as const).map(kind => choralReinforcement({ ...context, kind }));
    expect(values[0]).toBeGreaterThan(values[1] ?? 0); expect(values[1]).toBeGreaterThan(values[2] ?? 0); expect(values[2]).toBeGreaterThan(values[3] ?? 0);
  });
  it('thirty participating voices reinforce more than one voice without becoming infallible', () => {
    const one = choralReinforcement({ ...context, audienceCount: 1, participationRate: 1 });
    const thirty = choralReinforcement({ ...context, audienceCount: 30, participationRate: 1 });
    expect(thirty).toBeGreaterThan(one); expect(thirty).toBeLessThan(1);
  });
  it('does not certify rhyme or alliteration where no matching sounds exist', () => {
    const shell = acquireMnemonics('Threshold rests on sanctuary; threshold rests on sanctuary.', context);
    expect(shell.constraints.some(c => c.type === 'rhyme')).toBe(false); expect(shell.constraints.some(c => c.type === 'alliteration')).toBe(false);
    const matching = acquireMnemonics('Cold clear clouds bring light; far fire finds night.', context);
    expect(matching.constraints.some(c => c.type === 'rhyme')).toBe(true); expect(matching.constraints.some(c => c.type === 'alliteration')).toBe(true);
  });
  it('eligible kin have no hearing until the performance executes; unrelated neighbours are excluded', () => {
    const s = fixture(), keeper = s.characters[0]; if (!keeper) throw Error('keeper');
    expect(planOralPerformance(s, keeper, account(s), 'nursery')?.context.audienceIds).toEqual(['keeper', 'child']);
    expect(s.characters[1]?.oralReceipts).toBeUndefined();
    const next = performOral(s, 'keeper', account(s).id, 'nursery');
    expect(next.characters[1]?.oralReceipts?.[0]?.performance).toMatchObject({ audienceCount: 2, singerIds: ['keeper'], kind: 'nursery' });
    expect(next.characters[2]?.oralReceipts).toBeUndefined(); expect(next.world?.events).toEqual(s.world?.events);
  });
  it('dead or unborn performers cannot create hearings', () => {
    for (const change of [{ diedAt: 100 }, { kin: { lineage: 'k', generation: 1, sex: 'f' as const, bornYear: 15 } }]) {
      const s = fixture(); s.characters = s.characters.map(c => c.id === 'keeper' ? { ...c, ...change } : c);
      expect(performOral(s, 'keeper', account(s).id, 'nursery')).toBe(s);
    }
  });
  it('work requires recent actual work and at least two pre-existing singers', () => {
    const s = fixture(), n = account(s), keeper = s.characters[0]; if (!keeper) throw Error('keeper');
    expect(planOralPerformance(s, keeper, n, 'work')).toBeUndefined();
    s.characters = s.characters.map(c => ({ ...c, life: { drive: 'mastery', food: 5, morale: 5, stores: {}, log: [{ tick: 120, kind: 'craft', text: 'Worked wood' }] }, cultural: { positions: { [n.id]: { adoption: 0.8, attention: 0.8, rejection: 0, tick: 120 } } } }));
    const next = performOral(s, 'keeper', n.id, 'work');
    expect(next.characters[1]?.oralReceipts?.[0]?.performance).toMatchObject({ audienceCount: 3, participationRate: 1, kind: 'work' });
    expect(next.characters[0]?.oralReceipts?.[0]?.fromId).not.toBe('keeper');
  });
  it('mourning requires recorded death, not an elegiac label alone', () => {
    const s = fixture(), n = account(s), keeper = s.characters[0]; if (!keeper || !n.payload.oral) throw Error('fixture');
    expect(planOralPerformance(s, keeper, { ...n, payload: { ...n.payload, oral: { ...n.payload.oral, regime: 'elegiac' } } }, 'mourning')).toBeUndefined();
  });
  it('festival cannot be inferred from co-residence', () => { const s = fixture(), keeper = s.characters[0]; if (!keeper) throw Error('keeper'); expect(planOralPerformance(s, keeper, account(s), 'festival')).toBeUndefined(); });
  it('obsolete sound survives 300 years of descent while explanation dies', () => {
    const s = performOral(fixture(), 'keeper', account(fixture()).id, 'nursery');
    const receipt = s.characters[1]?.oralReceipts?.[0]; if (!receipt) throw Error('receipt');
    let g = receipt.geometry; for (let year = 0; year < 300; year += 25) g = driftOral(g, `ancestor-${year}`, 'flood1');
    expect(g.explanation).toBe(0); expect(g.detail).toBe(0); expect(realizeOral(g)).toBe(receipt.words); expect(g.relations).toEqual(receipt.geometry.relations); expect(g.atoms[0]?.sourceId).toBe('flood1');
    const plain = { ...receipt.geometry, mnemonic: undefined };
    let faded: OralGeometry = plain; for (let i = 0; i < 12; i++) faded = driftOral(faded, `p${i}`, 'flood1');
    expect(realizeOral(faded)).not.toBe(receipt.words);
  });
  it('strong mnemonic shells reduce copy error without preserving historical certainty', () => {
    const s = fixture(), n = account(s), c = s.characters[1]; if (!n.payload.oral || !c) throw Error('fixture');
    const protectedNode = { ...n, payload: { ...n.payload, oral: { ...n.payload.oral, mnemonic: acquireMnemonics(realizeOral(n.payload.oral), context) } } };
    expect(mutationPressure(protectedNode, c)).toBeLessThan(mutationPressure(n, c));
    expect(driftOral(protectedNode.payload.oral, n.id, 'flood1').explanation).toBeCloseTo(0.65);
  });
  it('repeated performance is bounded and cannot rewrite the first childhood hearing', () => {
    const s = performOral(fixture(), 'keeper', account(fixture()).id, 'nursery'), first = s.characters[1]?.oralReceipts?.[0]; if (!first || !s.world) throw Error('receipt');
    expect(performOral(s, 'keeper', account(s).id, 'nursery')).toBe(s);
    const next = performOral({ ...s, world: { ...s.world, ticks: 124 } }, 'keeper', first.nodeId, 'nursery');
    const later = next.characters[1]?.oralReceipts?.find(r => r.id === first.id);
    expect(later?.reinforcement?.repetitions).toBe(2); expect(later?.words).toBe(first.words); expect(later?.age).toBe(11); expect(later?.tick).toBe(120);
  });
  it('active cadence wires nursery, and durable reload retains performance without granting origin knowledge', () => {
    const s = growTransmission(fixture()), loaded = decodeBook(encodeBook(s));
    const c = loaded.characters.find(c => c.id === 'child'), r = c?.oralReceipts?.find(r => r.performance?.kind === 'nursery'); if (!c || !r) throw Error('hearing');
    expect(r.performance?.audienceCount).toBe(2); expect(buildCompendiumEntry(loaded, c, r.nodeId, r.words).layers.some(l => l.text.includes('Water covered'))).toBe(false);
    expect(buildCompendiumEntry(loaded, c, r.nodeId, r.words).layers.some(l => l.provenance.includes('Actual performance'))).toBe(true);
    expect(growTransmission(loaded)).toBe(loaded);
  });
});