// Goals that form (default off, `INTENT.on`). A person watches the quantities of the things she is tied to (her children, her partner,
// her parents, herself, the ground of her home) and keeps a running expectation of each. When one falls below what she has come to expect
// there is a GAP; whether a gap becomes a goal, and how strongly, comes from three things already in the record, not from a list of goals:
//   - the TIE: what she is to the referent (a parent's child, her bond, an old parent, herself, her place), and how she stands with them;
//   - the PREDISPOSITION: her cohesion locus for what concerns another, her harvest locus for her own want, scaled by her manipulation (can she act on things);
//   - the LENS: acuity (does she notice), and security (a secure person stays with a worry, an insecure one drops it).
// A goal records its referent, the quantity, the gap when it formed, its strength, and the tie, locus and lens facet it came from, so it can be
// traced. Nothing here acts: this step only forms, keeps and closes goals so that what forms can be measured. A goal closes when the gap is
// gone (met), when its referent dies, or when it has gone slack (lapsed). The quantities and rates are this engine's posits, bounded.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express } from './native-temperament';
import { lensOf } from './native-inner';
import { hash, rng } from './library';
import { forage } from './native-ecology';
import { FORAGE } from './native-foraging';
import { STORE_CAP } from './native-kinship';
import { juvenile } from './native-grammar';
import { kindsNear } from './native-nearby';
import { propsOf, refined, effectOfProduct, METHODS, type Product } from './native-products';
import type { Method } from './native-preparation';
const MAKE_METHODS: Method[] = METHODS.filter(m => m !== 'raw');

