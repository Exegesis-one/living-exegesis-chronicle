// What is owned, and where it goes when its holder dies. Holdings are what a person has by her death: her store, the pieces she holds (native-works.ts), a dwelling she built (native-shelter.ts).
// Where they go is not a rule laid on a world: each place keeps a custom of weights over the grounds on which someone might have a claim (oldest child, youngest, the same sex as the dead, the mate, the one who cared,
// the household, the group, or the grave), and each time an estate passes the grounds the heir satisfied are strengthened (precedent, increasing returns, Arthur) and the others drift. Close contests
// leave a grudge in the one passed over, and the custom bends away from what was contested. Whether holdings divide or go whole is a second leaning that shares too small to live on push against and excluded heirs push for.
// Cost: one pass per death, over that place's kin. Wealth and disparity are read, never set. Engine posits are bounded numbers; the starting weights are each place's own hash, so no place begins with the same bent.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { slight } from './native-grievance';
import { standingOf } from './native-power';

export const PROPERTY = { on: false, MIN: 0.15, LOSS: 0.1, WIN: 1.12, DRIFT: 0.985, CAP: 4, CONTEST: 0.85, GRUDGE: 0.12, SMALL: 0.15, KEEP: 40 };
export type Ground = 'eldest' | 'youngest' | 'sameSex' | 'mate' | 'carer' | 'household' | 'commons' | 'grave';
export const GROUNDS: Ground[] = ['eldest', 'youngest', 'sameSex', 'mate', 'carer', 'household', 'commons', 'grave'];
export interface Custom { weights: Record<Ground, number>; split: number; n: number }
export interface Estate { id: string; tick: number; from: string; siteId: string; store: number; goods: number; home?: string; heirs: { id: string; share: number }[]; ground: Ground; contested?: string[] }
export interface Property { custom: Record<string, Custom>; estates: Estate[] }
export const cloneProperty = (x: Property | undefined): Property | undefined => x && { custom: Object.fromEntries(Object.entries(x.custom).map(([k, v]) => [k, { ...v, weights: { ...v.weights } }])), estates: x.estates.map(e => ({ ...e, heirs: e.heirs.map(h => ({ ...h })), ...(e.contested ? { contested: [...e.contested] } : {}) })) };
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const alive = (p: NativePerson) => p.diedAt === undefined;
const born = (p: NativePerson) => p.bornAt ?? -1;

/** A place's custom as it begins: its own hash gives each ground a different weight, and the grave and the group start faint. */
function customOf(w: NativeCivilization, siteId: string): Custom {
  const pr = (w.property ??= { custom: {}, estates: [] }); let c = pr.custom[siteId];
  if (!c) { const s = w.descent.seed; c = pr.custom[siteId] = { weights: Object.fromEntries(GROUNDS.map(g => [g, (g === 'commons' || g === 'grave' ? 0.2 : 0.6) + 0.8 * u(s, 'ground', siteId, g)])) as Record<Ground, number>, split: 0.2 + 0.6 * u(s, 'split', siteId), n: 0 }; }
  return c;
}
/** How close a claimant is to the dead: child 1, mate 0.8, parent 0.6, sibling 0.5, grandchild 0.4, any other tie of blood or warmth less. */
function kinDegree(w: NativeCivilization, d: NativePerson, q: NativePerson): number {
  if (q.parentIds?.includes(d.id)) return 1;
  if ((w.bonds ?? []).some(b => (b.a === d.id && b.b === q.id) || (b.b === d.id && b.a === q.id))) return 0.8;
  if (d.parentIds?.includes(q.id)) return 0.6;
  if (d.parentIds?.some(x => q.parentIds?.includes(x))) return 0.5;
  const by = new Map(w.people.map(p => [p.id, p])); if (q.parentIds?.some(x => by.get(x)?.parentIds?.includes(d.id))) return 0.4;
  return 0;
}
export const wealthOf = (w: NativeCivilization, p: NativePerson) => (p.store ?? 0) + 0.4 * (w.works?.artifacts ?? []).filter(a => a.holder === p.id && a.worn < 1).length + Object.values(w.shelters?.at ?? {}).filter(s => s.owner === p.id).reduce((t, s) => t + s.quality, 0);

