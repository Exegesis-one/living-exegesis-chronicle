import { describe, expect, it } from 'vitest';
import { CONCEPT_CLUSTERS, culturalFitness, rebindSeed, type LocalReferent, type LocalRelation, type SeedBinding } from '@/lib/concept-clusters';
import { detectPhraseConflict, evaluatePhrase, type PhraseGround, type Utterance } from '@/lib/phrase-regimes';

describe('Alden foundation slice (explicit episodes, not a generational simulator)', () => {
  it('keeps geometry and memory while separating a supported warning, unsupported law and meaningful mourning', () => {
    const cluster = CONCEPT_CLUSTERS.find(c => c.id === 'order-dissolution');
    if (!cluster) throw new Error('Missing order/dissolution cluster');
    const referents: LocalReferent[] = [{ id: 'gate', kind: 'building' }, { id: 'flood', kind: 'event' }, { id: 'bow', kind: 'practice' }, { id: 'disorder', kind: 'concept' }];
    const localRelations: LocalRelation[] = [{ from: 'gate', to: 'flood', kind: 'opposes', sourceId: 'flood-survey' }, { from: 'bow', to: 'disorder', kind: 'opposes', sourceId: 'council-interpretation' }];
    const seed: SeedBinding = { id: 'warning-seed', clusterId: cluster.id, carrierId: 'Alden', roles: { a: 'gate', b: 'flood' }, parentIds: [], eventIds: ['flood-survey'] };
    const prior = JSON.stringify({ seed, localRelations });
    const captured = rebindSeed(cluster, seed, { id: 'bow-seed', carrierId: 'councillor', roles: { a: 'bow', b: 'disorder' }, eventIds: [] }, referents, localRelations);
    expect(captured?.parentIds).toEqual(['warning-seed']);
    const warning: Utterance = { id: 'warning', form: 'White dust, black stone.', speakerId: 'Alden', subjectId: 'gate', claimId: 'gate-failure', intent: 'causal', inferentialRole: 'warning', participatesInReasoning: true, modality: 'probable' };
    const survey: PhraseGround = { id: 'survey', claimId: 'gate-failure', subjectId: 'gate', kind: 'mechanism', stance: 'supports', sourceId: 'flood-survey', provenance: 'recorded' };
    expect(evaluatePhrase(warning, [survey]).verdict).toBe('supported');
    const rhyme = { ...warning, id: 'rhyme', speakerId: 'child', participatesInReasoning: false, inferentialRole: 'fossil' as const };
    expect(evaluatePhrase(rhyme, [survey]).verdict).toBe('not-inferential');
    const law = { ...warning, id: 'law', speakerId: 'councillor', claimId: 'bow-required', intent: 'covenant' as const, modality: 'obligatory' as const };
    // Neither rhyme nor inherited flood record enacts a law.
    expect(evaluatePhrase(law, [survey]).verdict).toBe('unknown');
    const mourning = { ...warning, id: 'mourning', speakerId: 'widow', claimId: 'remember-loss', intent: 'elegiac' as const };
    const loss: PhraseGround = { ...survey, id: 'loss', claimId: mourning.claimId, kind: 'loss', sourceId: 'Seran-death' };
    expect(evaluatePhrase(mourning, [loss]).verdict).toBe('supported');
    expect(detectPhraseConflict(warning, mourning, [survey, loss], { regime: 'causal', exclusive: true, rejectedGroundIds: ['loss'] }).kind).toBe('differend');
    expect(detectPhraseConflict(warning, mourning, [survey, loss]).kind).toBe('plural-registers');
    const fitness = culturalFitness(cluster, { supported: 0, defeated: 0, rhythm: 1, repetition: 1, salience: 1, candidateBindings: captured ? [seed, captured] : [seed], referents, localRelations });
    expect(fitness.inferentialFitness).toBeNull();
    expect(fitness.resonanceFitness).toBe(1);
    expect(fitness.coherentBindings).toBe(2);
    expect(JSON.stringify({ seed, localRelations })).toBe(prior);
  });
});