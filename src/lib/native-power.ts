import { ACCLAIM, fameNow } from './native-acclaim';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { attemptScore, willOf, markTaking, ATTEMPT_AT } from './native-psyche';

/**
 * Scarcity and power, from what the world already records (nothing is assigned a rank or a ruler).
 *  - Standing is read off a person's own state: what they hold, how well they are, how many kin live, how warmly others hold them.
 *  - At a crowded site the land's yield is not shared evenly: shares lean toward standing (SHARE_LEAN).
 *  - A hungry person with a poorer larder than the site's best leaves for the site with most room per head (see hungerDrive).
 *  - A poor visitor who works beside a better-provisioned host takes part of the host's store, resisted by the host's standing. Each taking is recorded.
 * Engine posits (stated, not calibrated): HUNGRY_BELOW, SHARE_LEAN, TAKE_FRACTION, TAKE_MIN.
 */
/** Takings are OFF in live worlds. Playable-world survey (slow tier, 10 seeds, readiness cap 7040): baseline 2 playable / 6 with a rival school / 4 at the cap;
 *  with takings 0 / 1 / 9; without takings (everything else in this module on) 3 / 5 / 5. Re-enable only with a rule that survives that survey. */
export const TAKINGS_ENABLED = false;
export const HUNGRY_BELOW = 0.5, SHARE_LEAN = 0.8, TAKE_FRACTION = 0.3, TAKE_MIN = 0.02;
export interface Taking { id: string; tick: number; takerId: string; hostId: string; fromSite: string; atSite: string; amount: number }

