import { describe, expect, it } from 'vitest';
import { founderGenome, inheritGenome, syndromicRace, type HumanGenome } from './human-genetics';
import { inheritFigure, FIGURE_OPTIONS } from './portrait';
import type { CharacterCard } from './amnesiac';

const plain = (): HumanGenome => ({ poly: { stature: 0.5, girth: 0.5, pigment: 0.5 }, alleles: { LCT: 0, FGFR3: 0, AIP: 0, UROS: 0, WBS: 0 } });
const human = FIGURE_OPTIONS.race.findIndex(o => o.name === 'Human');
const card = (id: string): CharacterCard => ({ id, entries: [], figure: { race: human }, genome: plain() });

describe('human genetics', () => {
  it('two Human parents with no variant alleles never produce a Golem, Djinn or Werewolf', () => {
    for (let i = 0; i < 400; i++) {
      const { figure } = inheritFigure(`kid-${i}`, card('m'), card('f'));
      const name = FIGURE_OPTIONS.race[figure.race!]!.name;
      expect(['Human', 'Dwarf', 'Elf']).toContain(name); // only de novo FGFR3/WBS may arise
    }
  });
  it('UROS is recessive: one copy is not Vampire, two copies are', () => {
    const g = plain(); g.alleles.UROS = 1; expect(syndromicRace(g)).toBeNull();
    g.alleles.UROS = 2; expect(syndromicRace(g)).toBe('Vampire');
  });
  it('two homozygous parents always pass the allele', () => {
    const a = plain(); a.alleles.LCT = 2;
    for (let i = 0; i < 50; i++) expect(inheritGenome(`c${i}`, a, a).alleles.LCT).toBe(2);
  });
  it('founder genomes are deterministic', () => {
    expect(founderGenome('x', 12)).toEqual(founderGenome('x', 12));
  });
  it('the same resident id in two different worlds gets two different founder genomes', () => {
    // Regression: founderGenome used to hash only `id`, so every world's "resident-3" (ids are
    // assigned positionally, not seeded) got byte-identical genomes regardless of worldSeed.
    expect(founderGenome('resident-3', 1976082691)).not.toEqual(founderGenome('resident-3', 4113254430));
  });
});
