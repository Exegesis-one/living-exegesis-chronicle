// Each person has her own idea of how to get ahead, and some ideas take years and are kept secret (default off, `SCHEME.on`). What she tries is her own: she weighs three ways by what she is
// (how attached, how keen, where she stands) and by a bent that is hers from birth, so two people in one place do not follow one plan.
//   secret: she holds a way better than any near her and teaches it to no one; it pays her while no one else has caught up, and goes with her if she dies.
//   ally:   she puts in with another (both lay by a share of their store into a common pool, which grows); at the end she may share it, or, if that is her intent, keep it. Her intent is hers alone.
//   ward:   she takes a little at a time from the one just above her; if the loser sees, the place hears of it.
// Every scheme is a row, with a stage; the betrayed and the robbed carry grudges and lost trust, so what they say after has a cause. Rates are this engine's posits, bounded.
// Scholarship (from memory): Machiavelli, Axelrod (the evolution of cooperation, defection), Trivers (reciprocal altruism and cheating), Nowak, Ostrom (monitoring and sanctions), Boehm (hierarchy in the forest).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { juvenile } from './native-grammar';
import { slight } from './native-grievance';
import { lensOf } from './native-inner';
import { ADV, noteMove, standings } from './native-advantage';
import { mindOf, impulse, rewardPower, heatOf } from './native-mind';
import { traitOf } from './native-personality';
import { ARMS, ASTATS, guarded, seen, prudence, wasTaken, tookIt } from './native-arms';

