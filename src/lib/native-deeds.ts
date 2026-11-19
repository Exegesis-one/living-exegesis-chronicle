// Seminal deeds and what a place makes of them. A person acts on what drives her (spite held against someone, carelessness, want of a mate where one's own sex outnumbers the other, a body that is ill)
// against what her place offers (a water source, a shared food, a bonded pair, a young woman among kin), less the restraint of what her place has come to hold against it. Each deed does its harm in the
// ecology (foul water, a poisoned meal, sickness among those who live close, a bond broken and a household robbed), and the harm goes through the same attribution as any hurt (native-attribution.ts):
// she names a cause, and sometimes the one who did it. Where it is found out, those it touched hold a grudge, tell it, and the place condemns it: the condemnation is a norm, which strengthens each time the
// deed is found again and fades when it is not; enough of it and the doer is put out. Norms travel with bonds and kin between places, so a first deed, and how a place took it, sets what comes after and parts one
// settlement from the next. The drives, the discovery chances and every rate are engine posits (stated), bounded; the occasions, the doers and the places are read off the world.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express, disposition } from './native-temperament';
import { slight, grudgeOf } from './native-grievance';
import { harmed } from './native-attribution';
import { willOf } from './native-psyche';
import { noteMove } from './native-journey';
import { noteLife } from './native-power';
import { juvenile } from './native-grammar';

export const DEEDS = { on: false, BEFOUL: 0.004, POISON: 0.003, INFECT: 0.25, TAKE: 0.004, FIND: 0.35, CONDEMN: 0.3, FADE: 0.995, EXILE: 0.5, CARRY: 0.08, SICK: 0.6 };
export type DeedKind = 'befoul' | 'poison' | 'infect' | 'take';
export interface Deed { id: string; tick: number; siteId: string; actor: string; kind: DeedKind; victims: string[]; found: boolean }
export interface Norm { id: string; siteId: string; kind: DeedKind; since: number; by: string; strength: number; times: number }
export interface Mores { deeds: Deed[]; norms: Norm[]; exiled: number }
export const cloneMores = (m: Mores | undefined): Mores | undefined => m && { exiled: m.exiled, deeds: m.deeds.map(d => ({ ...d, victims: [...d.victims] })), norms: m.norms.map(n => ({ ...n })) };
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const normAt = (w: NativeCivilization, siteId: string, kind: DeedKind) => w.mores?.norms.find(n => n.siteId === siteId && n.kind === kind)?.strength ?? 0;
/** How much a person holds back: what her place holds against it, as far as she is one to heed it. */
const restraint = (w: NativeCivilization, p: NativePerson, kind: DeedKind) => normAt(w, p.siteId, kind) * (0.4 + 0.6 * (express(w, p, 'cohesion') + express(w, p, 'memory')) / 2);
const sick = (p: NativePerson) => (p.health ?? 1) < DEEDS.SICK;