const alive = (p: NativePerson) => p.diedAt === undefined;
/** 0..~1: store, health, living kin, and warmth held toward them. */
export function standingOf(w: NativeCivilization, p: NativePerson): number {
  const store = p.store ?? 0, health = p.health ?? 1, aff = w.affinity ?? {};
  const kin = new Set<string>(); for (const b of w.bonds ?? []) if (!b.endedAt) { if (b.a === p.id) kin.add(b.b); else if (b.b === p.id) kin.add(b.a); }
  for (const q of w.people) if (alive(q) && (q.parentIds?.includes(p.id))) kin.add(q.id);
  let warm = 0, n = 0; for (const q of w.people) if (alive(q) && q.id !== p.id) { warm += Math.max(0, Math.min(1, (aff[`${q.id}>${p.id}`] ?? 0) / 2)); n++; }
  const keeper = (w.keeps ?? []).some(k => k.content === 'law' && k.readers[p.id] !== undefined && k.siteId === p.siteId) ? 0.1 : 0; // one who can read the record of the law where they live is who others come to
  const behind = Math.min(5, ((w.followings ?? []).find(f => f.leader === p.id && f.until === undefined) ? Object.keys((w.followings ?? []).find(f => f.leader === p.id && f.until === undefined)!.followers).length - 1 : 0)) / 5 * 0.2; // those who stand behind her
  return behind + keeper + (ACCLAIM.on ? ACCLAIM.WEIGHT * fameNow(w, p) : 0) + 0.4 * (store / (store + 2)) + 0.2 * health + 0.2 * Math.min(kin.size, 5) / 5 + 0.2 * (n ? warm / n : 0);
}
/** A site's yield multiplier for one person: above 1 for the strong when crowded, below 1 for the weak; exactly 1 when uncrowded or alone. */
export function shareFactor(w: NativeCivilization, p: NativePerson, crowd: number): number {
  if (crowd <= 1) return 1;
  const here = w.people.filter(q => alive(q) && q.siteId === p.siteId); if (here.length < 2) return 1;
  const mean = here.reduce((s, q) => s + standingOf(w, q), 0) / here.length, mine = standingOf(w, p);
  return Math.max(0.3, Math.min(2, 1 + SHARE_LEAN * (mine - mean) / Math.max(0.2, mean)));
}
/** The site a hungry person walks to, if one has more room per head than home. */
export function hungerDrive(w: NativeCivilization, p: NativePerson, room: (siteId: string) => number): { chance: number; to?: string } {
  const s = p.store ?? 0; if (s >= HUNGRY_BELOW) return { chance: 0 };
  const head = (id: string) => room(id) / (1 + w.people.filter(q => alive(q) && q.siteId === id).length);
  let best: string | undefined, bv = head(p.siteId);
  for (const x of w.sites) if (x.id !== p.siteId) { const v = head(x.id); if (v > bv * 1.1) { best = x.id; bv = v; } }
  return best ? { chance: 0.15 + 0.5 * (1 - s / HUNGRY_BELOW), to: best } : { chance: 0 };
}
/** A visitor poorer than the host takes a share of the host's store, scaled by how the two stand. Returns the Taking, or undefined. */
export function contest(w: NativeCivilization, visitor: NativePerson, host: NativePerson, atSite: string, work: number): Taking | undefined {
  const vs = visitor.store ?? 0, hs = host.store ?? 0; if (visitor.siteId === atSite || host.siteId !== atSite || work <= 0 || hs <= vs) return;
  if (attemptScore(w, visitor, hs) < ATTEMPT_AT) return; // a character thing: only those driven enough try
  const a = standingOf(w, visitor) * (0.6 + 0.8 * willOf(w, visitor)), b = standingOf(w, host) * (0.6 + 0.8 * willOf(w, host)), pull = 2 * a / Math.max(1e-6, a + b);
  const amount = Math.min(hs * TAKE_FRACTION * pull, hs - vs); if (amount < TAKE_MIN) return;
  host.store = hs - amount; visitor.store = vs + amount; markTaking(visitor, host, amount, hs, standingOf(w, host));
  const t: Taking = { id: `taking:${w.ticks}:${visitor.id}`, tick: w.ticks, takerId: visitor.id, hostId: host.id, fromSite: visitor.siteId, atSite, amount };
  (w.takings ??= []).push(t);
  w.records.push({ id: t.id, parents: [visitor.id, host.id], step: w.ticks, domain: 'usage', process: 'a poorer visitor took from a host\'s store', parts: ['tether'], values: { amount, visitor: a, host: b },
    reason: 'Scarce food is contested: one who goes unfed walks to where there is more, and what the host holds is not defended equally well.' });
  return t;
}
export interface PowerSummary { holders: Record<string, { id: string; standing: number; ratio: number } | undefined>; takers: { id: string; n: number }[]; gini: Record<string, number>; takings: number; bySitePair: Record<string, number> }
/** Who stands above the rest at each site (a holder only if clearly above the median with company), who has taken, how unequal each site's stores are. */
export function nativePower(w: NativeCivilization): PowerSummary {
  const holders: PowerSummary['holders'] = {}, gini: Record<string, number> = {};
  for (const s of w.sites) {
    const here = w.people.filter(p => alive(p) && p.siteId === s.id), st = here.map(p => ({ id: p.id, v: standingOf(w, p) })).sort((a, b) => b.v - a.v || (a.id < b.id ? -1 : 1));
    const med = st.length ? st[Math.floor(st.length / 2)]!.v : 0;
    holders[s.id] = st.length >= 3 && st[0]!.v >= 1.3 * Math.max(0.05, med) ? { id: st[0]!.id, standing: st[0]!.v, ratio: st[0]!.v / Math.max(0.05, med) } : undefined;
    const xs = here.map(p => p.store ?? 0).sort((a, b) => a - b), n = xs.length, sum = xs.reduce((a, b) => a + b, 0);
    gini[s.id] = n > 1 && sum > 0 ? xs.reduce((acc, x, i) => acc + (2 * (i + 1) - n - 1) * x, 0) / (n * sum) : 0;
  }
  const counts = new Map<string, number>(), pair: Record<string, number> = {};
  for (const t of w.takings ?? []) { counts.set(t.takerId, (counts.get(t.takerId) ?? 0) + 1); const k = `${t.fromSite}>${t.atSite}`; pair[k] = (pair[k] ?? 0) + 1; }
  return { holders, gini, takings: (w.takings ?? []).length, bySitePair: pair, takers: [...counts].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1)) };
}

/**
 * Craft: skill at the group's work, learned only by watching and copying those one works beside (cumulative culture; after Henrich 2004).
 * Nothing says how much a group knows. A learner who works successfully beside someone more skilled copies that model with imperfect inference: the copy
 * is on average worse than the model (bias ALPHA, softened by the learner's own memory) with a spread BETA that sometimes lands better. A learner keeps whatever
 * they already know if the copy is worse. The best skill a group holds is then the best of many draws (it grows with how many people learn from each other),
 * and it falls when its best holders die before the young catch them up: group size and contact set the outcome, not a rule for it.
 * Children are born knowing nothing of it. The only guided numbers are the size of the copy error (ALPHA, BETA); the error's softening is the lineage's own memory trait.
 */