export const SCHEME = { on: false, EVERY: 60, BEGIN: 0.05, POOL: 0.04, SYN: 1.3, GAIN: 0.4, SKIM: 0.04, SEEN: 0.1, TURN: 0.55, RIPE: 720, LIFE: 2400, KEEP: 600 };
export type Method = 'secret' | 'ally' | 'ward';
export type Stage = 'working' | 'turned' | 'shared' | 'exposed' | 'lost' | 'dropped';
export interface Scheme { id: string; by: string; site: string; kind: Method; t0: number; stage: Stage; end?: number; /** the other party (ally or one robbed) */ vs?: string; domain?: string; pool?: number; taken?: number; /** her own aim for an alliance, never told */ intent?: 'honest' | 'turn' }
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:scheme:${k.join(':')}`) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
export const holdsSecret = (w: NativeCivilization, id: string, d: string) => (w.schemes ?? []).some(s => s.by === id && s.kind === 'secret' && s.stage === 'working' && s.domain === d);
export const schemesOf = (w: NativeCivilization, id: string) => (w.schemes ?? []).filter(s => s.by === id || s.vs === id);
const bestFit = (p: NativePerson, d: string) => Math.max(0, ...(p.tech ?? []).filter(t => t.domain === d).map(t => t.fit));
const trust = (w: NativeCivilization, a: string, b: string, o: number, bad: number) => { const t = ((w.trust ??= {})[`${a}>${b}`] ??= { o: 0, b: 0 }); t.o += o; t.b += bad; };
const aff = (w: NativeCivilization, a: string, b: string, d: number) => { const m = (w.affinity ??= {}); m[`${a}>${b}`] = c01((m[`${a}>${b}`] ?? 0) + d); };
export function stepScheming(w: NativeCivilization, tick: number) {
  if (!SCHEME.on || tick % SCHEME.EVERY || !w.sites.length) return; const list = (w.schemes ??= []), byId = new Map(w.people.map(p => [p.id, p])), live = w.people.filter(p => p.diedAt === undefined), bySite = new Map<string, NativePerson[]>();
  for (const p of live) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  const stand = standings(w, bySite), busy = new Set(list.filter(s => s.stage === 'working').flatMap(s => [s.by, ...(s.kind === 'ally' && s.vs ? [s.vs] : [])]));
  // begin: each who is free weighs her three ways
  for (const p of live) { if (busy.has(p.id) || juvenile(p, tick) || (p.store ?? 0) <= 0) continue; const st = stand.get(p.id); if (!st) continue; const L = lensOf(w, p), att = p.attach ?? 0.6, keen = 0.4 + 0.6 * (L.acuity ?? 0.5) + 0.5 * (p.tr?.cre ?? 0);
    if (u(w, 'go', p.id, tick) > SCHEME.BEGIN * (0.4 + st.want) * keen * (1 + heatOf(p))) continue; if (p.mind?.fant) p.mind.fant.heat *= 0.4; const here = (bySite.get(p.siteId) ?? []).filter(q => q.id !== p.id && !juvenile(q, tick));
    const bent = (k: string) => 0.3 + 1.4 * u(w, 'idea', p.id, k); // what she is inclined to think of first: hers for life
    let dom = '', lead = 0; for (const d of new Set((p.tech ?? []).map(t => t.domain))) { const mine = bestFit(p, d), other = Math.max(0, ...here.map(q => bestFit(q, d))), l = mine - other; if (l > lead) { lead = l; dom = d; } }
    const partners = here.filter(q => !busy.has(q.id) && ((w.affinity ?? {})[`${p.id}>${q.id}`] ?? 0) > 0.12 && (q.store ?? 0) > 0), rival = st.rival ? byId.get(st.rival) : undefined, richer = rival && (stand.get(rival.id)?.rank ?? 0) > st.rank && !busy.has(rival.id);
    const M = mindOf(w, p), wt: [Method, number][] = [['secret', lead >= 0.03 ? lead * 20 * bent('secret') * (0.5 + 1.5 * M.drive.ach) : 0], ['ally', partners.length ? (0.4 + att) * bent('ally') * (0.5 + 1.5 * M.drive.aff) : 0], ['ward', richer ? st.want * (1.2 - att) * 1.5 * bent('ward') * (0.4 + 1.6 * M.drive.pow) * Math.max(0.3, 1 + 0.5 * (p.regard?.[rival!.id]?.est.weak ?? 0)) : 0]], tot = wt.reduce((a, x) => a + x[1], 0); if (tot <= 0) continue;
    let r = u(w, 'pick', p.id, tick) * tot, kind: Method = 'secret'; for (const [k, x] of wt) { r -= x; if (r <= 0) { kind = k; break; } }
    const id = `scheme:${kind}:${p.id}:${tick}`; if (kind === 'secret') list.push({ id, by: p.id, site: p.siteId, kind, t0: tick, stage: 'working', domain: dom });
    else if (kind === 'ally') { const q = partners.sort((a, b) => ((w.affinity ?? {})[`${p.id}>${b.id}`] ?? 0) + 0.3 * (p.regard?.[b.id]?.est.honest ?? 0) - ((w.affinity ?? {})[`${p.id}>${a.id}`] ?? 0) - 0.3 * (p.regard?.[a.id]?.est.honest ?? 0))[Math.floor(u(w, 'pp', p.id, tick) * Math.min(2, partners.length))]!; busy.add(q.id); list.push({ id, by: p.id, site: p.siteId, kind, t0: tick, stage: 'working', vs: q.id, pool: 0, intent: u(w, 'turn', p.id, q.id) < SCHEME.TURN * (1.35 - att) * (0.6 + 1.0 * M.drive.pow) * (0.6 + 0.8 * impulse(p, M)) * (1 + 0.4 * Math.max(0, -M.world.kind)) * (1 - 0.2 * traitOf(w, p, 'warmth')) ? 'turn' : 'honest' }); }
    else list.push({ id, by: p.id, site: p.siteId, kind, t0: tick, stage: 'working', vs: rival!.id, taken: 0 }); busy.add(p.id); }
  // work on those under way
  for (const s of list) { if (s.stage !== 'working') continue; const a = byId.get(s.by), b = s.vs ? byId.get(s.vs) : undefined, close = (stage: Stage) => { s.stage = stage; s.end = tick; };
    if (!a || a.diedAt !== undefined) { if (s.kind === 'ally' && b && b.diedAt === undefined) { b.store = (b.store ?? 0) + (s.pool ?? 0); s.pool = 0; } close(s.kind === 'secret' ? 'lost' : 'dropped'); continue; }
    if (tick - s.t0 > SCHEME.LIFE && s.kind !== 'ally') { close('dropped'); continue; }
    if (s.kind === 'secret') { const here = (w.people.filter(q => q.siteId === a.siteId && q.id !== a.id && q.diedAt === undefined)), lead = bestFit(a, s.domain!) - Math.max(0, ...here.map(q => bestFit(q, s.domain!))); if (lead < 0.03) { close('lost'); noteMove(w, { t: tick, site: a.siteId, who: a.id, kind: 'secretlost', domain: s.domain }); continue; } a.store = (a.store ?? 0) + SCHEME.GAIN * lead * 0.1; }
    else if (s.kind === 'ally') { if (!b || b.diedAt !== undefined) { a.store = (a.store ?? 0) + (s.pool ?? 0); s.pool = 0; close('dropped'); continue; }
      for (const x of [a, b]) { const c = Math.max(0, (x.store ?? 0) * SCHEME.POOL * prudence(x)); x.store = (x.store ?? 0) - c; s.pool = (s.pool ?? 0) + c; } trust(w, b.id, a.id, 1, 0); trust(w, a.id, b.id, 1, 0); aff(w, a.id, b.id, 0.01); aff(w, b.id, a.id, 0.01);
      if (tick - s.t0 >= SCHEME.RIPE) { const pool = s.pool ?? 0; if (s.intent === 'turn') { a.store = (a.store ?? 0) + pool; close('turned'); if (ARMS.on) { wasTaken(w, b, a, Math.min(1, pool / Math.max(0.01, (b.store ?? 0) + pool)), true, k => u(w, k, s.id, tick)); tookIt(a, true); } slight(w, b, a.id, 0.45, s.id); trust(w, b.id, a.id, 0, 4); aff(w, b.id, a.id, -0.3); for (const q of w.people) if (q.siteId === a.siteId && q.id !== a.id && q.id !== b.id && q.diedAt === undefined && u(w, 'hear', q.id, s.id) < 0.3) aff(w, q.id, a.id, -0.06); noteMove(w, { t: tick, site: a.siteId, who: a.id, kind: 'betrayed', vs: b.id, level: Math.round(pool * 100) / 100 }); }
        else { const each = pool * SCHEME.SYN / 2; a.store = (a.store ?? 0) + each; b.store = (b.store ?? 0) + each; close('shared'); aff(w, a.id, b.id, 0.1); aff(w, b.id, a.id, 0.1); noteMove(w, { t: tick, site: a.siteId, who: a.id, kind: 'prospered', vs: b.id, level: Math.round(pool * 100) / 100 }); } s.pool = 0; } }
    else { if (!b || b.diedAt !== undefined) { close('dropped'); continue; } const want = SCHEME.SKIM * (b.store ?? 0), take = want * guarded(b, a); if (want < 0.005) continue; if (ARMS.on) { ASTATS.saved += want - take; ASTATS.taken += take; } b.store = (b.store ?? 0) - take; a.store = (a.store ?? 0) + take * 0.8; rewardPower(a, mindOf(w, a), take); s.taken = (s.taken ?? 0) + take;
      const sawIt = u(w, 'seen', s.id, tick) < seen(b, a, SCHEME.SEEN * (0.5 + (lensOf(w, b).acuity ?? 0.5))); if (ARMS.on) { wasTaken(w, b, a, take / Math.max(0.01, (b.store ?? 0) + take), sawIt, k => u(w, k, s.id, tick)); tookIt(a, sawIt); }
      if (sawIt) { close('exposed'); slight(w, b, a.id, 0.35, s.id); trust(w, b.id, a.id, 0, 3); for (const q of w.people) if (q.siteId === a.siteId && q.id !== a.id && q.diedAt === undefined && u(w, 'hear', q.id, s.id) < 0.4) aff(w, q.id, a.id, -0.08); noteMove(w, { t: tick, site: a.siteId, who: a.id, kind: 'exposed', vs: b.id, level: Math.round((s.taken ?? 0) * 100) / 100 }); } } }
  if (list.length > SCHEME.KEEP) list.splice(0, list.length - SCHEME.KEEP); void ADV;
}
