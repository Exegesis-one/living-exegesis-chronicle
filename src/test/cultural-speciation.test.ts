import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { ensureKnowledge, type CulturalReplicator, type DoctrineReplicator } from '@/lib/replicators';
import { mutateReplicator, copyFidelity } from '@/lib/transmission';
import { hardenEtiologies, speciateTrade, doctrineRetention, DOCTRINE_AGE } from '@/lib/cultural-speciation';
import { nicheOf, speciatedTrades } from '@/lib/niche';

const citation = { text: 'Sound stock makes sound work.', cite: 'folio 1 ¶1 s.1', note: 'Recorded work' };
const person = (id: string, trade: string, community = 'g'): CharacterCard => ({ id, communityId: community, entries: [{ section: 'Basics', field: 'Name', value: id, points: null, citation, chapter: 1 }, { section: 'Basics', field: 'Occupation', value: trade, points: null, citation, chapter: 1 }], capacities: { plasticity: 1 }, life: { drive: 'mastery', food: 4, morale: 3, coins: 2, stores: { stone: 2 }, log: [] } });
function world(people: CharacterCard[], extra: Partial<NonNullable<AmnesiacState['world']>['communities'][number]> = {}): AmnesiacState {
  return { ...emptyAmnesiac(), characters: people, world: { ticks: 4, infill: [], communities: [{ id: 'g', name: 'Commons', siteId: 'site', residents: people.filter(p => p.communityId === 'g').map(p => p.id), customs: [{ text: 'Gather at the first harvest.', citation }], visits: 0, ...extra }, { id: 'h', name: 'Far Reach', siteId: 'site2', residents: people.filter(p => p.communityId === 'h').map(p => p.id), customs: [], visits: 0 }], buildings: [],
    events: [{ id: 'flood', kind: 'flood', year: 1, text: 'water covered the lower field', citation, motifs: ['water'], witnesses: ['A'], settlementId: 'g' }] } } as AmnesiacState;
}
const hold = (c: CharacterCard, n: CulturalReplicator, adoption = 0.7): CharacterCard => ({ ...c, cultural: { positions: { ...c.cultural?.positions, [n.id]: { attention: 0.5, adoption, rejection: 0, tick: 4 } }, horizonVersion: 1 } });
const node = (s: AmnesiacState, domain: string) => s.world!.knowledge!.nodes.find(n => n.domain === domain)!;

/** Witness A holds the flood account; later B, C and D hold it after A is gone. */
function agedAccount(holders: string[], witnessDead = true): AmnesiacState {
  let s = ensureKnowledge(world([person('A', 'Weaver'), person('B', 'Weaver'), person('C', 'Fisher'), person('D', 'Herder')]));
  const account = node(s, 'etiology');
  s = { ...s, world: { ...s.world!, ticks: 4 + DOCTRINE_AGE }, characters: s.characters.map(c => c.id === 'A' && witnessDead ? { ...c, diedAt: 50 } : holders.includes(c.id) ? hold(c, account) : c) };
  return s;
}