export const TRIAL_MEMORY = 0.998;
export const ALPHA = 0.08, BETA = 0.02, CRAFT_YIELD = 0.8, CRAFT_SHELTER = 0.4;
export const craftOf = (p: NativePerson) => p.craft ?? 0;
/** Record a hardship the person met (severity ~0.1 harsh day .. 1 serious wound). */
export function meetTrial(p: NativePerson, severity: number) { p.trials = (p.trials ?? 0) + severity; if (severity >= 0.3) p.scars = Math.min(SCAR_MAX, (p.scars ?? 0) + SCAR_PER_SEVERITY * severity); }
/** Serious wounds scar: they cap health for life and pass in part to children (SCAR_INHERIT). */
export const SCAR_PER_SEVERITY = 0.03, SCAR_MAX = 0.5, SCAR_INHERIT = 0.3;
export const healthCeiling = (p: NativePerson) => 1 - (p.scars ?? 0);
export const inheritScars = (parents: NativePerson[]) => parents.length ? SCAR_INHERIT * parents.reduce((s, p) => s + (p.scars ?? 0), 0) / parents.length : 0;
export function fadeTrial(p: NativePerson) { if (p.trials) p.trials *= TRIAL_MEMORY; }
/** A person is still learning for LEARNING_PERIOD ticks after birth (the one guided span). Founders, with no recorded birth, are grown. */
export const LEARNING_PERIOD = 500;
const learning = (p: NativePerson, now: number) => p.bornAt !== undefined && now - p.bornAt < LEARNING_PERIOD;
/** After a contact that worked, a young learner takes on the other's skill as a copy with error (keeping the best copy so far, so each follows the most skilled model they meet, as in Henrich's best-model assumption).
 *  Grown people keep what they learned. `u` is a deterministic uniform in (0,1); `memory` is 0..1 for the learner. */
export function learnCraft(a: NativePerson, b: NativePerson, success: boolean, u: number, memory: (p: NativePerson) => number, now: number): { learner: NativePerson; model: NativePerson }[] {
  const adopted: { learner: NativePerson; model: NativePerson }[] = [];
  if (!success) return adopted;
  const once = [[a, b, u], [b, a, (u * 7919) % 1]] as const;
  for (const [learner, model, uu] of once) {
    if (!learning(learner, now) || learner.copied?.includes(model.id)) continue;
    (learner.copied ??= []).push(model.id); // one copy per model: skill gain comes from meeting more models, not re-drawing the same one
    const g = -Math.log(-Math.log(Math.min(1 - 1e-9, Math.max(1e-9, uu || 0.5))));
    // Young learners hold on to the best model they have copied so far: they follow the most skilled one they meet.
    const before = craftOf(learner); learner.craft = Math.min(1, Math.max(before, craftOf(model) - ALPHA * (1 - memory(learner)) + BETA * g));
    if (learner.craft > before) adopted.push({ learner, model });
  }
  return adopted;
}
export const craftYield = (p: NativePerson) => 1 + CRAFT_YIELD * craftOf(p);
export const craftShelter = (p: NativePerson) => 1 - CRAFT_SHELTER * craftOf(p);
/** Per site: living people, mean craft, mean recent trial. */
export function craftBySite(w: NativeCivilization) {
  return Object.fromEntries(w.sites.map(s => { const here = w.people.filter(p => alive(p) && p.siteId === s.id); const m = (f: (p: NativePerson) => number) => here.length ? here.reduce((x, p) => x + f(p), 0) / here.length : 0;
    return [s.id, { n: here.length, craft: m(craftOf), trials: m(p => p.trials ?? 0), scars: m(p => p.scars ?? 0) }]; }));
}

/** A state-changing event in one life. Kept sparse on purpose: these are the only things that alter a person's traits, so they are what a braid must remember. */
export interface LifeEvent { id: string; tick: number; said?: string; kind: 'wound' | 'craft' | 'imprint' | 'recall' | 'anticipate' | 'brood' | 'witness' | 'warn' | 'grievance' | 'deed' | 'lapse'; personId: string; siteId: string; other?: string; ref?: string; value: number }
export function noteLife(w: NativeCivilization, kind: LifeEvent['kind'], p: NativePerson, value: number, other?: string, ref?: string, said?: string) {
  const evs = (w.lifeEvents ??= []); let id = `${kind}:${w.ticks}:${p.id}`;
  // Several of one kind can fall to one person in one tick (two slights, two deeds): keep every id unique.
  for (let n = 1, i = evs.length - 1; i >= 0 && evs[i]!.tick === w.ticks; i--) if (evs[i]!.id === id) { id = `${kind}:${w.ticks}:${p.id}:${++n}`; i = evs.length; }
  evs.push({ id, tick: w.ticks, kind, personId: p.id, siteId: p.siteId, ...(other ? { other } : {}), ...(ref ? { ref } : {}), ...(said ? { said } : {}), value: Math.round(value * 1000) / 1000 });
}
