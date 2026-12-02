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

export const MIND = { on: false, SPREAD: 0.22, LEARN: 0.025, WORLD: 0.2, EASE: 0.9995, SELF: 0.15, IDENT: 0.03, RUM: 0.02, HEAT: 0.12, COOL: 0.97 };
export interface Drive { ach: number; aff: number; pow: number; fa: number; fr: number; fp: number }
export interface World { kind: number; sense: number; worth: number }
/** Higgins: the self she is (actual), the self she would be (ideal), the self she is bound to be (ought); and the one she holds up as a model. Standings run 0..1 among those at her place. */
export interface SelfView { actual: number; ideal: number; ought: number; model?: string }
/** What she turns over: a grievance (ref) she goes back to, or a picture of how things could be (rise, avenge, flee); heat builds with every turn and is spent when she acts. */
export interface Fantasy { kind: 'rise' | 'avenge' | 'flee' | 'grievance'; ref?: string; heat: number }
export interface Mind { drive: Drive; world: World; disc: number; self?: SelfView; fant?: Fantasy }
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
/** Fantasy heat she carries into any scheme she might begin. */
export const heatOf = (p: NativePerson) => (MIND.on ? p.mind?.fant?.heat ?? 0 : 0);
/** Each cycle she compares who she is with who she would be and who she must be, and turns over what hurts (called from stepFilm, so it rides its cadence).
 *  Gap to the ideal brings dejection (shame, loss of worth); gap to the ought brings agitation (fear of punishment). A model she admires pulls her ideal and, a little, her drives toward theirs (identification).
 *  Turning a hurt over (rumination) deepens it unless she is reflexive; a picture of rising or paying back grows hot with turning, soothes her now, and may harden into a scheme. */
export function stepSelf(w: NativeCivilization, live: NativePerson[], rank: Map<string, number>, K: { reflex: (p: NativePerson) => number; sec: (p: NativePerson) => number; deposit: (p: NativePerson, f: Record<string, number>, k: number) => void; slight: (p: NativePerson, other: string, a: number) => void }) {
  if (!MIND.on) return;
  for (const p of live) { const M = mindOf(w, p), me = rank.get(p.id); if (me === undefined) continue; const R = p.regard ?? {}, seen = Object.values(R);
    // how she thinks she is seen: those she meets well and thinks well of stand for the rest
    let model: string | undefined, best = 0.25; for (const [id, r] of Object.entries(R)) { const q = rank.get(id); if (q === undefined) continue; const v = 0.5 * r.est.smart + 0.3 * r.est.caring + 0.2 * r.est.helpful + 0.3 * (q - me); if (v > best && r.n >= 3) { best = v; model = id; } }
    const mq = model ? rank.get(model) ?? me : me, asp = 0.5 * M.drive.ach + 0.5 * M.drive.pow, norm = seen.length ? 0.5 + 0.4 * (seen.reduce((a, r) => a + r.felt, 0) / seen.length) : 0.5;
    const S = (M.self ??= { actual: me, ideal: me, ought: 0.5 }); S.actual = me; S.ideal = c01(0.5 * (0.3 + 0.7 * asp) + 0.5 * (model ? Math.max(mq, 0.3 + 0.7 * asp) : 0.3 + 0.7 * asp) + 0.05); S.ought = c01(0.5 * norm + 0.5 * 0.5); if (model) S.model = model; else delete S.model;
    const gi = Math.max(0, S.ideal - S.actual), go = Math.max(0, S.ought - S.actual), sec = K.sec(p), refl = K.reflex(p);
    if (gi > 0.05) { const f = gi * MIND.SELF * (1 - 0.5 * sec); p.load = (p.load ?? 0) + f; M.drive.fa = c01(M.drive.fa + 0.1 * f); M.world.worth = c11(M.world.worth - 0.2 * f); K.deposit(p, { security: -0.5, reflexivity: 0.2 }, f); }
    if (go > 0.05) { const f = go * MIND.SELF * (1 - 0.3 * sec); p.load = (p.load ?? 0) + f; M.drive.fp = c01(M.drive.fp + 0.1 * f); K.deposit(p, { anticipation: 0.5, security: -0.3 }, f); }
    if (model && model !== p.id) { const mm = w.people.find(q => q.id === model); if (mm?.mind) for (const k of ['ach', 'aff', 'pow'] as const) M.drive[k] = c01(M.drive[k] + MIND.IDENT * M.drive.ach * (mm.mind.drive[k] - M.drive[k])); }
    // turning things over
    const fant = M.fant; if (fant) { fant.heat *= MIND.COOL; if (fant.heat < 0.05) delete M.fant; }
    const ld = Math.min(1, p.load ?? 0);
    if (ld > 0.25 && u(w, 'rum', p.id, w.filmAt ?? 0) < 0.3 + 0.5 * ld) {
      const K2 = p.knots ?? {}; let ref: string | undefined, worst = -0.15; for (const [id, k] of Object.entries(K2)) if (id.startsWith('who:') && k.v < worst) { worst = k.v; ref = id.slice(4); }
      const kind: Fantasy['kind'] = ref && M.drive.pow + M.drive.fr > 0.9 && M.world.kind < 0 ? 'avenge' : gi > 0.15 && M.drive.ach + M.drive.pow > 0.9 ? 'rise' : ref ? 'grievance' : M.disc > 0.6 && M.world.sense < 0 ? 'flee' : 'grievance';
      const F = (M.fant ??= { kind, ...(ref ? { ref } : {}), heat: 0 }); if (F.kind !== kind && F.heat < 0.3) { F.kind = kind; if (ref) F.ref = ref; else delete F.ref; }
      F.heat = Math.min(1.5, F.heat + MIND.HEAT * (0.5 + ld));
      if (ref && K2[`who:${ref}`] && refl < 0.55) { const kk = K2[`who:${ref}`]!; kk.v = c11(kk.v - MIND.RUM * (1 - refl)); K.slight(p, ref, MIND.RUM * 0.5 * (1 - refl)); K.deposit(p, { skepticism: 0.3, security: -0.15 }, MIND.RUM); p.load = (p.load ?? 0) + MIND.RUM * 0.5; }
      if (F.kind !== 'grievance') { p.mood = c11((p.mood ?? 0) + 0.04 * F.heat); p.tol = (p.tol ?? 0) + 0.01; } // a picture soothes now; it asks for more next time
    } }
}