describe('cross-domain causal channels', () => {
  it('a long-held account hardens into doctrine only after its last witness is gone and three residents hold it', () => {
    const s = hardenEtiologies(agedAccount(['B', 'C', 'D']));
    const doctrine = s.world!.knowledge!.nodes.find((n): n is DoctrineReplicator => n.domain === 'doctrine');
    expect(doctrine?.parentIds).toEqual([node(s, 'etiology').id]);
    expect(doctrine?.payload.claim).toContain('flood');
    expect(s.world!.knowledge!.nodes.some(n => n.id === doctrine?.payload.lexiconFamilyId && n.domain === 'lexicon')).toBe(true);
    expect(hardenEtiologies(agedAccount(['B', 'C', 'D'], false)).world!.knowledge!.nodes.some(n => n.domain === 'doctrine')).toBe(false);
    expect(hardenEtiologies(agedAccount(['B', 'C'])).world!.knowledge!.nodes.some(n => n.domain === 'doctrine')).toBe(false);
  });
  it('a dyer-weaver becomes a colour theorist only when holding a doctrine and an ornament style', () => {
    let s = hardenEtiologies(agedAccount(['B', 'C', 'D']));
    const doctrine = node(s, 'doctrine');
    const style: CulturalReplicator = { ...doctrine, id: 'style-1', familyId: 'style-1', parentIds: [], domain: 'style', payload: { motifId: 'timber-dome', elaboration: 0.5 } };
    s = { ...s, world: { ...s.world!, knowledge: { ...s.world!.knowledge!, nodes: [...s.world!.knowledge!.nodes, style] } } };
    const weaver = s.characters.find(c => c.id === 'B')!;
    expect(speciateTrade(s, hold(hold(weaver, style), doctrine), 'weaver', 0)).toBe('colour theorist');
    expect(speciateTrade(s, { ...weaver, cultural: { positions: {}, horizonVersion: 1 } }, 'weaver', 0)).toBeUndefined();
  });
  it('a smith buds a locksmith under resentment of 3, and a herder a tanner once six pelts are stored', () => {
    const smith = person('S', 'Smith');
    expect(speciateTrade(world([smith], { resentment: 3 }), smith, 'smith', 0)).toBe('locksmith');
    expect(speciateTrade(world([smith], { resentment: 2 }), smith, 'smith', 0)).toBeUndefined();
    const herder = { ...person('H', 'Herder'), life: { drive: 'mastery', food: 4, morale: 3, coins: 0, stores: { pelt: 6 }, log: [] } } as CharacterCard;
    expect(speciateTrade(world([herder]), herder, 'herder', 0)).toBe('tanner');
  });
  it('the words of a doctrine drifting by two steps lowers per-copy retention from 0.97 to 0.93', () => {
    const s = hardenEtiologies(agedAccount(['B', 'C', 'D']));
    const doctrine = node(s, 'doctrine') as DoctrineReplicator;
    expect(doctrineRetention(s, doctrine)).toBe(0.97);
    const drifted = { ...s, world: { ...s.world!, knowledge: { ...s.world!.knowledge!, nodes: s.world!.knowledge!.nodes.map(n => n.domain === 'lexicon' && n.id === doctrine.payload.lexiconFamilyId ? { ...n, payload: { ...n.payload, drift: 2 } } : n) } } } as AmnesiacState;
    expect(doctrineRetention(drifted, doctrine)).toBeCloseTo(0.93);
    expect(copyFidelity(doctrine, drifted)).toBeCloseTo(0.93);
  });
  it('a budded trade held by a resident becomes a trade newcomers can take up', () => {
    let s = ensureKnowledge(world([{ ...person('S', 'Smith') }], { resentment: 3 }));
    const technique = node(s, 'technique');
    let child: CulturalReplicator | undefined;
    for (let t = 0; t < 30 && !(child?.domain === 'technique' && child.payload.trade !== 'smith'); t++) child = mutateReplicator(technique, s.characters[0]!, t, s);
    expect(child?.domain === 'technique' && child.payload.trade).toBe('locksmith');
    s = { ...s, world: { ...s.world!, knowledge: { ...s.world!.knowledge!, nodes: [...s.world!.knowledge!.nodes, child!] } }, characters: s.characters.map(c => hold(c, child!)) };
    expect(speciatedTrades(s, s.world!.communities[0]!)).toEqual(['locksmith']);
    expect(nicheOf('Locksmith')?.building).toBe('lock shop');
  });
  it('a building form carried into another settlement crosses with local ways', () => {
    const s = ensureKnowledge(world([person('A', 'Mason'), person('F', 'Mason', 'h')]));
    const form = { ...node(s, 'technique'), id: 'arch', familyId: 'arch', domain: 'architecture', payload: { buildingId: 'b', adaptation: 'original', communal: false } } as CulturalReplicator;
    const out = mutateReplicator(form, s.characters.find(c => c.id === 'F')!, 9, s);
    expect(out.domain === 'architecture' && out.payload.adaptation).toBe('hybrid');
    expect(out.domain === 'architecture' && out.payload.hybridOf).toBe('g');
  });
});