export function stepDeeds(w: NativeCivilization, tick: number) {
  if (!DEEDS.on || !w.eco) return;
  const seed = w.descent.seed, md = (w.mores ??= { deeds: [], norms: [], exiled: 0 }), alive = w.people.filter(p => p.diedAt === undefined), by = new Map(alive.map(p => [p.id, p]));
  const bySite = new Map<string, NativePerson[]>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  const act = (kind: DeedKind, p: NativePerson, victims: NativePerson[]) => { const d: Deed = { id: `deed:${kind}:${p.id}:${tick}`, tick, siteId: p.siteId, actor: p.id, kind, victims: victims.map(v => v.id), found: false }; md.deeds.push(d); return d; };
  for (const [siteId, here] of bySite) {
    const e = w.eco.sites[siteId]; if (!e) continue; const adults = here.filter(p => !juvenile(p, tick));
    // Sickness among those who live close: a body that is ill gives it to those who share a home or a bond, the more where cleanliness is not kept (hygiene is a matter of attention and memory).
    for (const p of adults) if (sick(p)) for (const q of here) { if (q.id === p.id || sick(q)) continue; const near = (p.home && p.home === q.home) || (w.bonds ?? []).some(b => !b.endedAt && ((b.a === p.id && b.b === q.id) || (b.b === p.id && b.a === q.id)));
      if (!near) continue; const care = (express(w, p, 'sensing') + express(w, p, 'memory')) / 2, chance = DEEDS.INFECT * (1 - 0.8 * care) * (1 - restraint(w, p, 'infect')) * 0.2;
      if (u(seed, 'inf', `${p.id}:${q.id}`, tick) < chance) { q.health = Math.max(0.05, (q.health ?? 1) - 0.15); const d = act('infect', p, [q]); harmed(w, q, 0.2, `person:${p.id}`); void d; } }
    for (const p of adults) {
      const worst = Math.max(0, ...here.filter(q => q.id !== p.id).map(q => grudgeOf(p, q.id))), spite = c01(worst + 0.5 * (p.resent ?? 0));
      // Befouling the water: from spite, or carelessness; the more where water is scarce, where it would be felt.
      if (e.surface > 0.03 && u(seed, 'bf', p.id, tick) < DEEDS.BEFOUL * (spite + 0.3 * (1 - express(w, p, 'sensing'))) * (1 - restraint(w, p, 'befoul'))) { e.dirt = c01(e.dirt + 0.25); act('befoul', p, here.filter(q => q.id !== p.id)); }
      // Poison for someone she holds a grudge against, once she has seen what hurts; she needs the will.
      if (worst > 0.35 && e.pain > 0.5 && u(seed, 'po', p.id, tick) < DEEDS.POISON * willOf(w, p) * worst * (1 - restraint(w, p, 'poison'))) {
        const tgt = here.filter(q => q.id !== p.id).sort((a, b) => grudgeOf(p, b.id) - grudgeOf(p, a.id))[0]; if (tgt && grudgeOf(p, tgt.id) > 0.35) { tgt.health = Math.max(0.05, (tgt.health ?? 1) - 0.3); act('poison', p, [tgt]); harmed(w, tgt, 0.35, `person:${p.id}`); } }
      // Taking: someone without a bond, where her sex outnumbers the other, takes another's mate or a young woman from among her kin.
      const bonded = (id: string) => (w.bonds ?? []).some(b => !b.endedAt && (b.a === id || b.b === id));
      if (p.sex && p.sex !== 'clone' && !bonded(p.id)) {
        const mine = adults.filter(q => q.sex === p.sex).length, theirs = adults.filter(q => q.sex && q.sex !== 'clone' && q.sex !== p.sex).length, crowd = c01((mine - theirs) / Math.max(2, adults.length));
        if (crowd > 0 && u(seed, 'tk', p.id, tick) < DEEDS.TAKE * crowd * (0.3 + willOf(w, p)) * (1.2 - express(w, p, 'cohesion')) * (1 - restraint(w, p, 'take'))) {
          const cands = here.filter(q => q.sex && q.sex !== 'clone' && q.sex !== p.sex && q.id !== p.id && !(p.parentIds?.includes(q.id) || q.parentIds?.includes(p.id)) && (!juvenile(q, tick) || tick - q.bornAt > 350));
          const tgt = cands.map(q => ({ q, v: (bonded(q.id) ? 1 : 0.4) + u(seed, 'tkc', `${p.id}:${q.id}`, tick) })).sort((a, b) => b.v - a.v)[0]?.q;
          if (tgt) { const old = (w.bonds ?? []).find(b => !b.endedAt && (b.a === tgt.id || b.b === tgt.id)), kin = here.filter(q => q.id !== p.id && (q.parentIds?.includes(tgt.id) || tgt.parentIds?.includes(q.id) || (old && (q.id === old.a || q.id === old.b))));
            if (old) old.endedAt = tick; (w.bonds ??= []).push({ a: p.id, b: tgt.id, tick, siteId }); tgt.mood = Math.max(-1, (tgt.mood ?? 0) - 0.3);
            const d = act('take', p, kin.length ? kin : [tgt]); for (const k of kin) slight(w, k, p.id, 0.45, d.id); } } }
    }
    // Finding out: harm that fell on this place is traced back, by those who saw or were told; a few remember who. Then it is condemned, and where condemnation is strong enough the doer is put out.
    for (const d of md.deeds) {
      if (d.found || d.siteId !== siteId || tick - d.tick > ECO_FIND_WINDOW) continue; const actor = by.get(d.actor); if (!actor) continue;
      const watchers = here.filter(q => q.id !== d.actor), keen = watchers.length ? watchers.reduce((t, q) => t + (express(w, q, 'sensing') + express(w, q, 'memory')) / 2, 0) / watchers.length : 0;
      if (u(seed, 'find', d.id, tick) >= DEEDS.FIND * (0.3 + keen) * (d.kind === 'take' ? 1.5 : 1)) continue; d.found = true;
      const touched = d.kind === 'befoul' ? watchers : d.victims.map(id => by.get(id)).filter(Boolean) as NativePerson[];
      for (const t of touched) slight(w, t, d.actor, 0.2, d.id);
      let n = md.norms.find(x => x.siteId === siteId && x.kind === d.kind);
      const care = watchers.length ? watchers.reduce((t, q) => t + express(w, q, 'cohesion'), 0) / watchers.length : 0.5;
      if (!n) { n = { id: `norm:${siteId}:${d.kind}`, siteId, kind: d.kind, since: tick, by: touched[0]?.id ?? d.actor, strength: 0, times: 0 }; md.norms.push(n);
        w.records.push({ id: `${n.id}:${tick}`, parents: [d.actor, ...d.victims], step: tick, domain: 'usage', process: `the first ${d.kind === 'befoul' ? 'fouling of the water' : d.kind === 'poison' ? 'poisoning' : d.kind === 'infect' ? 'sickness carried' : 'taking of a mate'} found out`, parts: ['tether', 'envelope'], values: { found: 1 },
          reason: `${actor.name} ${d.kind === 'befoul' ? 'fouled the water' : d.kind === 'poison' ? 'put poison in another\'s food' : d.kind === 'infect' ? 'carried sickness to those who lived close' : 'took another\'s mate'} at ${w.sites.find(s => s.id === siteId)?.name ?? siteId}, and it was found out, and what was said of it then is where the place's custom began.` }); }
      n.strength = c01(n.strength + DEEDS.CONDEMN * (0.4 + care)); n.times++;
      if (n.strength >= 0.5 && u(seed, 'exile', d.id, tick) < DEEDS.EXILE * (n.strength) * care) {
        const to = w.sites.filter(s => s.id !== siteId).sort((a, b) => (a.id < b.id ? -1 : 1))[Math.floor(u(seed, 'exto', d.id, tick) * Math.max(1, w.sites.length - 1))];
        if (to) { actor.siteId = to.id; actor.home = undefined; noteMove(actor, 'exile'); md.exiled++; noteLife(w, 'grievance', actor, 0.3, undefined, d.id);
          w.records.push({ id: `exile:${d.id}`, parents: [d.actor], step: tick, domain: 'usage', process: 'one put out', parts: ['tether'], values: { strength: n.strength }, reason: `${actor.name} was put out of ${w.sites.find(s => s.id === siteId)?.name ?? siteId} for it, and went to ${to.name}.` }); } }
    }
  }
  // A custom is kept up by being re-found and fades when it is not; it travels with those who go between places (bonds and kin carry what their place holds).
  for (const n of md.norms) n.strength *= DEEDS.FADE;
  md.norms = md.norms.filter(n => n.strength > 0.03);
  for (const b of w.bonds ?? []) { if (b.endedAt) continue; const x = by.get(b.a), y = by.get(b.b); if (!x || !y || x.siteId === y.siteId) continue;
    for (const [from, to] of [[x, y], [y, x]] as const) for (const n of md.norms.filter(q => q.siteId === from.siteId)) if (u(seed, 'carry', `${n.id}:${to.id}`, tick) < DEEDS.CARRY && normAt(w, to.siteId, n.kind) < n.strength * 0.6) {
      const t = md.norms.find(q => q.siteId === to.siteId && q.kind === n.kind); if (t) t.strength = c01(t.strength + 0.1 * n.strength); else md.norms.push({ id: `norm:${to.siteId}:${n.kind}`, siteId: to.siteId, kind: n.kind, since: tick, by: from.id, strength: 0.5 * n.strength, times: 0 }); } }
  md.deeds = md.deeds.filter(d => tick - d.tick < 4000 || d.found).slice(-600);
}
const ECO_FIND_WINDOW = 400;
export function deedsReport(w: NativeCivilization) { const md = w.mores, by: Record<string, number> = {}; for (const d of md?.deeds ?? []) by[d.kind] = (by[d.kind] ?? 0) + 1; const norms: Record<string, string> = {}; for (const n of md?.norms ?? []) norms[`${n.siteId}:${n.kind}`] = n.strength.toFixed(2); return { deeds: by, found: (md?.deeds ?? []).filter(d => d.found).length, norms, exiled: md?.exiled ?? 0 }; }
void disposition;
