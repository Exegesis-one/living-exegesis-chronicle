// Substrate classifiers: mechanical behaviour of matter the engine already generates, and the
// manner of articulation of an onset consonant. Reads only real Material values and Lineage genes;
// returns undefined rather than inventing a category (e.g. abstract 'goods', vowel onsets).
import type { Material } from './livelihood';
import type { FaunaGenes, FloraGenes, Lineage } from './species';

export type MechanicalRegime = 'brittle' | 'granular' | 'fibrous' | 'plastic' | 'fluid' | 'viscous';

const MATERIAL_REGIME: Record<Material, MechanicalRegime | undefined> = {
  stone: 'brittle',
  clay: 'plastic',
  grain: 'granular',
  timber: 'fibrous', herbs: 'fibrous', fleece: 'fibrous', pelt: 'fibrous',
  meat: 'viscous', fish: 'viscous',
  goods: undefined, // abstract trade category, not physical matter
};

export function mechanicalBehaviorOf(input: Material | Lineage): MechanicalRegime | undefined {
  if (typeof input === 'string') return MATERIAL_REGIME[input];
  if (input.value === 'timber' || input.value === 'fibre') return 'fibrous';
  if (input.value === 'milk') return 'fluid';
  if (input.kind === 'fauna') {
    const g = input.genes as FaunaGenes;
    if (g.body === 'shelled' || g.covering === 'plate') return 'brittle';
    if (g.covering === 'fur' || g.covering === 'feather') return 'fibrous';
    return 'viscous';
  }
  const g = input.genes as FloraGenes;
  if (g.fruit === 'nut' || g.fruit === 'cone') return 'brittle';
  return 'fibrous';
}

export type ConsonantManner = 'plosive' | 'fricative' | 'affricate' | 'nasal' | 'liquid';

/** Manner of an onset consonant (romanised). Vowel-initial words have no consonant manner. */
export function onsetMannerOf(word: string): ConsonantManner | undefined {
  const onset = word.toLowerCase().trim().match(/^[bcdfghjklmnpqrstvwxyz]+/)?.[0];
  if (!onset) return undefined;
  if (/^(ch|ts|dz|j)/.test(onset)) return 'affricate';
  if (/^(th|sh|zh)/.test(onset)) return 'fricative';
  if (/^[ptkcdgbq]/.test(onset)) return 'plosive';
  if (/^[fvszhx]/.test(onset)) return 'fricative';
  if (/^[mn]/.test(onset)) return 'nasal';
  if (/^[lrwy]/.test(onset)) return 'liquid';
  return undefined;
}

/** Acoustic manner matching each regime's energy-transfer profile. Viscous shares 'liquid' with fluid:
 *  both are flow mechanics differing in degree of shear resistance, not a distinct deformation mode. */
/** Food a resident has when none is recorded; shared by `lifeOf` and niche hunger so the two never drift. */
export const DEFAULT_FOOD = 3;

export const MANNER_FOR_BEHAVIOR: Record<MechanicalRegime, ConsonantManner> = {
  brittle: 'plosive', granular: 'fricative', fibrous: 'affricate', plastic: 'nasal', fluid: 'liquid', viscous: 'liquid',
};
