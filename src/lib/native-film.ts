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
import { wealthOf } from './native-property';

export const FILM = { on: false, EVERY: 20, DECAY: 0.995, CAP: 0.35, LOAD: 0.96, TOL: 0.15, INT: 0.4, KEEP: 6000 };
export type Channel = 'discharge' | 'defer' | 'displace' | 'form';
export type Cause = 'loss' | 'betrayal' | 'shame' | 'rejection' | 'rivalry' | 'kindness' | 'gain' | 'failure';
export interface Reaction { t: number; who: string; site: string; cause: Cause; /** the one who moved her */ ref?: string; felt: number; channel: Channel; relief: number; /** what came back later */ cost: number; /** whom she put it on */ onto?: string; /** what it left on her lens */ dep: Partial<Record<LensFacet, number>> }
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:film:${k.join(':')}`) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
interface Ev { t: number; who: string; cause: Cause; ref?: string; mag: number }
/** What happened to whom since the last look, read from the records other layers keep. */
function eventsIn(w: NativeCivilization, from: number, to: number, live: NativePerson[]): Ev[] {
  const out: Ev[] = [], adv = w.advantage ?? [];
  for (let i = adv.length - 1; i >= 0 && adv[i]!.t > from; i--) { const m = adv[i]!; if (m.t > to) continue;
    if (m.kind === 'betrayed' && m.vs) { out.push({ t: m.t, who: m.vs, cause: 'betrayal', ref: m.who, mag: 0.9 }); out.push({ t: m.t, who: m.who, cause: 'gain', ref: m.vs, mag: 0.3 }); }
    else if (m.kind === 'exposed' && m.vs) { out.push({ t: m.t, who: m.who, cause: 'shame', ref: m.vs, mag: 0.6 }); out.push({ t: m.t, who: m.vs, cause: 'betrayal', ref: m.who, mag: 0.7 }); }
    else if (m.kind === 'withheld' && m.vs) out.push({ t: m.t, who: m.vs, cause: 'rejection', ref: m.who, mag: 0.35 });
    else if ((m.kind === 'display' || m.kind === 'exceed') && m.vs) out.push({ t: m.t, who: m.vs, cause: 'rivalry', ref: m.who, mag: m.kind === 'display' ? 0.2 : 0.15 });
    else if (m.kind === 'prospered' && m.vs) { out.push({ t: m.t, who: m.who, cause: 'kindness', ref: m.vs, mag: 0.4 }); out.push({ t: m.t, who: m.vs, cause: 'kindness', ref: m.who, mag: 0.4 }); } }
  const co = w.counsel ?? []; for (let i = co.length - 1; i >= 0 && co[i]!.t > from; i--) { const c = co[i]!; if (c.t > to) continue; if (c.result === 'worse' || c.result === 'misread') out.push({ t: c.t, who: c.asker, cause: 'failure', ref: c.advisor, mag: 0.25 }); else if (c.result === 'better') { out.push({ t: c.t, who: c.asker, cause: 'gain', ref: c.advisor, mag: 0.2 }); out.push({ t: c.t, who: c.advisor, cause: 'gain', ref: c.asker, mag: 0.1 }); } }
  const aff = w.affinity ?? {}; for (const d of w.people) if (d.diedAt !== undefined && d.diedAt > from && d.diedAt <= to) for (const p of live) { const a = aff[`${p.id}>${d.id}`] ?? 0; if (p.siteId === d.siteId && (a > 0.25 || p.home !== undefined && p.home === d.home)) out.push({ t: d.diedAt, who: p.id, cause: 'loss', ref: d.id, mag: 0.3 + 0.7 * c01(a) }); }
  return out;
}
const DEP: Record<Cause, Partial<Record<LensFacet, number>>> = {
  betrayal: { credulity: -0.06, skepticism: 0.06, security: -0.04 }, shame: { security: -0.05, reflexivity: 0.03 }, rejection: { openness: -0.02, security: -0.02 }, rivalry: { skepticism: 0.015 },
  kindness: { security: 0.04, credulity: 0.02, openness: 0.02 }, gain: { security: 0.02, openness: 0.005 }, failure: { reflexivity: 0.03, security: -0.02, credulity: -0.02 }, loss: { reflexivity: 0.04, anticipation: 0.05, security: -0.03 },
};
const CHANNEL_DEP: Record<Channel, Partial<Record<LensFacet, number>>> = { discharge: { security: 0.01 }, defer: { reflexivity: -0.02 }, displace: { skepticism: 0.02 }, form: { reflexivity: 0.015, openness: 0.01 } };
function put(p: NativePerson, dep: Partial<Record<LensFacet, number>>, k: number): Partial<Record<LensFacet, number>> { const f = (p.film ??= {}), got: Partial<Record<LensFacet, number>> = {}; for (const a of LENS_FACETS) { const d = dep[a]; if (!d) continue; const x = d * k; f[a] = Math.max(-FILM.CAP, Math.min(FILM.CAP, (f[a] ?? 0) + x)); got[a] = Math.round(x * 1000) / 1000; } return got; }
export function stepFilm(w: NativeCivilization, tick: number) {
  if (!FILM.on || tick % FILM.EVERY || !w.sites.length) return; const live = w.people.filter(p => p.diedAt === undefined), byId = new Map(w.people.map(p => [p.id, p])), from = w.filmAt ?? 0; w.filmAt = tick; const rows = (w.reactions ??= []);
  for (const p of live) { if (p.film) for (const k of Object.keys(p.film)) p.film[k] = (p.film[k] ?? 0) * FILM.DECAY; if (p.load) p.load *= FILM.LOAD; if (p.tol) p.tol *= 0.995; }
  for (const e of eventsIn(w, from, tick, live)) { const p = byId.get(e.who); if (!p || p.diedAt !== undefined) continue; const L = lensOf(w, p), sec = L.security, pos = e.cause === 'kindness' || e.cause === 'gain';
    const felt = e.mag * (0.5 + 0.7 * (1 - sec)) * (1 + (p.load ?? 0));
    const weak = !pos ? live.filter(q => q.id !== p.id && q.id !== e.ref && q.siteId === p.siteId && (q.home === p.home && p.home !== undefined || wealthOf(w, q) < wealthOf(w, p) * 0.6)).sort((a, b) => wealthOf(w, a) - wealthOf(w, b) || a.id.localeCompare(b.id))[0] : undefined;
    const wt: [Channel, number][] = [['discharge', 0.3 + 0.6 * sec * L.openness + (pos ? 1 : 0)], ['defer', pos ? 0 : 0.25 + 0.8 * (1 - L.reflexivity) * (1 - sec) + 0.5 * Math.min(1, p.tol ?? 0)], ['displace', weak ? 0.15 + 0.9 * (1 - sec) * L.skepticism : 0], ['form', 0.2 + 0.7 * L.dexterity * L.reflexivity]], tot = wt.reduce((a, x) => a + x[1], 0);
    let r = u(w, 'ch', p.id, e.t, e.ref ?? '', e.cause) * tot, ch: Channel = 'discharge'; for (const [k, x] of wt) { r -= x; if (r <= 0) { ch = k; break; } }
    let relief = 0.7 * felt, cost = 0, onto: string | undefined;
    if (ch === 'defer') { const tol = p.tol ?? 0; relief = felt * 0.9 / (1 + tol); cost = felt * FILM.INT * (1 + tol); p.tol = tol + FILM.TOL; p.load = (p.load ?? 0) + cost; }
    else if (ch === 'displace' && weak) { relief = 0.6 * felt; onto = weak.id; weak.load = (weak.load ?? 0) + 0.5 * felt; put(weak, { security: -0.05, credulity: -0.02 }, felt); slight(w, weak, p.id, 0.1 * felt, 'film'); }
    else if (ch === 'form') relief = 0.5 * felt;
    const left = Math.max(0, felt - relief); p.load = (p.load ?? 0) + 0.3 * left; p.mood = Math.max(-1, Math.min(1, (p.mood ?? 0) - 0.15 * left + (pos ? 0.1 * e.mag : 0)));
    const dep = put(p, DEP[e.cause], pos ? e.mag : felt), d2 = put(p, CHANNEL_DEP[ch], Math.max(0.3, felt)); for (const k of Object.keys(d2) as LensFacet[]) dep[k] = (dep[k] ?? 0) + (d2[k] ?? 0);
    rows.push({ t: e.t, who: p.id, site: p.siteId, cause: e.cause, ...(e.ref ? { ref: e.ref } : {}), felt: Math.round(felt * 1000) / 1000, channel: ch, relief: Math.round(relief * 1000) / 1000, cost: Math.round(cost * 1000) / 1000, ...(onto ? { onto } : {}), dep }); }
  if (rows.length > FILM.KEEP) rows.splice(0, rows.length - FILM.KEEP);
}
export const reactionsOf = (w: NativeCivilization, id: string) => (w.reactions ?? []).filter(r => r.who === id);
