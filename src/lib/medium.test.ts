import { describe, it, expect } from 'vitest';
import { copyFidelity, mediumDiffusion, MEDIUM_DECAY } from './transmission';
import type { CulturalReplicator } from './replicators';
const node = (domain: string, mode?: string) => ({ domain, fidelity: 1, ...(mode ? { medium: { mode } } : {}) }) as unknown as CulturalReplicator;
describe('manuscript medium', () => {
  it('scribal precedent decays at 0.98 per copy', () => expect(copyFidelity(node('precedent', 'scribal'))).toBe(0.98));
  it('oral lexicon decays at 0.92', () => expect(copyFidelity(node('lexicon', 'oral'))).toBe(MEDIUM_DECAY.oral));
  it('unwritten precedent keeps baseline 0.97', () => expect(copyFidelity(node('precedent'))).toBe(0.97));
  it('embodied technique ignores any medium', () => expect(copyFidelity(node('technique', 'movable_type'))).toBe(0.97));
  it('scribal precedent spreads at 0.6× per telling', () => expect(mediumDiffusion(node('precedent', 'scribal'))).toBe(0.6));
  it('spoken precedent spreads at 1×', () => expect(mediumDiffusion(node('precedent'))).toBe(1));
});
