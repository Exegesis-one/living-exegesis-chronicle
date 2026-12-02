// The part of a person she does not choose and mostly cannot see (default off, `MIND.on`). Three things, each a few numbers that start from her genes and her own hash and are then moved by what happens to her:
//   drive    what she is drawn to: achievement, affiliation, power (McClelland's implicit motives), each with its avoidance twin (fear of failing, of being rejected, of losing control). What pays her in the
//            way she is drawn to makes the drive stronger; what hurts in the way she fears makes the fear stronger. It need not match what she says she wants.
//   world    what she has come to assume about the world: whether it means her well (kind), whether it makes sense (sense), whether she is worth anything in it (worth) (Janoff-Bulman's assumptive world).
//            Events move each. A blow that fits what she already assumes lands harder than one that does not (Beck's schemas: confirmation), so a bad start deepens.
//   disc     how fast she discounts what comes later (impulsivity), set by genes and shortened by strain (Mischel; Ainslie; Evans on stress and delay). It shapes whether she works a thing through or turns from it,
//            and whether she is patient with a plan or takes what is in reach.
// These feed the choices already made elsewhere (desires, schemes, how she meets what happens, how far she bettering what she copies) and never decide an act alone. Rates are posits, bounded.
// Scholarship (from memory): McClelland (The Achieving Society; implicit and self-attributed motives), Janoff-Bulman (Shattered Assumptions), Beck (cognitive schemas), Mischel (delay of gratification),
// Deci & Ryan (self-determination), Bowlby. Freud and Jung are not used for mechanism, as in native-psyche.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express } from './native-temperament';
import { hash } from './library';

export const MIND = { on: false, SPREAD: 0.22, LEARN: 0.025, WORLD: 0.2, EASE: 0.9995 };
export interface Drive { ach: number; aff: number; pow: number; fa: number; fr: number; fp: number }
export interface World { kind: number; sense: number; worth: number }
export interface Mind { drive: Drive; world: World; disc: number }
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:mind:${k.join(':')}`) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x)), c11 = (x: number) => Math.max(-1, Math.min(1, x));
const NEUTRAL: Mind = { drive: { ach: 0.5, aff: 0.5, pow: 0.5, fa: 0.3, fr: 0.3, fp: 0.3 }, world: { kind: 0, sense: 0, worth: 0 }, disc: 0.5 };
/** Her mind, made on first asking from her genes and her own hash. Neutral when the switch is off. */
export function mindOf(w: NativeCivilization, p: NativePerson): Mind {
  if (!MIND.on) return NEUTRAL; if (p.mind) return p.mind; const j = (k: string) => (2 * u(w, k, p.id) - 1) * MIND.SPREAD, att = p.attach ?? 0.5;
  return (p.mind = { drive: { ach: c01(0.5 * express(w, p, 'flexibility') + 0.3 * express(w, p, 'manipulation') + 0.2 * express(w, p, 'memory') + j('ach')), aff: c01(express(w, p, 'cohesion') * 0.7 + 0.3 * att + j('aff')), pow: c01(0.5 * express(w, p, 'branching') + 0.5 * express(w, p, 'size') + j('pow')),
    fa: c01(0.3 + 0.4 * (1 - att) + j('fa')), fr: c01(0.2 + 0.6 * (1 - att) + j('fr')), fp: c01(0.3 + 0.3 * express(w, p, 'size') + j('fp')) }, world: { kind: c11(2 * att - 1 + 0.6 * j('wk')), sense: c11(0.6 * j('ws')), worth: c11(0.4 * (2 * att - 1) + 0.6 * j('ww')) }, disc: c01(0.5 * express(w, p, 'mobility') + 0.3 * (1 - express(w, p, 'memory')) + 0.2 + j('disc')) });
}
/** How soon she wants it, with strain shortening her horizon. */
export const impulse = (p: NativePerson, m: Mind) => c01(m.disc + 0.3 * Math.min(1, p.load ?? 0));
/** How hard a blow of this kind lands on what she already assumes (0 = not at all more than usual). */
export function appraisal(m: Mind, cause: string): number { const w = m.world; return cause === 'betrayal' || cause === 'levy' ? Math.max(0, -w.kind) : cause === 'loss' || cause === 'hardship' ? Math.max(0, -w.sense) : cause === 'shame' || cause === 'failure' || cause === 'rejection' || cause === 'rivalry' ? Math.max(0, -w.worth) : 0; }
/** What happened moves what she is drawn to, fears and assumes. A blow that fits her assumption moves it more. */
export function learnMind(p: NativePerson, m: Mind, cause: string, felt: number, pos: boolean) {
  if (!MIND.on) return; const d = m.drive, W = m.world, L = MIND.LEARN * Math.min(1.5, felt + 0.3), move = (axis: keyof World, delta: number) => { const fit = Math.sign(delta) === Math.sign(W[axis]) || W[axis] === 0 ? 1.4 : 0.6; W[axis] = c11(W[axis] + MIND.WORLD * delta * fit * Math.min(1.2, felt + 0.3)); };
  if (cause === 'mastery') { d.ach = c01(d.ach + L); d.fa = c01(d.fa - 0.5 * L); move('worth', 0.5); move('sense', 0.15); } else if (cause === 'failure') { d.fa = c01(d.fa + L); move('worth', -0.5); }
  else if (cause === 'kindness') { d.aff = c01(d.aff + L); d.fr = c01(d.fr - 0.5 * L); move('kind', 0.6); move('worth', 0.2); } else if (cause === 'birth') { d.aff = c01(d.aff + 0.5 * L); move('kind', 0.3); move('sense', 0.3); }
  else if (cause === 'rejection' || cause === 'rivalry') { d.fr = c01(d.fr + L); move('worth', -0.35); } else if (cause === 'betrayal') { d.fr = c01(d.fr + L); d.fp = c01(d.fp + 0.5 * L); move('kind', -0.7); move('worth', -0.2); }
  else if (cause === 'levy' || cause === 'shame') { d.fp = c01(d.fp + L); move('worth', -0.35); move('kind', cause === 'levy' ? -0.4 : 0); } else if (cause === 'loss' || cause === 'hardship') { move('sense', -0.5); move('kind', -0.15); }
  else if (cause === 'gain' && pos) { d.pow = c01(d.pow + 0.4 * L); move('worth', 0.15); }
}
/** Taking: what pays the power motive pays it (done by the caller when she wins what she took). */
export function rewardPower(p: NativePerson, m: Mind, amount: number) { if (!MIND.on) return; m.drive.pow = c01(m.drive.pow + MIND.LEARN * Math.min(1.5, amount)); m.drive.fp = c01(m.drive.fp - 0.3 * MIND.LEARN); }
export function easeMind(p: NativePerson) { if (!p.mind) return; const W = p.mind.world; for (const k of ['kind', 'sense', 'worth'] as const) W[k] *= MIND.EASE; }
