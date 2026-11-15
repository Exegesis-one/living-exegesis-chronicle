// Sexual selection (Darwin 1871) and costly signals (Zahavi 1975) motivate this coupling,
// not its numerical rates: all mappings/bounds here are explicit, uncalibrated engine posits.
// Existing somatic loci supply variation; successful parents transmit those loci unchanged
// through native-temperament's existing recombination/copy errors. No retrospective history.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { disposition } from './native-temperament';
import { carryingOf, type Channel } from './signal-channels';

export function reproductiveMorphology(w: NativeCivilization, p: NativePerson) {
  const rp = w.descent.reproduction, body = w.descent.body;
  if (!rp || !body || !w.descent.pav || !p.sex) return null;
  const carry = carryingOf(w.descent.pav);
  // Ambient darkness does not ban existing darkSight; only the body's recorded channels count.
  const channels = body.channels.filter(c => c === 'touch' || (c === 'sign' ? carry.sight || body.darkSight : carry.sound));
  const sensing = disposition(p, 'sensing'), mobility = disposition(p, 'mobility');
  const channel: Channel | undefined = [...channels].sort((a, b) => {
    const score = (c: Channel) => c === 'touch' ? disposition(p, 'manipulation') : c === 'sign' ? sensing : (sensing + mobility) / 2;
    return score(b) - score(a);
  })[0];
  const clonal = p.sex === 'clone';
  const display = clonal || !channel ? 0 : (disposition(p, 'branching') + sensing) / 2;
  const investment = (disposition(p, 'cohesion') + disposition(p, 'flexibility')) / 2;
  const birth = rp.free.find(f => f.id === 'birth')?.value;
  const care = clonal ? 'bud seam' : birth === 'egg-clutch' ? 'clutch cradle' : p.sex === 'female' ? 'brood folds' : body.rearing === 'self-feeding' ? 'carry ridge' : 'provisioning ridge';
  const organ = channel === 'touch' ? 'contact fans' : channel === 'sign' ? 'display crest' : 'resonance folds';
  const flux = w.descent.pav.energyFlux;
  const scarcity = flux === 'low-geothermal' ? 1 : flux === 'chaotic-flaring' ? .7 : .35;
  const cost = display * display * (.002 + scarcity * .004);
  return { channel, display, investment, care, organ, cost, clonal, birth,
    sourceIds: [rp.record.id, body.ancestorId, p.id],
    why: `${clonal ? 'Copying from one parent' : `Exchange reproduction; ${channel ?? 'no carrying'} courtship channel`}; ${birth ?? 'birth form unrecorded'}; ${body.rearing} young. Shape reads inherited loci and their current expression; no past selection is inferred.` };
}

/** Personal attraction, not a universal beauty score. A receiver's own capacities determine
 * whether a carrying display or investment matters; poor condition discounts costly display. */
export function courtshipReception(w: NativeCivilization, receiver: NativePerson, sender: NativePerson) {
  const m = reproductiveMorphology(w, sender);
  if (!m || m.clonal || receiver.sex === 'clone' || !m.channel) return 0;
  const condition = Math.max(0, Math.min(1, (sender.health ?? 1) * Math.min(1, (sender.store ?? 0) / 3)));
  const sensitivity = m.channel === 'touch' ? disposition(receiver, 'manipulation') : disposition(receiver, 'sensing');
  const careWeight = disposition(receiver, 'memory');
  return .24 * (m.display * sensitivity * condition + m.investment * careWeight - .5);
}

/** Brood protection improves establishment; elaborate signals consume the same finite stores.
 * Clones get protection but never a mate-display benefit. Range deliberately bounded. */
export function reproductiveEstablishment(w: NativeCivilization, parents: NativePerson[]) {
  if (!parents.length) return 1;
  const readings = parents.map(p => reproductiveMorphology(w, p));
  return readings.reduce((sum, m) => sum + (m ? .8 + .4 * m.investment - .15 * m.display * m.display : 1), 0) / parents.length;
}