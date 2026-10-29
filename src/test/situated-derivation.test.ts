import { describe, expect, it } from 'vitest';
import { repairOnset, personName } from '@/lib/naming';
import { ambitionAim } from '@/lib/ambition';
import { generateMythChain } from '@/lib/semiosis';

describe('situated derivation', () => {
  it('repairs illegal English onsets', () => {
    expect(repairOnset('Mritold')).toBe('Maritold');
    expect(repairOnset('Vreth')).toBe('Vereth');
    expect(repairOnset('Wnar')).toBe('Wanar');
  });
  it('keeps legal clusters and digraphs', () => {
    for (const n of ['Thren', 'Preth', 'Shril', 'Strand']) expect(repairOnset(n)).toBe(n);
  });
  it('never yields a name starting with an illegal cluster', () => {
    for (let i = 0; i < 200; i++) expect(personName(`the stranger walked by the sea number ${i}`, i).name).not.toMatch(/^(Mr|Vr|Wn|Hr|Tl|Dl)/);
  });
  it('recognises ambition questions', () => {
    expect(ambitionAim('What would it take for you to become a basketmaker?')).toBe('basketmaker');
  });
  it('myth chain ends in an identity claim', () => {
    const chain = generateMythChain('the exile ruling', { ecological: 1, contractual: 0, purifying: 3, lineage: 0 }, 7, 4);
    expect(chain).toHaveLength(4);
    expect(chain.at(-1)!.kind).toBe('identity');
  });
});
