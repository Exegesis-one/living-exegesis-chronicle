// Engine posits, not calibrated planetary science. Functional reaction-network approach inspired by
// Kauffman (1986) autocatalytic closure; compartment competition by Szathmary & Demeter (1987).
// Rates below are explicit dimensionless hypotheses. No telos or cultural feature enters chemistry.
import { rng, hash } from './library';
import type { Cascade } from './glob-cascade';
import type { ChemicalState, ChemistryResult, DescentRecord } from './descent-types';

/** A start the world could have had instead (origin-basin.ts): how much feedstock and stored energy it began with, how much of the energy supply and the decay reached it, and how much the supply wobbled step to step. Absent: the world's own path. */
export interface Start { feed: number; energy: number; decay: number; wobble: number; stream: string }
export function synthesize(c: Cascade, steps = 192, start?: Start): ChemistryResult {
  const s = c.substrate, g = c.bioSeed, X = start ?? { feed: 1, energy: 1, decay: 1, wobble: 0, stream: '' };
  let state: ChemicalState = { feedstock: X.feed, monomers: 0, polymers: 0, templates: 0, catalysts: 0, boundaries: 0, storedEnergy: X.energy * g.heat / g.mass };
  let suppliedMatter = 1, suppliedEnergy = state.storedEnergy, dissipatedEnergy = 0, spentEnergy = 0;
  const records: DescentRecord[] = []; let protocell: string | undefined;
  for (let step = 1; step <= steps; step++) {
    const feed = 0.08 + s.accretion, energy = s.inject(step, rng(hash(`${g.id}:chem:${step}`))) * X.energy * (X.wobble ? 1 + X.wobble * (rng(hash(`${g.id}:${X.stream}:${step}`))() * 2 - 1) : 1);
    suppliedMatter += feed; suppliedEnergy += energy;
    state = { ...state, feedstock: state.feedstock + feed, storedEnergy: state.storedEnergy + energy };
    // All reaction transfers preserve matter (one unit of each pool is the same abstract mass).
    const react = (from: keyof ChemicalState, to: keyof ChemicalState, desired: number, price: number) => {
      const amount = Math.max(0, Math.min(state[from], desired, state.storedEnergy / price));
      state[from] -= amount; state[to] += amount; state.storedEnergy -= amount * price; spentEnergy += amount * price;
    };
    react('feedstock', 'monomers', state.feedstock * (0.12 + s.coupling * 0.18), 0.5);
    react('monomers', 'polymers', state.monomers * (0.03 + s.stick * 0.1), 0.3);
    react('polymers', 'templates', state.polymers * s.fidelity * 0.04, 0.2);
    react('polymers', 'catalysts', state.polymers * s.coupling * 0.03, 0.2);
    react('monomers', 'boundaries', state.monomers * (0.015 + s.stick * 0.035), 0.1);
    // A retained template catalyses copies only when substrate and energy can pay for them.
    const retained = Math.min(1, state.boundaries / (0.2 + state.templates));
    react('monomers', 'templates', state.templates * s.fidelity * retained * Math.min(1, state.catalysts) * 0.12, 0.3);
    for (const pool of ['polymers', 'templates', 'catalysts', 'boundaries'] as const) {
      const decay = state[pool] * s.cooling * 0.035 * X.decay * (1 - retained * 0.7);
      state[pool] -= decay; state.feedstock += decay;
    }
    const lost = state.storedEnergy * s.cooling; state.storedEnergy -= lost; dissipatedEnergy += lost;
    const id = `chem:${step}`;
    const enclosed = state.templates >= 0.15 && state.catalysts >= 0.06 && state.boundaries >= 0.12 && retained > 0.3;
    if (enclosed && !protocell) protocell = id;
    records.push({ id, parents: [step === 1 ? g.id : `chem:${step - 1}`], step, domain: 'chemistry',
      process: enclosed ? 'encapsulated autocatalytic copying' : state.templates > 0.02 ? 'template-assisted synthesis' : state.polymers > 0.02 ? 'polymerization' : 'abiotic synthesis',
      parts: [...(state.monomers > 0 ? ['module' as const] : []), ...(state.polymers > 0.02 ? ['axis' as const] : []), ...(state.templates > 0.02 ? ['template' as const] : []), ...(state.catalysts > 0.02 ? ['catalyst' as const] : []), ...(state.boundaries > 0.02 ? ['envelope' as const] : []), ...(enclosed ? ['compartment' as const] : [])],
      values: { ...state, retention: retained }, reason: 'Solvent coupling, mineral adhesion, copy fidelity, energy supply and weathering set reaction rates; every transfer is paid and retained.' });
  }
  return { records, final: state, suppliedMatter, suppliedEnergy, dissipatedEnergy, spentEnergy, ...(protocell ? { protocell } : {}) };
}