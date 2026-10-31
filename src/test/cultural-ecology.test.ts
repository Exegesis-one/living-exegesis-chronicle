import { describe, expect, it } from 'vitest';
import { CONCEPT_CLUSTERS, type LocalReferent, type LocalRelation } from '@/lib/concept-clusters';
import { authorityFitness, type AuthorityProfile } from '@/lib/cultural-authority';
import { assessCulturalRevival, beginCulturalEcology, heldFragments, reconstructCulturalFragment, stepCulturalEcology,
  type CulturalCarrier, type CulturalSeed, type EcologyEnvironment } from '@/lib/cultural-ecology';
import { culturalVoice, interpretiveDrift } from '@/lib/cultural-voice';

const authority: AuthorityProfile = { memoryAuthority: 0.8, elderDeference: 0.8, publicRespect: 1, innovationPrestige: 0.8, precedentWeight: 0.5 };
const standing = { prestige: 0.8, influence: 0.6, permitted: true, listenedTo: 1 };
const axes = ['memory-erasure', 'threshold-sanctuary', 'debt-release', 'builder-decay', 'order-dissolution'];
function fixture(count = 5) {
  const carriers: CulturalCarrier[] = Array.from({ length: 20 }, (_, i) => ({ id: `person-${i}`, bornYear: -65 + i * 3,
    contacts: Array.from({ length: 20 }, (_, j) => `person-${j}`).filter(id => id !== `person-${i}`), receptivity: 1, retention: 0.5, standing }));
  const referents: LocalReferent[] = [];
  const relations: LocalRelation[] = [];
  const seeds: CulturalSeed[] = axes.slice(0, count).map((axis, i) => {
    const cluster = CONCEPT_CLUSTERS.find(c => c.id === axis);
    if (!cluster) throw new Error('Missing seed geometry');
    const a = `local-${i}-a`, b = `local-${i}-b`, event = `record-${i}`;
    referents.push({ id: a, kind: 'building' }, { id: b, kind: 'event' });
    const edge = cluster.relations[0];
    if (!edge) throw new Error('Missing relation');
    relations.push({ from: a, to: b, kind: edge.kind, sourceId: event });
    return { id: `seed-${i}`, cluster, binding: { id: `binding-${i}`, clusterId: cluster.id, carrierId: `person-${i}`, roles: { a, b }, parentIds: [], eventIds: [event] },
      originYear: 0, witnessIds: [`person-${i}`], regime: 'causal', arrow: 'causes', modality: 'probable', medium: 'song', resonance: 1 };
  });
  const env: EcologyEnvironment = { authority, suppressedSeedIds: [], crisis: 0, circulation: 1, referents, relations, rebindings: [], interpretations: [] };
  return { seeds, carriers, env };
}
function simulate(years: number, key = 'Alden') {
  const { seeds, carriers, env } = fixture();
  let state = beginCulturalEcology(0, seeds, carriers, env);
  for (let year = 1; year <= years; year++) state = stepCulturalEcology(state, seeds, carriers,
    { ...env, suppressedSeedIds: year >= 20 && year <= 65 ? ['seed-0'] : [], crisis: year > 65 ? 1 : 0 }, key);
  return { state, seeds, carriers, env };
}