/** Called once when a person dies: her holdings pass by her place's custom, and the custom learns from how it went. */
export function bequeath(w: NativeCivilization, d: NativePerson) {
  if (!PROPERTY.on) return;
  const goods = (w.works?.artifacts ?? []).filter(a => a.holder === d.id && a.worn < 1), owned = Object.values(w.shelters?.at ?? {}).filter(s => s.owner === d.id), store = d.store ?? 0, value = store + 0.4 * goods.length + owned.reduce((t, s) => t + s.quality, 0);
  if (value < PROPERTY.MIN) return;
  const pr = (w.property ??= { custom: {}, estates: [] }), cu = customOf(w, d.siteId), here = w.people.filter(p => alive(p) && p.id !== d.id && p.siteId === d.siteId);
  const cands = here.map(q => ({ q, kin: kinDegree(w, d, q), warm: c01(((w.affinity ?? {})[`${q.id}>${d.id}`] ?? 0) / 2), house: d.home !== undefined && q.home === d.home })).filter(x => x.kin > 0 || x.warm > 0.3 || x.house);
  const order = [...cands].sort((a, b) => born(a.q) - born(b.q)), rank = (x: typeof cands[number]) => cands.length > 1 ? order.indexOf(x) / (cands.length - 1) : 0.5;
  const feat = (x: typeof cands[number]): Record<Ground, number> => ({ eldest: 1 - rank(x), youngest: rank(x), sameSex: x.q.sex !== undefined && x.q.sex !== 'clone' && x.q.sex === d.sex ? 1 : 0, mate: x.kin === 0.8 ? 1 : 0, carer: x.warm, household: x.house ? 1 : 0, commons: 0, grave: 0 });
  const seed = w.descent.seed, W = cu.weights, tot = GROUNDS.reduce((t, g) => t + W[g], 0);
  let ground: Ground, heirs: { id: string; share: number }[] = [], contested: string[] = [];
  const roll = u(seed, 'estate', d.id, w.ticks);
  if (roll < W.grave / tot) { ground = 'grave'; }
  else if (roll < (W.grave + W.commons) / tot || !cands.length) { ground = 'commons'; const near = [...here].sort((a, b) => (w.affinity?.[`${b.id}>${d.id}`] ?? 0) - (w.affinity?.[`${a.id}>${d.id}`] ?? 0)).slice(0, 6); heirs = near.map(p => ({ id: p.id, share: 1 / near.length })); }
  else {
    const gs = GROUNDS.filter(g => g !== 'commons' && g !== 'grave'), scored = cands.map(x => { const f = feat(x); return { x, f, s: gs.reduce((t, g) => t + W[g] * f[g], 0) / gs.reduce((t, g) => t + W[g], 0) + 0.6 * x.kin + 0.1 * u(seed, 'tie', d.id, x.q.id, w.ticks) }; }).sort((a, b) => b.s - a.s), top = scored[0]!;
    const k = u(seed, 'divide', d.id, w.ticks) < cu.split ? Math.min(4, scored.filter(y => y.s >= 0.7 * top.s).length) : 1, win = scored.slice(0, k);
    heirs = win.map(y => ({ id: y.x.q.id, share: 1 / k }));
    ground = gs.reduce((b, g) => (W[g] * top.f[g] > W[b] * top.f[b] ? g : b), gs[0]!);
    const rival = scored[k]; if (rival && rival.s >= PROPERTY.CONTEST * top.s && k === 1) { contested = [rival.x.q.id]; slight(w, rival.x.q, top.x.q.id, PROPERTY.GRUDGE * Math.min(1, value / 2), `estate:${d.id}`); for (const g of gs) if (rival.f[g] > 0.5 && top.f[g] < 0.5) W[g] *= 0.95; }
    for (const g of GROUNDS) W[g] *= PROPERTY.DRIFT; for (const g of gs) { const mean = scored.reduce((t, y) => t + y.f[g], 0) / scored.length; if (top.f[g] > 0.8 && top.f[g] - mean > 0.2) W[g] = Math.min(PROPERTY.CAP, W[g] * PROPERTY.WIN); } // only a ground that told the winner from the rest is learned from
    cu.split = c01(cu.split + (k > 1 && value / k < PROPERTY.SMALL ? -0.1 : 0) + (contested.length && k === 1 ? 0.05 : 0) + (k === 1 && !contested.length ? -0.03 : 0));
  }
  if (ground === 'grave' || ground === 'commons') { W[ground] = Math.min(PROPERTY.CAP, W[ground] * PROPERTY.WIN); if (contested.length) W.commons *= 1.0; }
  cu.n++;
  const got = (id: string) => w.people.find(p => p.id === id)!;
  if (ground !== 'grave' && heirs.length) {
    for (const h of heirs) { const p = got(h.id); p.store = Math.min(8, (p.store ?? 0) + store * (1 - PROPERTY.LOSS) * h.share); p.heired = (p.heired ?? 0) + value * h.share; }
    goods.forEach((a, i) => { a.holder = heirs[i % heirs.length]!.id; });
    for (const s of owned) { s.owner = heirs[0]!.id; const p = got(heirs[0]!.id); if (!p.home || !w.shelters?.at[p.home]) p.home = s.id; }
  } else { for (const a of goods) a.holder = undefined; for (const s of owned) s.owner = undefined; }
  d.store = 0;
  pr.estates.push({ id: `estate:${d.id}`, tick: w.ticks, from: d.id, siteId: d.siteId, store: +store.toFixed(2), goods: goods.length, ...(owned[0] ? { home: owned[0].id } : {}), heirs, ground, ...(contested.length ? { contested } : {}) });
  if (pr.estates.length > PROPERTY.KEEP * 20) pr.estates.splice(0, pr.estates.length - PROPERTY.KEEP * 20);
  w.records.push({ id: `estate:${d.id}`, parents: [d.id, ...heirs.map(h => h.id)], step: w.ticks, domain: 'usage', process: ground === 'grave' ? 'goods laid with the dead' : ground === 'commons' ? 'goods shared among the living' : 'goods passed on', parts: ['tether'], values: { value: +value.toFixed(2), heirs: heirs.length, contested: contested.length }, reason: 'What a person held did not vanish at her death: her place had a way of passing it, learned from how it was passed before.' });
}
const LABEL: Record<Ground, string> = { eldest: 'to the eldest', youngest: 'to the youngest', sameSex: 'from like to like', mate: 'to the mate', carer: 'to the one who cared', household: 'to the household', commons: 'shared among the living', grave: 'laid with the dead' };
/** A place's rule as it now stands: the grounds that weigh most, and whether holdings divide. Read-only. */
export function ruleOf(w: NativeCivilization, siteId: string): { leading: Ground[]; label: string; divides: boolean; n: number } | undefined {
  const c = w.property?.custom[siteId]; if (!c || !c.n) return undefined;
  const top = [...GROUNDS].sort((a, b) => c.weights[b] - c.weights[a]).slice(0, 2);
  return { leading: top, label: `${LABEL[top[0]!]}${c.weights[top[1]!] > 0.8 * c.weights[top[0]!] ? `, and ${LABEL[top[1]!]}` : ''}, ${c.split > 0.5 ? 'divided' : 'whole'}`, divides: c.split > 0.5, n: c.n };
}
const gini = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), n = s.length, t = s.reduce((a, b) => a + b, 0); return n && t > 0 ? s.reduce((a, x, i) => a + (2 * (i + 1) - n - 1) * x, 0) / (n * t) : 0; };
/** Disparity as it stands, by place, with how much of what people hold came by inheritance. Read-only. */
export function propertyReport(w: NativeCivilization) {
  const live = w.people.filter(alive), by: Record<string, NativePerson[]> = {}; for (const p of live) (by[p.siteId] ??= []).push(p);
  const sites = Object.entries(by).filter(([, ps]) => ps.length >= 4).map(([s, ps]) => { const wl = ps.map(p => wealthOf(w, p)), all = wl.reduce((a, b) => a + b, 0), top = [...wl].sort((a, b) => b - a).slice(0, Math.max(1, Math.round(ps.length / 10))).reduce((a, b) => a + b, 0); return { site: s, n: ps.length, gini: +gini(wl).toFixed(2), topTenth: all > 0 ? +(top / all).toFixed(2) : 0, rule: ruleOf(w, s)?.label }; });
  const est = w.property?.estates ?? [], by2: Record<string, number> = {}; for (const e of est) by2[e.ground] = (by2[e.ground] ?? 0) + 1;
  return { world: +gini(live.map(p => wealthOf(w, p))).toFixed(2), sites, estates: est.length, contested: est.filter(e => e.contested).length, grounds: by2, heirsShare: live.length ? +(live.filter(p => (p.heired ?? 0) > 0).length / live.length).toFixed(2) : 0 };
}