export const INTENT = { on: false, /** she keeps the acts her own record says worked for this want and tries them again beside new draws (selection by benefit); the best she has found stays in reach */ pick: false, KEEP: 3, /** step 4: she may make something from a kind at hand to meet a goal */ make: false, MAKECOST: 0.03, /** step 2: she acts on a goal, choosing the act her own record links to moving the quantity */ act: false, GIVE: 0.25, EXPLORE: 0.1, LEARN: 0.3, SEEN: 0.03, EVERY: 8, EMA: 0.12, GAP: 0.12, MAX: 3, RATE: 0.6, MET: 0.4, SLACK: 400, WARM: 40, /** checks in a row a gap must hold before it can become a goal (a passing dip is not one) */ HOLD: 3 };
const SCALE: Partial<Record<Qty, number>> = { mood: 0.5 };
export type Qty = 'store' | 'health' | 'mood' | 'plants' | 'clean';
export type Tie = 'child' | 'partner' | 'parent' | 'self' | 'place';
export interface Goal { ref: string; q: Qty; tick: number; gap: number; str: number; tie: Tie; locus: 'cohesion' | 'harvest'; facet: 'acuity'; sec: number; tries?: number; last?: { a: Act; tick: number; before: number; snap: Record<string, number> }; closed?: { tick: number; how: 'met' | 'lapsed' | 'dead' } }
export type Act = string; // 'give', 'gather', or `make:<method>:<kind>`
const ACTS: Act[] = ['give', 'gather'];
/** What she has found each act does to each kind of quantity of each tie: the running average of the change she saw after trying it, less what that quantity does by itself (so it can be negative: an act can cost). */
export interface Means { s: number; n: number }
export const meansOf = (p: NativePerson) => ((p as unknown as { means?: Record<string, Means> }).means ??= {});
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:intent:${k.join(':')}`) % 100000) / 100000;
const TIE: Record<Tie, number> = { child: 1, partner: 0.7, parent: 0.6, self: 0.8, place: 0.4 };

interface Ref { id: string; tie: Tie; at: (q: Qty) => number | undefined }
/** What she is tied to, read from the record: living children and parents by parent edges, her unended bond, herself, and the ground of her home. */
function refsOf(w: NativeCivilization, p: NativePerson): Ref[] {
  const out: Ref[] = [{ id: p.id, tie: 'self', at: q => q === 'store' ? p.store : q === 'health' ? p.health : q === 'mood' ? p.mood : undefined }];
  const live = (q: NativePerson) => ({ at: (k: Qty) => k === 'store' ? q.store : k === 'health' ? q.health : k === 'mood' ? q.mood : undefined });
  for (const q of w.people) { if (q.diedAt !== undefined || q.id === p.id) continue;
    if (q.parentIds?.includes(p.id)) out.push({ id: q.id, tie: 'child', ...live(q) });
    else if (p.parentIds?.includes(q.id)) out.push({ id: q.id, tie: 'parent', ...live(q) }); }
  for (const b of w.bonds ?? []) { if (b.endedAt || (b.a !== p.id && b.b !== p.id)) continue; const q = w.people.find(x => x.id === (b.a === p.id ? b.b : b.a)); if (q && q.diedAt === undefined) out.push({ id: q.id, tie: 'partner', ...live(q) }); }
  const e = w.eco?.sites[p.siteId]; if (e) out.push({ id: p.siteId, tie: 'place', at: q => q === 'plants' ? e.plants / Math.max(0.05, e.kp) : q === 'clean' ? 1 - e.dirt : undefined });
  return out;
}
const QTY: Record<Tie, Qty[]> = { child: ['store', 'health', 'mood'], parent: ['store', 'health'], partner: ['store', 'health', 'mood'], self: ['store', 'health', 'mood'], place: ['plants', 'clean'] };
/** Her running expectation of a referent's quantity, kept on her (only when goals are on). */
const watchOf = (p: NativePerson) => ((p as unknown as { watch?: Record<string, number> }).watch ??= {});
const stateOf = (p: NativePerson) => ((p as unknown as { drift?: { d: Record<string, number>; prev: Record<string, number> } }).drift ??= { d: {}, prev: {} });
export const goalsOf = (p: NativePerson): Goal[] => ((p as unknown as { goals?: Goal[] }).goals ??= []);
export const STATS = { noProps: 0 as number | undefined, kept: 0 as number | undefined, gain: 0 as number | undefined, repeat: 0 as number | undefined, repeatGain: 0 as number | undefined, made: 0, elastic: 0, sweet: 0, err: [] as number[], incidental: 0, harm: 0, acts: {} as Record<string, number>, worked: {} as Record<string, number>, life: [] as number[], formed: 0, met: 0, lapsed: 0, dead: 0, byTie: {} as Record<string, number>, byQty: {} as Record<string, number>, surprise: 0 };

export function stepIntent(w: NativeCivilization, tick: number) {
  if (!INTENT.on || tick % INTENT.EVERY) return;
  for (const p of w.people) {
    if (p.diedAt !== undefined || tick - (p.bornAt ?? 0) < INTENT.WARM) continue;
    const watch = watchOf(p), goals = goalsOf(p), refs = refsOf(w, p), lens = lensOf(w, p), care = express(w, p, 'cohesion'), own = express(w, p, 'harvest'), act = express(w, p, 'manipulation');
    // what each quantity does by itself between checks (only intervals with no act of hers in them), so an act is judged against that
    { const st = stateOf(p), acted = goals.some(g => !g.closed && g.last), cur: Record<string, number> = {}; for (const r of refs) for (const q of QTY[r.tie]) { const v = r.at(q); if (v !== undefined) cur[`${r.id}|${q}`] = v; }
      if (!acted) for (const [k, v] of Object.entries(cur)) { const pv = st.prev[k]; if (pv !== undefined) st.d[k] = (st.d[k] ?? 0) + 0.1 * ((v - pv) - (st.d[k] ?? 0)); }
      st.prev = cur; }
    // close what is over
    for (const g of goals) { if (g.closed) continue; const r = refs.find(x => x.id === g.ref); if (!r) { g.closed = { tick, how: w.people.find(x => x.id === g.ref)?.diedAt !== undefined ? 'dead' : 'lapsed' }; STATS[g.closed.how]++; continue; }
      const now = r.at(g.q), exp = watch[`${g.ref}|${g.q}`]; if (now === undefined || exp === undefined) continue;
      if ((exp - now) * (SCALE[g.q] ?? 1) < INTENT.MET * g.gap) { g.closed = { tick, how: 'met' }; STATS.met++; STATS.life.push(tick - g.tick); }
      else if (tick - g.tick > INTENT.SLACK * (0.5 + g.sec)) { g.closed = { tick, how: 'lapsed' }; STATS.lapsed++; } }
    // judge the last try, then try again
    if (INTENT.act) for (const g of goals) { if (g.closed) continue; const r = refs.find(x => x.id === g.ref); const now = r?.at(g.q);
      if (g.last && now !== undefined && g.last.tick < tick) { const key = `${g.last.a}>${g.q}:${g.tie}`, m = (meansOf(p)[key] ??= { s: 0, n: 0 }), eff = (now - g.last.before - (stateOf(p).d[`${g.ref}|${g.q}`] ?? 0)) * (SCALE[g.q] ?? 1), hit = eff > INTENT.SEEN ? 1 : 0;
        STATS.err.push(Math.abs(eff - m.s)); m.s += INTENT.LEARN * (eff - m.s); m.n++; STATS.worked[g.last.a] = (STATS.worked[g.last.a] ?? 0) + hit;
        // what else moved: every watched quantity is compared with what it was, so she learns what the act does besides what she meant, and sees when it helped something else she was after
        for (const x of refs) for (const q of QTY[x.tie]) { const k = `${x.id}|${q}`, was = g.last.snap[k], at = x.at(q); if (was === undefined || at === undefined || (x.id === g.ref && q === g.q)) continue;
          const d = (at - was - (stateOf(p).d[k] ?? 0)) * (SCALE[q] ?? 1), mk = `${g.last.a}>${q}:${x.tie}`, mm = (meansOf(p)[mk] ??= { s: 0, n: 0 }); mm.s += INTENT.LEARN * (d - mm.s); mm.n++;
          if (d > INTENT.SEEN && goals.some(o => !o.closed && o !== g && o.ref === x.id && o.q === q)) STATS.incidental++;
          else if (d < -INTENT.SEEN) STATS.harm++; }
        delete g.last; } }
    if (INTENT.act) { const g = goals.filter(x => !x.closed && !x.last).sort((a, b) => b.str - a.str)[0]; const r = g && refs.find(x => x.id === g.ref), q = g && g.ref !== p.id ? w.people.find(x => x.id === g.ref) : undefined, now = r && g ? r.at(g.q) : undefined;
      if (g && r && now !== undefined) { const er = rng(hash(`${w.descent.seed}:intent:act:${p.id}:${tick}`)), here = g.tie !== 'place' && (g.ref === p.id || (!!q && q.siteId === p.siteId)), can: Act[] = ACTS.filter(a => a === 'gather' ? true : !!q && q.siteId === p.siteId && (p.store ?? 0) > 0.15);
        // making: a few kinds at hand worked by a few methods are tried in turn, drawn so that what has not been tried is tried
        if (INTENT.make && here && (p.store ?? 0) > 0.05) { const kinds = kindsNear(w, p.siteId).filter(k => w.descent.radiation.nodes.find(n => n.id === k)?.niche === 'harvester'); for (let i = 0; i < 3 && kinds.length; i++) can.push(`make:${MAKE_METHODS[Math.floor(er() * MAKE_METHODS.length)]}:${kinds[Math.floor(er() * kinds.length)]}`); }
        if (INTENT.pick) { const near = new Set(kindsNear(w, p.siteId)), known = Object.entries(meansOf(p)).filter(([k, m]) => k.startsWith('make:') && k.endsWith(`>${g.q}:${g.tie}`) && m.n >= 1 && m.s > 0 && near.has(k.slice(0, k.indexOf('>')).split(':').slice(2).join(':'))).sort((a, b) => b[1].s - a[1].s).slice(0, INTENT.KEEP); for (const [k] of known) { const a = k.slice(0, k.indexOf('>')); if (!can.includes(a) && here && (p.store ?? 0) > 0.05) { can.push(a); STATS.kept = (STATS.kept ?? 0) + 1; } } }
        if (can.length) { const openness = lens.openness, score = (a: Act) => (meansOf(p)[`${a}>${g.q}:${g.tie}`]?.s ?? 0) + INTENT.EXPLORE * openness * er(), a = can.sort((x, y) => score(y) - score(x))[0]!;
          if (a === 'give' && q) { const amt = Math.max(0.05, INTENT.GIVE * (p.store ?? 0)); p.store = (p.store ?? 0) - amt; q.store = Math.min(STORE_CAP, (q.store ?? 0) + amt); }
          else if (a.startsWith('make:')) { const [, m, ...rest] = a.split(':') as [string, Method, ...string[]], ref = rest.join(':'), pr0 = propsOf(w, ref, m, p.siteId); if (!pr0) STATS.noProps = (STATS.noProps ?? 0) + 1; if (pr0) { const used = meansOf(p)[`${a}>${g.q}:${g.tie}`]?.n ?? 0, pr = refined(pr0, used), who = g.ref === p.id ? p : q!, fx = effectOfProduct(pr, juvenile(who, tick)); p.store = Math.max(0, (p.store ?? 0) - INTENT.MAKECOST);
              who.mood = Math.max(-1, Math.min(1, (who.mood ?? 0) + fx.mood)); who.store = Math.min(STORE_CAP, (who.store ?? 0) + fx.store); who.health = Math.max(0, Math.min(1, (who.health ?? 1) + fx.health)); if (g.ref === p.id || who === p) p.store = Math.min(STORE_CAP, (p.store ?? 0) * (1 + 0.1 * fx.keep));
              const prods = ((w as unknown as { products?: Product[] }).products ??= []); if (prods.length < 600) prods.push({ id: `prod:${prods.length}`, ref, method: m, by: p.id, tick, site: p.siteId, props: pr, n: used }); STATS.made++; STATS.gain = (STATS.gain ?? 0) + fx.mood + fx.health + fx.store; if (used > 0) { STATS.repeat = (STATS.repeat ?? 0) + 1; STATS.repeatGain = (STATS.repeatGain ?? 0) + fx.mood + fx.health + fx.store; } if (pr.elastic >= 0.2 || pr.hold >= 0.2) { STATS.elastic++; if (g.q === 'mood' || g.q === 'health') STATS.surprise++; } if (pr.sweet >= 0.2) STATS.sweet++; } }
          else if (a === 'gather') { const food = forage(w, p, er); p.store = Math.min(STORE_CAP, (p.store ?? 0) + 0.5 * FORAGE.coef * food); }
          g.tries = (g.tries ?? 0) + 1; g.last = { a, tick, before: now, snap: Object.fromEntries(refs.flatMap(x => QTY[x.tie].map(k => [`${x.id}|${k}`, x.at(k)] as const)).filter(([, v]) => v !== undefined) as [string, number][]) }; STATS.acts[a] = (STATS.acts[a] ?? 0) + 1; } } }
    const open = goals.filter(g => !g.closed);
    // watch, and notice gaps
    const cand: { r: Ref; q: Qty; gap: number }[] = [];
    for (const r of refs) for (const q of QTY[r.tie]) {
      const now = r.at(q); if (now === undefined) continue; const k = `${r.id}|${q}`, exp = watch[k];
      if (exp === undefined) { watch[k] = now; continue; }
      const gap = (exp - now) * (SCALE[q] ?? 1), held = gap > INTENT.GAP ? (watch[k + '#'] ?? 0) + 1 : 0; watch[k + '#'] = held; if (held >= INTENT.HOLD && !open.some(g => g.ref === r.id && g.q === q)) cand.push({ r, q, gap });
      watch[k] = exp + INTENT.EMA * (now - exp);
    }
    if (open.length >= INTENT.MAX || !cand.length) continue;
    const pull = (c: { r: Ref; gap: number }) => c.gap * TIE[c.r.tie] * (0.2 + (c.r.tie === 'self' ? own : c.r.tie === 'place' ? 0.5 * (own + care) : care));
    cand.sort((a, b) => pull(b) - pull(a));
    const c = cand[0]!, concern = c.r.tie === 'self' ? own : care, aff = c.r.tie === 'place' || c.r.tie === 'self' ? 0.5 : c.r.tie === 'child' ? 0.8 : c.r.tie === 'parent' ? 0.6 : Math.max(0.3, 0.5 + (w.affinity?.[`${p.id}>${c.r.id}`] ?? 0));
    const str = c01(Math.min(1, c.gap / 0.5) * TIE[c.r.tie] * aff * (0.4 + 0.6 * concern) * (0.4 + 0.6 * act) * (0.5 + 0.5 * lens.acuity));
    if (u(w, p.id, tick) >= INTENT.RATE * str) continue;
    goals.push({ ref: c.r.id, q: c.q, tick, gap: Math.round(c.gap * 1000) / 1000, str: Math.round(str * 1000) / 1000, tie: c.r.tie, locus: c.r.tie === 'self' ? 'harvest' : 'cohesion', facet: 'acuity', sec: Math.round(lens.security * 1000) / 1000 });
    STATS.formed++; STATS.byTie[c.r.tie] = (STATS.byTie[c.r.tie] ?? 0) + 1; STATS.byQty[c.q] = (STATS.byQty[c.q] ?? 0) + 1;
  }
}
