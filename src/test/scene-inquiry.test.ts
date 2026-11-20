import { describe, expect, it } from 'vitest';
import { sceneReferent } from '@/components/exegesis/scene-inquiry';
import { eldestOf } from '@/lib/native-appearance';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
const person = (id: string, bornAt?: number, diedAt?: number) => ({ id, bornAt, diedAt }) as NativePerson;
describe('terrain encounter selection', () => {
  it('opens the oldest living person, not an older dead person or a later birth', () => {
    const w = { ticks: 100, people: [person('dead', undefined, 90), person('young', 80), person('oldest', 10), person('middle', 40)] } as NativeCivilization;
    expect(eldestOf(w)?.id).toBe('oldest');
  });
  it('resolves individual plants and animals to their retained lineage', () => {
    expect(sceneReferent('life:23:9:g:4', ['life:23', 'life:23:9'])).toBe('life:23:9');
    expect(sceneReferent('life:23:9:2:1', ['life:23:9'])).toBe('life:23:9');
  });
  it('keeps an unidentified object unknown rather than substituting another thing', () => {
    expect(sceneReferent('site:0:jar:1', ['life:23:9', 'tool:4'])).toBe('site:0:jar:1');
  });
});
