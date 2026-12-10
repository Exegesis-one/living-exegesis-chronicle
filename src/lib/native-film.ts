// Reactions leave a film on the lens (default off, `FILM.on`). What happens to a person (a death near her, a partner who turns, a way refused her, a rival who raises a house) is taken in through
// her lens as it now stands, and she REACTS: she takes it on herself and works it through (discharge), turns from it to feel better now (defer), puts it on someone weaker (displace), or
// makes something of it (form). Strain is not lost, only moved: what is not relieved stays as load; what is deferred comes back with interest and the same turning relieves less each time
// (tolerance), so a quick relief can become a debt. Every reaction is a row (the record of knots between a person and what moved her), and each leaves a small film on the facets of her lens
// (security, credulity, skepticism, reflexivity, anticipation, openness), which fades slowly. The next reaction is then taken through the marked lens, so two people given the same blow
// part further each time. Nothing is named: rumination, denial, scapegoating, drink are read off the rows later (what she did to her strain, and what it cost). Rates are posits, bounded.
// Scholarship (from memory): Solomon & Corbit (opponent process), Koob & Le Moal (allostasis), Gross (emotion regulation), Beck (schemas), Bowlby (attachment), Lazarus & Folkman (appraisal).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { lensOf, LENS_FACETS, type LensFacet } from './native-inner';
import { slight } from './native-grievance';
import { juvenile } from './native-grammar';
import { REGARD, markRegard } from './native-regard';
import { MIND, mindOf, learnMind, appraisal, impulse, easeMind, stepSelf } from './native-mind';
import { wealthOf } from './native-property';
import { mapOf, coverAt, WOODED } from './native-map';
import { waterAt } from './native-fishing';
import { JOY, lifeEvent } from './native-joy';

