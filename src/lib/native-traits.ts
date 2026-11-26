// Traits the first batteries found missing (default off, `TRAITS.on`): diligence/impulsivity, envy, jealousy, gratitude, loyalty, grief. None is given to anyone.
// Diligence and impulsivity come from how her days go (does she stay on one task from one stretch to the next, or flit); each then pulls her next days the way it came (a feedback, as in native-develop).
// Envy: the gap above her among those who are not her friends. Jealousy: a friend turning warmer to a third than to her. Gratitude: what was done for her. Loyalty: staying by a bonded one who is in need.
// Grief: losing someone she was bonded to or kin to; it fades and, while it lasts, slows her days. Scholarship (from memory): Aristotle Rhetoric II (envy of equals), Smith TMS, Parrott & Smith on envy/jealousy, McCullough on gratitude,
// Bowlby/Bonanno on grief, Duckworth on grit, Barratt on impulsivity, Roberts on conscientiousness.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { juvenile } from './native-grammar';
import { lensOf } from './native-inner';

export const TRAITS = { on: false, EVERY: 40, RATE: 0.25, DIL: 0.6, IMP: 0.4, ENVY: 0.4, SPITE: 0.4, GRAT: 0.3, LOYAL: 0.2, GIVE: 0.04, GRIEF: 0.5, FADE: 0.88, MOURN: 0.3, SAY: 0.3 };
export const TRSTATS = { steps: 0, grieved: 0, gave: 0, thanked: 0, spited: 0, said: {} as Record<string, number>, mean: {} as Record<string, number> };
export interface Traits { last?: Record<string, number>; top?: string; dil: number; imp: number; envy: number; jeal: number; grat: number; loyal: number; grief: number; forg: number; spite: number; cre: number; give: number; live: number; art: number; perf: number; mourned?: string[] }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:trt:${k.join(':')}`) % 100000) / 100000;
const blank = (): Traits => ({ dil: 0, imp: 0, envy: 0, jeal: 0, grat: 0, loyal: 0, grief: 0, forg: 0, spite: 0, cre: 0, give: 0, live: 0, art: 0, perf: 0 });
export const trOf = (p: NativePerson): Traits => (p.tr ??= blank());
const ema = (a: number, s: number) => a + TRAITS.RATE * (s - a);
const note = (p: NativePerson, tick: number, kind: string, withId?: string) => { const r = (p.dayRing ??= []); if (r.some(x => x.kind === kind && tick - x.t < 600)) return; r.push({ t: tick, kind, ...(withId ? { with: withId } : {}) }); if (r.length > 8) r.shift(); TRSTATS.said[kind] = (TRSTATS.said[kind] ?? 0) + 1; };
const kinOf = (p: NativePerson, q: NativePerson) => !!(p.parentIds?.includes(q.id) || q.parentIds?.includes(p.id) || (p.parentIds ?? []).some(id => q.parentIds?.includes(id)));
const GRIEVED = ['eat', 'rest'];
/** How her traits bend the share of her day an act gets. Centred on the world's mean so the world sets what is ordinary. */
export function traitMult(p: NativePerson, kind: string): number {
  const t = p.tr; if (!TRAITS.on || !t) return 1; const m = TRSTATS.mean, dil = t.dil - (m['dil'] ?? 0), imp = t.imp - (m['imp'] ?? 0);
  let x = 1; if (kind === t.top) x *= Math.max(0.4, 1 + TRAITS.DIL * dil - TRAITS.IMP * imp); else if (!GRIEVED.includes(kind)) x *= Math.max(0.6, 1 - 0.3 * dil + 0.3 * imp);
  if (t.grief > 0.05) x *= kind === 'rest' ? 1 + t.grief : kind === 'work' || kind === 'play' || kind === 'greet' ? 1 - 0.5 * t.grief : 1;
  return x;
}
export function stepTraits(w: NativeCivilization, tick: number) {
  if (!TRAITS.on || tick % TRAITS.EVERY) return; TRSTATS.steps++;
  const live = w.people.filter(p => p.diedAt === undefined), aff = (w.affinity ??= {}), by = new Map<string, NativePerson[]>(); for (const p of live) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const dead = w.people.filter(p => p.diedAt !== undefined && (p.diedAt as number) > tick - 2 * TRAITS.EVERY);
  const a = (x: string, y: string) => aff[`${x}>${y}`] ?? 0;
  for (const p of live) {
    if (juvenile(p, tick)) continue; const t = (p.tr ??= blank()), here = (by.get(p.siteId) ?? []).filter(q => q.id !== p.id && !juvenile(q, tick));
    // days: stayed with one task, or flitted
    const cur = { ...(p.days ?? {}) }, last = t.last ?? cur, d: Record<string, number> = {}; let tot = 0, top = '', topN = 0;
    for (const k of Object.keys(cur)) { if (GRIEVED.includes(k)) continue; const n = Math.max(0, cur[k]! - (last[k] ?? 0)); d[k] = n; tot += n; if (n > topN) { topN = n; top = k; } }
    t.last = cur; if (tot > 0) { const share = topN / tot, same = top === t.top; t.dil = ema(t.dil, same ? share : 0.2 * share); t.imp = ema(t.imp, same ? 0 : 1 - share + 0.3); t.top = top; t.give = ema(t.give, (d['share'] ?? 0) / tot); t.live = ema(t.live, ((d['play'] ?? 0) + (d['greet'] ?? 0)) / tot); t.art = ema(t.art, (d['mark'] ?? 0) / tot); t.perf = ema(t.perf, same ? Math.min(1, (p.work?.[top] ?? 0) / 10) * share : 0); }
    // envy: the nearest above her among those she is not warm to
    const above = here.filter(q => !kinOf(p, q) && a(p.id, q.id) < 0.3 && (q.store ?? 0.4) > (p.store ?? 0.4)).map(q => (q.store ?? 0.4) - (p.store ?? 0.4)).sort((x, y) => x - y)[0] ?? 0; t.envy = ema(t.envy, Math.min(1, above * 2) * (1 + TRAITS.ENVY * (1 - (p.store ?? 0.4))));
    // jealousy: a friend of hers warmer to a third than to her
    let jl = 0; for (const q of here) { const mine = a(p.id, q.id); if (mine < 0.3 || a(q.id, p.id) < 0.2) continue; for (const r of here) if (r.id !== q.id && a(q.id, r.id) > a(q.id, p.id) + 0.1) jl = Math.max(jl, mine * (a(q.id, r.id) - a(q.id, p.id))); } t.jeal = ema(t.jeal, Math.min(1, jl * 1.5));
    // gratitude: what others did for her this stretch
    let gave: string | undefined; for (const q of here) for (const x of q.dayRing ?? []) if (x.with === p.id && (x.kind === 'share' || x.kind === 'teach') && tick - x.t <= 2 * TRAITS.EVERY) gave = q.id;
    t.grat = gave ? Math.min(1, t.grat + TRAITS.GRAT) : t.grat * 0.9; if (gave) { aff[`${p.id}>${gave}`] = Math.min(1, a(p.id, gave) + 0.03); TRSTATS.thanked++; if (t.grat > 0.3) note(p, tick, 'grat', gave); }
    // loyalty: stays by a bonded one who is poor, at some cost
    const needy = here.find(q => a(p.id, q.id) > 0.4 && a(q.id, p.id) > 0.3 && (q.store ?? 0.4) < 0.25 && (p.store ?? 0.4) > 0.4); if (needy) { t.loyal = Math.min(1, t.loyal + TRAITS.LOYAL * (0.5 + a(p.id, needy.id))); const amt = Math.min(TRAITS.GIVE, 0.3 * ((p.store ?? 0.4) - 0.4)); p.store = (p.store ?? 0.4) - amt; needy.store = (needy.store ?? 0.4) + amt; TRSTATS.gave++; if (t.loyal > 0.3) note(p, tick, 'loyal', needy.id); } else t.loyal *= 0.97;
    // grief: someone close has died
    t.grief *= TRAITS.FADE; for (const q of dead) { if (t.mourned?.includes(q.id)) continue; const bond = Math.max(a(p.id, q.id), kinOf(p, q) ? 0.6 : 0); if (bond < TRAITS.MOURN) continue; (t.mourned ??= []).push(q.id); t.grief = Math.min(1, t.grief + TRAITS.GRIEF * bond); TRSTATS.grieved++; note(p, tick, 'grief', q.id); }
    // forgiveness: how fast a grudge is let go (reflexive, warm, kind people let go sooner); spite: the envious and hard strike at the one above
    const L = lensOf(w, p), kind = Math.tanh(p.bent?.['kind'] ?? 0), gr = (p.grudge ??= {}); let fs = 0, nf = 0;
    for (const [qid, g] of Object.entries(gr)) { if (g <= 0.02) continue; const rate = 0.02 + 0.1 * L.reflexivity + 0.1 * c01(a(p.id, qid)) + 0.05 * Math.max(0, kind); gr[qid] = g * (1 - rate); fs += rate; nf++; if (g > 0.15 && gr[qid]! <= 0.15 && u(w, 'fg', p.id, qid, tick) < 0.5) note(p, tick, 'forgave', qid); }
    if (nf) t.forg = ema(t.forg, fs / nf);
    t.spite *= 0.9; if (t.envy > TRAITS.SPITE && kind < (TRSTATS.mean['kind'] ?? 0) && (p.store ?? 0.4) > 0.15) { const tg = here.filter(q => !kinOf(p, q) && a(p.id, q.id) < 0.3 && (q.store ?? 0.4) > (p.store ?? 0.4)).sort((x, y) => (y.store ?? 0.4) - (x.store ?? 0.4))[0]; if (tg && u(w, 'sp', p.id, tick) < 0.3 * t.envy) { p.store = (p.store ?? 0.4) - 0.02; tg.store = Math.max(0, (tg.store ?? 0.4) - 0.05); aff[`${tg.id}>${p.id}`] = a(tg.id, p.id) - 0.05; (tg.grudge ??= {})[p.id] = Math.min(1, (tg.grudge[p.id] ?? 0) + 0.1); t.spite = Math.min(1, t.spite + 0.3); TRSTATS.spited++; note(p, tick, 'spite', tg.id); } }
    t.cre *= 0.97;
    if (t.envy > 0.35 && u(w, 'env', p.id, tick) < TRAITS.SAY * t.envy) { const tgt = here.filter(q => (q.store ?? 0.4) > (p.store ?? 0.4) && !kinOf(p, q)).sort((x, y) => (x.store ?? 0.4) - (y.store ?? 0.4))[0]; if (tgt) note(p, tick, 'envy', tgt.id); }
    if (t.jeal > 0.5) { const q = here.find(q => a(p.id, q.id) > 0.3); if (q) note(p, tick, 'jeal', q.id); }
    if (t.dil > 0.6 && t.top && u(w, 'dil', p.id, tick) < TRAITS.SAY * 0.5) note(p, tick, 'steady'); if (t.imp > 0.7 && u(w, 'imp', p.id, tick) < TRAITS.SAY * 0.5) note(p, tick, 'fickle');
  }
  const ts = live.map(p => p.tr).filter(Boolean) as Traits[]; TRSTATS.mean['kind'] = live.length ? live.reduce((s, p) => s + Math.tanh(p.bent?.['kind'] ?? 0), 0) / live.length : 0; for (const k of ['dil', 'imp', 'envy', 'jeal', 'grat', 'loyal', 'grief', 'forg', 'spite', 'cre', 'give', 'live', 'art', 'perf'] as const) TRSTATS.mean[k] = ts.length ? ts.reduce((s, x) => s + x[k], 0) / ts.length : 0;
}
