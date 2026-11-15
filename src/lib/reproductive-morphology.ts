// Sexual selection (Darwin 1871) and costly signals (Zahavi 1975) motivate this coupling,
// not its numerical rates: all mappings/bounds here are explicit, uncalibrated engine posits.
// Existing somatic loci supply variation; successful parents transmit those loci unchanged
// through native-temperament's existing recombination/copy errors. No retrospective history.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { disposition } from './native-temperament';
import { carryingOf, type Channel } from './signal-channels';
import { ancestralMating } from './mating-strategy';
import { hash } from './library';

const FROM_ANCESTOR: Record<string, Channel[]> = { sight: ['sign'], sound: ['voice', 'click'], touch: ['touch'], chemical: ['touch'], current: [] };

export function reproductiveMorphology(w: NativeCivilization, p: NativePerson) {
  const rp = w.descent.reproduction, body = w.descent.body;
  if (!rp || !body || !w.descent.pav || !p.sex) return null;
  const carry = carryingOf(w.descent.pav);
  // Ambient darkness does not ban existing darkSight; only the body's recorded channels count.
  const channels = body.channels.filter(c => c === 'touch' || (c === 'sign' ? carry.sight || body.darkSight : carry.sound));
  const sensing = disposition(p, 'sensing'), mobility = disposition(p, 'mobility');
  // Courtship is inherited before it is chosen: the ancestral animal line's own mating channel
  // (read at that lineage's origin) biases which of the body's carried channels display uses.
  const ancestor = ancestralMating(body.ancestorId, w.descent.radiation.nodes), heritage = ancestor?.mating;
  const inherited = (c: Channel) => heritage && FROM_ANCESTOR[heritage.channel]?.includes(c) ? 0.25 : 0;
  const channel: Channel | undefined = [...channels].sort((a, b) => {
    const score = (c: Channel) => c === 'touch' ? disposition(p, 'manipulation') : c === 'sign' ? sensing : (sensing + mobility) / 2;
    return score(b) + inherited(b) - score(a) - inherited(a);
  })[0];
  const clonal = p.sex === 'clone';
  // The ancestral line's evolved loci set how much display and provisioning this body can carry (an exchanging lineage that evolved a strong signal makes signal bearers);
  // which sex bears the signal and which provisions is fixed where the line's mating arose (engine posit), and the gap widens with the evolved display.
  const evolved = heritage && ancestor?.repro, bearer = heritage ? (hash(heritage.since) % 2 ? 'male' : 'female') : undefined;
  const gap = evolved && !clonal ? Math.min(0.7, heritage!.display * 1.6) : 0, side = p.sex === bearer ? 1 : -1;
  const own = (disposition(p, 'branching') + sensing) / 2, ownCare = (disposition(p, 'cohesion') + disposition(p, 'flexibility')) / 2;
  const display = clonal || !channel ? 0 : Math.max(0, Math.min(1, evolved ? own * (0.7 + heritage!.display) * (1 + side * gap) : own));
  const investment = Math.max(0, Math.min(1, evolved ? ownCare * (0.8 + heritage!.investment) * (1 - side * gap * 0.5) : ownCare));
  const birth = rp.free.find(f => f.id === 'birth')?.value;
  const care = clonal ? 'bud seam' : birth === 'egg-clutch' ? 'clutch cradle' : p.sex === 'female' ? 'brood folds' : body.rearing === 'self-feeding' ? 'carry ridge' : 'provisioning ridge';
  const organ = channel === 'touch' ? 'contact fans' : channel === 'sign' ? 'display crest' : 'resonance folds';
  const flux = w.descent.pav.energyFlux;
  const scarcity = flux === 'low-geothermal' ? 1 : flux === 'chaotic-flaring' ? .7 : .35;
  const cost = display * display * (.002 + scarcity * .004);
  return { channel, display, investment, care, organ, cost, clonal, birth,
    sourceIds: [rp.record.id, body.ancestorId, ...(ancestor ? [ancestor.mating!.since] : []), p.id], heritage,
    why: `${clonal ? 'Copying from one parent' : `Exchange reproduction; ${channel ?? 'no carrying'} courtship channel`}; ${birth ?? 'birth form unrecorded'}; ${body.rearing} young. ${heritage ? `Ancestral line: ${heritage.why} (since ${heritage.since}). ` : ''}Shape reads inherited loci and their current expression; no past selection is inferred.` };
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