export const FILM = { on: false, EVERY: 20, DECAY: 0.995, CAP: 0.35, LOAD: 0.96, TOL: 0.15, INT: 0.4, KEEP: 6000, /** how fast what she meets takes on her mood */ LEARN: 0.06, /** how fast meeting it wears it */ WEAR: 0.08, /** knots she keeps */ KNOTS: 24, /** how much a settled knot still moves her */ AMBIENT: 0.02 };
export type Channel = 'discharge' | 'defer' | 'displace' | 'form';
export type Cause = 'loss' | 'betrayal' | 'shame' | 'rejection' | 'rivalry' | 'kindness' | 'gain' | 'failure' | 'birth' | 'mastery' | 'hardship' | 'levy' | 'thrill' | 'dread';
const POS = new Set<Cause>(['kindness', 'gain', 'birth', 'mastery', 'thrill']);
export interface Reaction { t: number; who: string; site: string; cause: Cause; /** what was done (see What) */ what?: What; /** the one who moved her */ ref?: string; felt: number; channel: Channel; relief: number; /** what came back later */ cost: number; /** whom she put it on */ onto?: string; /** what it left on her lens */ dep: Partial<Record<LensFacet, number>> }
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:film:${k.join(':')}`) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** What actually happened, so it can be told as what was done and not as a kind of event. */
export interface What { act: string; n?: number; domain?: string; thing?: string; problem?: string; rel?: string }
interface Ev { t: number; who: string; cause: Cause; ref?: string; mag: number; what?: What }
/** What happened to whom since the last look, read from the records other layers keep. */
function eventsIn(w: NativeCivilization, from: number, to: number, live: NativePerson[]): Ev[] {
  const out: Ev[] = [], adv = w.advantage ?? [];
  for (let i = adv.length - 1; i >= 0 && adv[i]!.t > from; i--) { const m = adv[i]!; if (m.t > to) continue;
    if (m.kind === 'betrayed' && m.vs) { out.push({ t: m.t, who: m.vs, cause: 'betrayal', ref: m.who, mag: 0.9, what: { act: 'kept', ...(m.level !== undefined ? { n: m.level } : {}) } }); out.push({ t: m.t, who: m.who, cause: 'gain', ref: m.vs, mag: 0.3, what: { act: 'kept', ...(m.level !== undefined ? { n: m.level } : {}) } }); }
    else if (m.kind === 'exposed' && m.vs) { out.push({ t: m.t, who: m.who, cause: 'shame', ref: m.vs, mag: 0.6, what: { act: 'found', ...(m.level !== undefined ? { n: m.level } : {}) } }); out.push({ t: m.t, who: m.vs, cause: 'betrayal', ref: m.who, mag: 0.7, what: { act: 'tried', ...(m.level !== undefined ? { n: m.level } : {}) } }); }
    else if (m.kind === 'withheld' && m.vs) out.push({ t: m.t, who: m.vs, cause: 'rejection', ref: m.who, mag: 0.35, what: { act: 'withheld', ...(m.domain ? { domain: m.domain } : {}), ...(m.name ? { thing: m.name } : {}) } });
    else if ((m.kind === 'display' || m.kind === 'exceed') && m.vs) out.push({ t: m.t, who: m.vs, cause: 'rivalry', ref: m.who, mag: m.kind === 'display' ? 0.2 : 0.15, what: { act: m.kind, ...(m.domain ? { domain: m.domain } : {}), ...(m.name ? { thing: m.name } : {}) } });
    else if (m.kind === 'prospered' && m.vs) { out.push({ t: m.t, who: m.who, cause: 'kindness', ref: m.vs, mag: 0.4, what: { act: 'shared', ...(m.level !== undefined ? { n: m.level } : {}) } }); out.push({ t: m.t, who: m.vs, cause: 'kindness', ref: m.who, mag: 0.4, what: { act: 'shared', ...(m.level !== undefined ? { n: m.level } : {}) } }); } }
  const jq = w.joyEv; if (jq) for (let i = jq.length - 1; i >= 0 && jq[i]!.t > from; i--) { const x = jq[i]!; if (x.t <= to) out.push({ t: x.t, who: x.who, cause: x.cause, mag: x.mag, what: x.what }); }
  const co = w.counsel ?? []; for (let i = co.length - 1; i >= 0 && co[i]!.t > from; i--) { const c = co[i]!; if (c.t > to) continue; if (c.result === 'worse' || c.result === 'misread') out.push({ t: c.t, who: c.asker, cause: 'failure', ref: c.advisor, mag: 0.25, what: { act: 'advised', domain: c.domain, problem: c.problem, ...(c.name ? { thing: c.name } : {}) } }); else if (c.result === 'better' && u(w, 'cg', c.asker, c.t) < 0.15) out.push({ t: c.t, who: c.asker, cause: 'gain', ref: c.advisor, mag: 0.2 }); }
  for (const d of w.people) if (d.bornAt !== undefined && d.bornAt > from && d.bornAt <= to) for (const id of d.parentIds ?? []) out.push({ t: d.bornAt, who: id, cause: 'birth', ref: d.id, mag: 0.5, what: { act: 'born' } });
  for (const p of live) { const sn = p.seen ?? { h: p.health ?? 1, s: p.store ?? 0, l: 0 }, lv = Object.values(p.levied ?? {}).reduce((a, b) => a + b, 0), h = p.health ?? 1, s = p.store ?? 0;
    if (sn.h - h > 0.12) out.push({ t: to, who: p.id, cause: 'hardship', mag: Math.min(1, (sn.h - h) * 2), what: { act: 'weakened', n: Math.round((sn.h - h) * 100) / 100 } }); if (s > sn.s * 1.3 + 0.1) out.push({ t: to, who: p.id, cause: 'gain', mag: 0.2, what: { act: 'store', n: Math.round((s - sn.s) * 100) / 100 } }); if (lv > sn.l + 0.01) { const by = Object.keys(p.levied ?? {})[0]; out.push({ t: to, who: p.id, cause: 'levy', what: { act: 'levy', n: Math.round((lv - sn.l) * 100) / 100 }, ...(by ? { ref: by } : {}), mag: Math.min(1, 0.3 + (lv - sn.l)) }); }
    for (const t of p.tech ?? []) if (t.by === p.id && t.tick > from && t.tick <= to && t.gen > 0 && u(w, 'ms', p.id, t.id) < 0.15) out.push({ t: t.tick, who: p.id, cause: 'mastery', mag: 0.2, what: { act: 'made', domain: t.domain, thing: t.name } }); p.seen = { h, s, l: lv }; }
  const aff = w.affinity ?? {}; for (const d of w.people) if (d.diedAt !== undefined && d.diedAt > from && d.diedAt <= to) for (const p of live) { const a = aff[`${p.id}>${d.id}`] ?? 0; if (p.siteId === d.siteId && (a > 0.25 || p.home !== undefined && p.home === d.home)) out.push({ t: d.diedAt, who: p.id, cause: 'loss', ref: d.id, mag: 0.3 + 0.7 * c01(a), what: { act: 'died', rel: d.parentIds?.includes(p.id) || p.parentIds?.includes(d.id) ? 'kin' : p.home !== undefined && p.home === d.home ? 'housemate' : 'neighbour' } }); }
  return out;
}
const DEP: Record<Cause, Partial<Record<LensFacet, number>>> = {
  betrayal: { credulity: -0.06, skepticism: 0.06, security: -0.04 }, shame: { security: -0.05, reflexivity: 0.03 }, rejection: { openness: -0.02, security: -0.02 }, rivalry: { skepticism: 0.015 },
  kindness: { security: 0.04, credulity: 0.02, openness: 0.02 }, gain: { security: 0.02, openness: 0.005 }, failure: { reflexivity: 0.03, security: -0.02, credulity: -0.02 }, birth: { security: 0.05, openness: 0.02, anticipation: 0.02 }, mastery: { security: 0.03, openness: 0.02, reflexivity: 0.01 }, hardship: { security: -0.04, anticipation: 0.04, reflexivity: 0.02 }, thrill: { openness: 0.02, security: 0.01, reflexivity: 0.005 }, dread: { security: -0.02, anticipation: 0.03 }, levy: { security: -0.03, skepticism: 0.03, credulity: -0.02 }, loss: { reflexivity: 0.04, anticipation: 0.05, security: -0.03 },
};
const CHANNEL_DEP: Record<Channel, Partial<Record<LensFacet, number>>> = { discharge: { security: 0.01 }, defer: { reflexivity: -0.02 }, displace: { skepticism: 0.02 }, form: { reflexivity: 0.015, openness: 0.01 } };
function put(p: NativePerson, dep: Partial<Record<LensFacet, number>>, k: number): Partial<Record<LensFacet, number>> { const f = (p.film ??= {}), got: Partial<Record<LensFacet, number>> = {}; for (const a of LENS_FACETS) { const d = dep[a]; if (!d) continue; const x = d * k; f[a] = Math.max(-FILM.CAP, Math.min(FILM.CAP, (f[a] ?? 0) + x)); got[a] = Math.round(x * 1000) / 1000; } return got; }

/** What she meets in a day, each with how much of her day it takes (0..1). Hundreds of small meetings are not played one by one: each is a knot whose meaning she has built up, and a period meets it in proportion. */
const siteCtx = new Map<string, { canopy: number; water: number; fire: number }>();
function ctxOf(w: NativeCivilization, id: string) { let c = siteCtx.get(`${w.descent.seed}:${id}`); if (c) return c; const m = mapOf(w), ms = m.sites.find(x => x.id === id); let n = 0, k = 0; if (ms) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = ms.tx + dx, y = ms.ty + dy; if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue; k++; if (WOODED.has(coverAt(m, y * m.w + x))) n++; }
  const wa = waterAt(w, id); c = { canopy: c01(n / Math.max(1, k) * 2), water: c01(Math.max(wa.river, wa.deep)), fire: w.eco?.sites[id]?.access.some(a => a.kind === 'fire') ? 0.8 : 0 }; siteCtx.set(`${w.descent.seed}:${id}`, c); return c; }
function ambitOf(w: NativeCivilization, p: NativePerson, tick: number, mates: NativePerson[]): [string, number][] {
  const out: [string, number][] = [], c = ctxOf(w, p.siteId); if (p.home !== undefined) out.push([`home:${p.home}`, 1]); out.push([`canopy:${p.siteId}`, c.canopy], [`water:${p.siteId}`, c.water], [`fire:${p.siteId}`, c.fire]);
  const hm = mates.filter(q => q.id !== p.id && p.home !== undefined && q.home === p.home).slice(0, 4); for (const q of hm) out.push([`who:${q.id}`, 0.8]);
  const rest = mates.filter(q => q.id !== p.id && !hm.includes(q)); for (let j = 0; j < 4 && rest.length; j++) out.push([`who:${rest[Math.floor(u(w, 'amb', p.id, Math.floor(tick / 200), j) * rest.length)]!.id}`, 0.4]);
  return out.filter(x => x[1] > 0.05);
}
/** The same few things, met again and again, shape her slowly: what a thing has come to mean to her is moved by her mood while she meets it, wears with meeting, and is struck afresh by what happens near it. */
function ambient(w: NativeCivilization, p: NativePerson, tick: number, mates: NativePerson[]) {
  const K = (p.knots ??= {}), m = Math.max(-1, Math.min(1, (p.mood ?? 0) - 0.5 * (p.load ?? 0))), att = (0.5 + 0.7 * lensOf(w, p).acuity) * (juvenile(p, tick) ? 1.8 : 1), seen = new Set<string>();
  for (const [id, e] of ambitOf(w, p, tick, mates)) { seen.add(id); const k = (K[id] ??= { v: 0, h: 0, n: 0 }), ev = k.v * e * Math.pow(1 - k.h, 2) * att, neg = Math.max(0, -ev), pos = Math.max(0, ev);
    if (neg > 0.002 || pos > 0.002) put(p, { security: -FILM.AMBIENT * neg + 0.6 * FILM.AMBIENT * pos, anticipation: 0.75 * FILM.AMBIENT * neg, reflexivity: 0.5 * FILM.AMBIENT * neg, openness: 0.5 * FILM.AMBIENT * pos, ...(id.startsWith('who:') ? { skepticism: FILM.AMBIENT * neg, credulity: -0.5 * FILM.AMBIENT * neg } : {}) }, 1);
    k.v += FILM.LEARN * e * (m - k.v); k.h = Math.min(1, k.h + FILM.WEAR * e); k.n++; }
  for (const [id, k] of Object.entries(K)) { if (!seen.has(id)) k.h *= 0.97; if (Math.abs(k.v) < 0.02 && k.h > 0.5 && !seen.has(id)) delete K[id]; }
  const ks = Object.entries(K); if (ks.length > FILM.KNOTS) for (const [id] of ks.sort((a, b) => Math.abs(a[1].v) * (1 - a[1].h) - Math.abs(b[1].v) * (1 - b[1].h)).slice(0, ks.length - FILM.KNOTS)) delete K[id];
}
/** An event strikes what was near it: the one who did it, her home, the ground she stands on. */
function strike(p: NativePerson, ref: string | undefined, felt: number, sign: 1 | -1) { const K = (p.knots ??= {}), bind = (id: string, k: number) => { const x = (K[id] ??= { v: 0, h: 0, n: 0 }); x.v = Math.max(-1, Math.min(1, x.v + sign * felt * k)); x.h *= 0.3; if (ref) x.by = ref; };
  if (ref) bind(`who:${ref}`, 0.6); if (p.home !== undefined) bind(`home:${p.home}`, 0.3); for (const s of ['canopy', 'water', 'fire']) bind(`${s}:${p.siteId}`, 0.15); }
export function stepFilm(w: NativeCivilization, tick: number) {
  if (!FILM.on || tick % FILM.EVERY || !w.sites.length) return; const live = w.people.filter(p => p.diedAt === undefined), byId = new Map(w.people.map(p => [p.id, p])), from = w.filmAt ?? 0; w.filmAt = tick; const rows = (w.reactions ??= []);
  for (const p of live) { if (p.film) for (const k of Object.keys(p.film)) p.film[k] = (p.film[k] ?? 0) * FILM.DECAY; if (p.load) p.load *= FILM.LOAD; easeMind(p); if (p.tol) p.tol *= 0.995; }
  const bySite = new Map<string, NativePerson[]>(); for (const p of live) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const p of live) { ambient(w, p, tick, bySite.get(p.siteId) ?? []); if (!juvenile(p, tick) && p.film && !p.core) { p.core = Object.fromEntries(Object.entries(p.film).map(([k, v]) => [k, 0.5 * (v ?? 0)])); } if (p.core) for (const k of Object.keys(p.core)) p.core[k] = (p.core[k] ?? 0) * 0.9995; }
  if (MIND.on && tick % (FILM.EVERY * 5) === 0) { const rank = new Map<string, number>(); for (const ps of bySite.values()) { const sr = ps.map(p => [p.id, wealthOf(w, p)] as const).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])); sr.forEach(([id], i) => rank.set(id, sr.length > 1 ? i / (sr.length - 1) : 0.5)); }
    stepSelf(w, live, rank, { reflex: p => lensOf(w, p).reflexivity, sec: p => lensOf(w, p).security, deposit: (p, f, k) => put(p, f as any, k), slight: (p, o, a) => slight(w, p, o, a, 'film') }); }
  for (const e of eventsIn(w, from, tick, live)) { const p = byId.get(e.who); if (!p || p.diedAt !== undefined) continue; const L = lensOf(w, p), sec = L.security, pos = POS.has(e.cause);
    const M = mindOf(w, p), felt = e.mag * (0.5 + 0.7 * (1 - sec)) * (1 + (p.load ?? 0)) * (1 + 0.5 * appraisal(M, e.cause)), imp = impulse(p, M);
    const weak = !pos ? live.filter(q => q.id !== p.id && q.id !== e.ref && q.siteId === p.siteId && (q.home === p.home && p.home !== undefined || wealthOf(w, q) < wealthOf(w, p) * 0.6)).sort((a, b) => wealthOf(w, a) - wealthOf(w, b) || a.id.localeCompare(b.id))[0] : undefined;
    const wt: [Channel, number][] = [['discharge', (0.3 + 0.6 * sec * L.openness + (pos ? 1 : 0)) * (0.7 + 0.6 * M.drive.aff)], ['defer', pos ? 0 : (0.25 + 0.8 * (1 - L.reflexivity) * (1 - sec) + 0.5 * Math.min(1, p.tol ?? 0)) * (0.6 + 1.2 * imp)], ['displace', weak ? (0.15 + 0.9 * (1 - sec) * L.skepticism) * (1 + Math.max(0, -M.world.kind)) * (0.6 + 0.8 * M.drive.pow) : 0], ['form', (0.2 + 0.7 * L.dexterity * L.reflexivity) * (0.6 + M.drive.ach)]], tot = wt.reduce((a, x) => a + x[1], 0);
    let r = u(w, 'ch', p.id, e.t, e.ref ?? '', e.cause) * tot, ch: Channel = 'discharge'; for (const [k, x] of wt) { r -= x; if (r <= 0) { ch = k; break; } }
    let relief = 0.7 * felt, cost = 0, onto: string | undefined;
    if (ch === 'defer') { const tol = p.tol ?? 0; relief = felt * 0.9 / (1 + tol); cost = felt * FILM.INT * (1 + tol); p.tol = tol + FILM.TOL; p.load = (p.load ?? 0) + cost; }
    else if (ch === 'displace' && weak) { relief = 0.6 * felt; onto = weak.id; weak.load = (weak.load ?? 0) + 0.5 * felt; put(weak, { security: -0.05, credulity: -0.02 }, felt); slight(w, weak, p.id, 0.1 * felt, 'film'); }
    else if (ch === 'form') relief = 0.5 * felt;
    const left = Math.max(0, felt - relief); p.load = (p.load ?? 0) + 0.3 * left; p.mood = Math.max(-1, Math.min(1, (p.mood ?? 0) - 0.15 * left + (pos ? 0.1 * e.mag : 0)));
    if (JOY.on) { if (e.cause === 'birth' && e.ref) { const c = byId.get(e.ref); lifeEvent(w, p, 'birth', p.sex === 'female' || (p.sex === undefined && c?.parentIds?.[0] === p.id)); } else if (e.cause === 'loss' && e.what?.rel === 'kin' && e.ref && byId.get(e.ref)?.parentIds?.includes(p.id)) lifeEvent(w, p, 'childloss', false); }
    strike(p, e.ref, felt, pos ? 1 : -1); learnMind(p, M, e.cause, felt, pos);
    for (const q of live) if (q.id !== p.id && p.home !== undefined && q.home === p.home && juvenile(q, tick)) { put(q, { security: pos ? 0.01 : -0.02, ...(ch === 'displace' ? { skepticism: 0.02 } : ch === 'discharge' ? { openness: 0.01 } : ch === 'defer' ? { reflexivity: -0.01 } : {}) }, felt * 0.6); strike(q, p.id, felt * 0.3, pos ? 1 : -1); } // a child takes in how those at home meet what happens
    if (REGARD.on && e.ref) markRegard(w, p, e.ref, e.cause, felt, pos, e.t);
    const dep = put(p, DEP[e.cause], pos ? e.mag : felt), d2 = put(p, CHANNEL_DEP[ch], Math.max(0.3, felt)); for (const k of Object.keys(d2) as LensFacet[]) dep[k] = (dep[k] ?? 0) + (d2[k] ?? 0);
    rows.push({ t: e.t, who: p.id, site: p.siteId, cause: e.cause, ...(e.what ? { what: e.what } : {}), ...(e.ref ? { ref: e.ref } : {}), felt: Math.round(felt * 1000) / 1000, channel: ch, relief: Math.round(relief * 1000) / 1000, cost: Math.round(cost * 1000) / 1000, ...(onto ? { onto } : {}), dep }); }
  if (rows.length > FILM.KEEP) rows.splice(0, rows.length - FILM.KEEP);
}
export const reactionsOf = (w: NativeCivilization, id: string) => (w.reactions ?? []).filter(r => r.who === id);