describe('Bundle 2 deterministic cultural ecology', () => {
  it('runs five relational seeds among twenty residents for one hundred active years without changing its inputs', () => {
    const a = simulate(100);
    expect(a.seeds).toHaveLength(5);
    expect(a.carriers).toHaveLength(20);
    expect(a.state.year).toBe(100);
    expect(new Set(heldFragments(a.state).map(f => f.seedId)).size).toBe(5);
    expect(a.state).toEqual(simulate(100).state);
    expect(a.state).not.toEqual(simulate(100, 'different-world').state);
    const original = JSON.stringify(a);
    stepCulturalEcology(a.state, a.seeds, a.carriers, a.env, 'Alden');
    expect(JSON.stringify(a)).toBe(original);
    for (const key of ['world-1', 'world-2', 'world-3', 'world-4', 'world-5']) {
      const run = simulate(100, key);
      expect(run.state).toEqual(simulate(100, key).state);
      expect(new Set(heldFragments(run.state).map(f => f.seedId)).size).toBe(5);
      expect(heldFragments(run.state).some(f => f.reasonStrength < 0.12)).toBe(true);
    }
  });
  it('lets form outlast explanation, retaining archaeology without granting the young eyewitness memory', () => {
    const { state } = simulate(100);
    const forms = heldFragments(state);
    expect(forms.some(f => f.reasonStrength < 0.12 && f.formStrength > 0.35)).toBe(true);
    const inherited = forms.find(f => f.parentId && f.reasonStrength < 0.12);
    if (!inherited) throw new Error('Expected inherited residual');
    const voice = culturalVoice(inherited, 'mythic');
    expect(voice.originStatus).toBe('unknown');
    expect(voice.availableOriginIds).toEqual([]);
    expect(voice.archivalOriginIds).toEqual([`record-${inherited.seedId.split('-')[1]}`]);
    expect(voice.participatesInReasoning).toBe(false);
    expect(forms.filter(f => f.parentId).every(f => f.knowledge !== 'witnessed')).toBe(true);
  });
  it('protects suppressed song in a refugium and allows crisis return without deleting ancestry', () => {
    const { seeds, carriers, env } = fixture(1);
    let state = beginCulturalEcology(0, seeds, carriers, env);
    const hidden = { ...env, suppressedSeedIds: ['seed-0'] };
    for (let i = 0; i < 30; i++) state = stepCulturalEcology(state, seeds, carriers, hidden, 'refuge');
    expect(state.habitats['seed-0']).toBe('refugium');
    // New contacts have not received anything during the isolated interval.
    const newcomers = carriers.map(c => ({ ...c, id: `new-${c.id}`, bornYear: 30, contacts: carriers.map(c => c.id) }));
    for (let i = 0; i < 15; i++) state = stepCulturalEcology(state, seeds, [...carriers, ...newcomers], { ...env, crisis: 1 }, 'refuge');
    expect(state.habitats['seed-0']).toBe('resurgent');
    const returned = heldFragments(state).find(f => f.carrierId.startsWith('new-'));
    expect(returned?.parentId).toBeDefined();
    expect(returned?.originEventIds).toEqual(['record-0']);
    expect(state.fragments.every(f => !f.parentId || state.fragments.some(p => p.id === f.parentId))).toBe(true);
  });
  it('does not infer contact, survival or a hidden regime from a similar form', () => {
    const { seeds, carriers, env } = fixture(1);
    const isolated = carriers.map(c => ({ ...c, contacts: [] }));
    let state = beginCulturalEcology(0, seeds, isolated, env);
    state = stepCulturalEcology(state, seeds, isolated, env, 'isolated');
    expect(state.holdings).toHaveLength(1);
    const dead = isolated.map(c => ({ ...c, diedYear: 2 }));
    state = stepCulturalEcology(state, seeds, dead, { ...env, crisis: 1 }, 'isolated');
    expect(state.habitats['seed-0']).toBe('lost');
    expect(state.holdings).toHaveLength(0);
    expect(state.fragments).toHaveLength(1);
  });
  it('passes fragments through recorded generations without inventing carriers or keeping dead witnesses active', () => {
    const { seeds, env } = fixture(1);
    const generations: CulturalCarrier[] = Array.from({ length: 20 }, (_, i) => ({ id: `person-${i}`, bornYear: i * 15 - 20,
      diedYear: i * 15 + 55, contacts: Array.from({ length: 20 }, (_, j) => `person-${j}`).filter(id => id !== `person-${i}`),
      receptivity: 1, retention: 0.5, standing }));
    let state = beginCulturalEcology(0, seeds, generations, env);
    for (let i = 0; i < 300; i++) state = stepCulturalEcology(state, seeds, generations, env, 'generations');
    const held = heldFragments(state);
    expect(held.length).toBeGreaterThan(0);
    expect(held.every(f => generations.some(c => c.id === f.carrierId && c.bornYear <= 300 && (c.diedYear ?? 0) > 300))).toBe(true);
    expect(held.every(f => f.knowledge !== 'witnessed')).toBe(true);
    expect(state.fragments.every(f => generations.some(c => c.id === f.carrierId && c.bornYear <= f.receivedYear))).toBe(true);
    expect(state.fragments.some(f => f.carrierId === 'person-19' && f.parentId)).toBe(true);
  });
  it('rejects ungrounded seeds and never rebinds through unrelated relations', () => {
    const { seeds, carriers, env } = fixture(1);
    expect(() => beginCulturalEcology(0, seeds, carriers, { ...env, relations: [] })).toThrow('Ungrounded');
    const seed = seeds[0];
    if (!seed) throw new Error('Missing seed');
    expect(() => beginCulturalEcology(0, [{ ...seed, binding: { ...seed.binding, eventIds: [] } }], carriers, env)).toThrow('Ungrounded');
    expect(() => beginCulturalEcology(0, [{ ...seed, binding: { ...seed.binding, eventIds: ['unrelated-record'] } }], carriers, env)).toThrow('Ungrounded');
    let state = beginCulturalEcology(0, seeds, carriers, env);
    const bogus = { ...env, rebindings: carriers.map(c => ({ seedId: seed.id, carrierId: c.id, roles: { a: 'unrecorded', b: 'unrecorded-2' }, sourceIds: ['record-0'], modality: 'necessary' as const })) };
    for (let i = 0; i < 20; i++) state = stepCulturalEcology(state, seeds, carriers, bogus, 'ground');
    expect(heldFragments(state).every(f => f.modality === 'probable' && f.binding.roles['a'] === 'local-0-a')).toBe(true);
  });
  it('selects the same ancestors when equivalent carrier and fragment arrays are reordered', () => {
    const { seeds, carriers, env } = fixture(1);
    let state = beginCulturalEcology(0, seeds, carriers, env);
    for (let i = 0; i < 10; i++) state = stepCulturalEcology(state, seeds, carriers, env, 'ordering');
    const newcomers = carriers.map(c => ({ ...c, id: `new-${c.id}`, contacts: carriers.map(c => c.id) }));
    const a = stepCulturalEcology(state, seeds, [...carriers, ...newcomers], env, 'ordering');
    const b = stepCulturalEcology({ ...state, fragments: [...state.fragments].reverse(), holdings: [...state.holdings].reverse() },
      seeds, [...newcomers, ...carriers].reverse(), env, 'ordering');
    const normalize = (s: typeof state) => heldFragments(s).map(f => [f.id, f.parentId]).sort((a, b) => String(a[0]).localeCompare(String(b[0])));
    expect(normalize(a)).toEqual(normalize(b));
    expect(a.habitats).toEqual(b.habitats);
  });
  it('models mutable elder authority and performative respect without confusing prestige, influence and warrant', () => {
    const respected = authorityFitness(authority, standing, true, false);
    const ignored = authorityFitness({ ...authority, memoryAuthority: 0, elderDeference: 0 }, standing, true, false);
    expect(respected.authorityFitness).toBe(0.8);
    expect(ignored.authorityFitness).toBe(0);
    expect(ignored.publicRespect).toBe(1);
    expect(ignored.performativeDivergence).toBe(1);
    expect(ignored.prestige).toBe(0.8);
    expect(ignored.influence).toBe(0.6);
    expect(authorityFitness(authority, { ...standing, permitted: false }, false, true).authorityFitness).toBe(0);
    expect(authorityFitness({ ...authority, innovationPrestige: 1 }, standing, false, true).authorityFitness).toBe(1);
  });
  it('separates technical intent from poetic reception without fabricating evidence or a différend', () => {
    const { seeds, carriers, env } = fixture(1);
    const fragment = beginCulturalEcology(0, seeds, carriers, env).fragments[0];
    if (!fragment) throw new Error('Missing fragment');
    const insider = culturalVoice(fragment, 'mythic');
    expect(insider.intent).toBe('causal');
    expect(insider.reception).toBe('mythic');
    expect(insider.dislocated).toBe(true);
    expect(insider.originStatus).toBe('remembered');
    expect(culturalVoice(fragment, 'causal').dislocated).toBe(false);
  });
  it('requires participation and adaptation for living revival; exact scripts alone do not restore ecology', () => {
    const input = { practiceSourceIds: ['practice-now'], adaptationSourceIds: [], consequenceSourceIds: [], tacitContinuity: 0, scriptFidelity: 1, rigidity: 1,
      evidence: [{ id: 'practice-now', kind: 'practice' as const, sourceId: 'observed-work' }, { id: 'repair-now', kind: 'adaptation' as const, sourceId: 'observed-repair' }, { id: 'benefit-now', kind: 'consequence' as const, sourceId: 'observed-benefit' }] };
    expect(assessCulturalRevival(input).kind).toBe('taxidermied');
    expect(assessCulturalRevival({ ...input, practiceSourceIds: [] }).kind).toBe('preserved-only');
    const living = assessCulturalRevival({ ...input, scriptFidelity: 0.2, adaptationSourceIds: ['repair-now'], consequenceSourceIds: ['benefit-now'] });
    expect(living.kind).toBe('living');
    expect(living.historicalFidelity).toBe(0.2);
    expect(living.currentValueSourceIds).toEqual(['benefit-now']);
    expect(assessCulturalRevival({ ...input, rigidity: 0.2 }).kind).toBe('uncertain');
    expect(assessCulturalRevival({ ...input, evidence: [] }).kind).toBe('preserved-only');
  });
  it('marks archive reconstruction explicitly, is idempotent and cannot resurrect firsthand reasons', () => {
    const { seeds, carriers, env } = fixture(1);
    let state = beginCulturalEcology(0, seeds, carriers, env);
    const source = state.fragments[0], receiver = carriers[1];
    if (!source || !receiver) throw new Error('Missing recovery inputs');
    expect(reconstructCulturalFragment(state, 'missing', receiver, 'codex')).toBe(state);
    state = reconstructCulturalFragment(state, source.id, receiver, 'codex');
    const recovered = heldFragments(state).find(f => f.carrierId === receiver.id);
    expect(recovered?.continuity).toBe('reconstructed');
    expect(recovered?.knowledge).toBe('form-only');
    expect(recovered?.parentId).toBe(source.id);
    expect(recovered?.originEventIds).toEqual(['record-0']);
    expect(reconstructCulturalFragment(state, source.id, receiver, 'codex')).toBe(state);
  });
  it('runs Alden’s thread over three hundred years with grounded modal/arrow drift and no automatic enactment', () => {
    const { seeds, carriers, env } = fixture(1);
    const seed = seeds[0];
    if (!seed) throw new Error('Missing Alden seed');
    const edge = seed.cluster.relations[0];
    if (!edge) throw new Error('Missing edge');
    const nextEnv: EcologyEnvironment = { ...env, referents: [...env.referents, { id: 'bow', kind: 'practice' }, { id: 'erasure', kind: 'concept' }],
      relations: [...env.relations, { from: 'bow', to: 'erasure', kind: edge.kind, sourceId: 'council-interpretation' }],
      rebindings: carriers.filter(c => c.id !== seed.binding.carrierId).map(c => ({ seedId: seed.id, carrierId: c.id, roles: { a: 'bow', b: 'erasure' },
        sourceIds: ['council-interpretation'], arrow: 'legitimates', regime: 'covenant', modality: 'obligatory', medium: 'custom' })),
      interpretations: carriers.map(c => ({ sourceId: 'council-interpretation', carrierId: c.id, roles: { a: 'bow', b: 'erasure' }, arrow: 'legitimates', regime: 'covenant', modality: 'obligatory' })) };
    let state = beginCulturalEcology(0, seeds, carriers, nextEnv);
    const first = state.fragments[0];
    if (!first) throw new Error('Missing ancestor');
    for (let i = 0; i < 300; i++) state = stepCulturalEcology(state, seeds, carriers, nextEnv, 'Alden-300');
    expect(state.year).toBe(300);
    const rebound = state.fragments.find(f => f.binding.roles['a'] === 'bow');
    if (!rebound) throw new Error('Missing grounded rebinding');
    expect(interpretiveDrift(first, rebound)).toEqual({ arrowChanged: true, modalityChanged: true, regimeChanged: true, referentsChanged: true });
    expect(rebound.binding.eventIds).toEqual([]);
    expect(rebound.relationSourceIds).toEqual(['council-interpretation']);
    expect(rebound.medium).toBe('custom');
    expect(rebound.originEventIds).toEqual(['record-0']);
    expect(state.fragments.every(f => f.originEventIds.every(id => id === 'record-0'))).toBe(true);
    expect(heldFragments(state).every(f => f.reasonStrength < 0.12)).toBe(true);
  });
});