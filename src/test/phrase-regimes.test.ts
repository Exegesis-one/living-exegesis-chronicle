import { describe, expect, it } from 'vitest';
import { PHRASE_REGIMES, detectPhraseConflict, evaluatePhrase, phraseMatch, type PhraseGround, type PhraseRegime, type Utterance } from '@/lib/phrase-regimes';

const phrase: Utterance = { id: 'warning', form: 'The river remembers.', speakerId: 'engineer', subjectId: 'gate', claimId: 'gate-shear', intent: 'causal', inferentialRole: 'warning', participatesInReasoning: true, modality: 'probable' };
const ground: PhraseGround = { id: 'survey', claimId: 'gate-shear', subjectId: 'gate', kind: 'mechanism', stance: 'supports', sourceId: 'survey-record', provenance: 'recorded' };

describe('phrase regimes', () => {
  it('defines the six agreed standards of judgment', () => {
    expect(Object.keys(PHRASE_REGIMES).sort()).toEqual(['causal', 'civic', 'covenant', 'elegiac', 'exchange', 'mythic']);
  });
  it.each(Object.keys(PHRASE_REGIMES) as PhraseRegime[])('%s accepts its own grounds and defeaters', regime => {
    const rules = PHRASE_REGIMES[regime];
    const supportingKind = rules.grounds[0], defeatingKind = rules.defeaters[0];
    if (!supportingKind || !defeatingKind) throw new Error(`Empty standards for ${regime}`);
    const supporting = { ...ground, kind: supportingKind };
    const defeating = { ...ground, id: 'defeat', kind: defeatingKind, stance: 'defeats' as const };
    expect(evaluatePhrase({ ...phrase, intent: regime }, [supporting]).verdict).toBe('supported');
    expect(evaluatePhrase({ ...phrase, intent: regime }, [defeating]).verdict).toBe('defeated');
    expect(evaluatePhrase({ ...phrase, intent: regime }, [supporting, defeating]).verdict).toBe('contested');
  });
  it('matches intention before wording; a warning heard as poetry remains a warning', () => {
    expect(phraseMatch({ ...phrase, reception: 'elegiac' }, 'causal')).toBe(true);
    expect(phraseMatch({ ...phrase, reception: 'elegiac' }, 'elegiac')).toBe(false);
  });
  it('does not turn a rhyme or ritual into a factual claim', () => {
    expect(evaluatePhrase({ ...phrase, participatesInReasoning: false, inferentialRole: 'ritual' }, [ground]).verdict).toBe('not-inferential');
  });
  it('does not use sacred observance as engineering proof or mechanisms to invalidate mourning', () => {
    expect(evaluatePhrase(phrase, [{ ...ground, kind: 'observance' }]).verdict).toBe('unknown');
    expect(evaluatePhrase({ ...phrase, intent: 'elegiac' }, [{ ...ground, stance: 'defeats' }]).verdict).toBe('unknown');
  });
  it('requires exact claim, subject and source pointers', () => {
    for (const other of [{ ...ground, claimId: 'gate-cost' }, { ...ground, subjectId: 'other-gate' }, { ...ground, sourceId: '' }]) {
      expect(evaluatePhrase(phrase, [other]).verdict).toBe('unknown');
    }
  });
  it('does not upgrade claimed necessity into demonstrated necessity', () => {
    expect(evaluatePhrase({ ...phrase, modality: 'necessary' }, []).verdict).toBe('unknown');
  });
  it('different regimes alone are plurality, not a différend', () => {
    const widow = { ...phrase, id: 'mourning', speakerId: 'widow', intent: 'elegiac' as const, claimId: 'gate-grief' };
    expect(detectPhraseConflict(phrase, widow, []).kind).toBe('plural-registers');
  });
  it('detects a différend only when an exclusive forum excludes a party’s own relevant grounds', () => {
    const widow = { ...phrase, id: 'mourning', speakerId: 'widow', intent: 'elegiac' as const, claimId: 'gate-grief' };
    const loss: PhraseGround = { ...ground, id: 'loss', claimId: widow.claimId, kind: 'loss', sourceId: 'death-record' };
    const forum = { regime: 'causal' as const, exclusive: true, rejectedGroundIds: ['loss'] };
    expect(detectPhraseConflict(phrase, widow, [loss], forum)).toMatchObject({ kind: 'differend', excludedSpeakerIds: ['widow'] });
    expect(detectPhraseConflict(phrase, widow, [loss], { ...forum, exclusive: false }).kind).toBe('plural-registers');
    expect(detectPhraseConflict(phrase, widow, [loss], { ...forum, rejectedGroundIds: ['unrelated'] }).kind).toBe('plural-registers');
  });
  it('keeps ordinary factual disagreement and reception mismatch distinct', () => {
    expect(detectPhraseConflict(phrase, { ...phrase, speakerId: 'other' }, [ground]).kind).toBe('ordinary-disagreement');
    expect(detectPhraseConflict({ ...phrase, reception: 'elegiac' }, phrase, []).dislocatedSpeakerIds).toEqual(['engineer']);
    expect(detectPhraseConflict(phrase, { ...phrase, subjectId: 'hill' }, []).kind).toBe('different-subjects');
  });
});