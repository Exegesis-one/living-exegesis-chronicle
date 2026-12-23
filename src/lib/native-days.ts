// A day's ordinary acts (default off, `DAYS.on`). Misdeeds are rare; most of what a person does is small: eating, a greeting, a swap of goods, a mark made on something, sitting
// with the young, washing, sharing. Each person does DAYS.PER of these a day (a posit: the count a day holds), spread over the kinds by what her place and her own make allow
// (who is here to greet, whether she has goods to swap, whether there are young to mind, whether anyone is short and she is not, how nimble her hands are). The world's
// year is 960 ticks, an ecology step is 40, so a step holds about 15 days and a person about 150 acts: far too many to keep one by one. Each step therefore adds a count per
// kind to what she has been doing lately (decayed, so it is her habit, and it feeds her occupation through `work`), and keeps only the few worth telling (a gift, a first
// greeting, a mark made) in a short ring that tellings can use. Greeting and giving warm the ones they are done to, so they decide who talks to whom. Nothing here changes
// stores or places; the kinds and the per-day total are engine posits, the shares are read off the person and the place.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express } from './native-temperament';
import { noteAct, WORKS, occupationOf } from './native-works';
import { juvenile } from './native-grammar';
import { boundOf } from './native-greed';
import { skewDays } from './native-habit';
import { traitMult } from './native-traits';
import { callingOf } from './native-calling';
import { temperMult } from './native-temper';
import { personaMult } from './native-persona';
import { absorbMult } from './native-attune';
import { DEVELOP, vainOf } from './native-develop';
import { dayLeans } from './native-day-lean';
import { nativeConcepts } from './native-civilization';

export const DAYS = { on: false, PER: 10, YEAR: 960, EVERY: 40, KEEP: 0.04, WARM: 0.004, GIFT: 0.02, DECAY: 0.9, RING: 8, OCC: 0.1, MOVE: 0.1, /** gain on genome/place leanings (native-day-lean.ts); 0 = none */ GENE: 0 };
export const DSTATS = { acts: 0, personDays: 0, byKind: {} as Record<string, number>, gifts: 0, moved: 0, swapped: 0, works: 0, series: [] as { tick: number; n: number; store: number; hungry: number; bound: number; gini: number; occ: Record<string, number> }[], greets: 0, firstMet: 0, marks: 0 };
export const KINDS = ['eat', 'rest', 'greet', 'swap', 'mark', 'mind', 'wash', 'share', 'play', 'work'] as const;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;

/** The way of getting food she holds (her skills, as her people have worked them out), or plain gathering. */
const subsist = (p: NativePerson) => { const sk = (p.skills ?? []) as string[]; return sk.includes('tending') ? 'farm' : sk.includes('herding') ? 'herd' : sk.includes('trapping') || sk.includes('tracking') ? 'hunt' : sk.includes('float') ? 'fish' : 'gather'; };
export function stepDays(w: NativeCivilization, tick: number) {
  if (!DAYS.on || !w.eco) return;
  const cmap = nativeConcepts(w), seed = w.descent.seed, days = DAYS.EVERY / (DAYS.YEAR / 365), alive = w.people.filter(p => p.diedAt === undefined);
  const bySite = new Map<string, NativePerson[]>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const [siteId, here] of bySite) {
    const things = [...cmap.values()].filter(c => c.siteIds.includes(siteId));
    const e = w.eco.sites[siteId], mean = here.reduce((t, p) => t + (p.store ?? 0.4), 0) / here.length;
    for (const p of here) {
      const young = juvenile(p, tick), others = here.filter(q => q.id !== p.id), kids = here.filter(q => q.id !== p.id && juvenile(q, tick) && (q.parentIds?.includes(p.id) || q.parentIds?.some(id => p.parentIds?.includes(id)))), minded = kids.length;
      const store = p.store ?? 0.4, needy = others.filter(q => (q.store ?? 0.4) < 0.25), diff = others.filter(q => Math.abs((q.store ?? 0.4) - store) > 0.15).length;
      const hunger = c01((0.5 - store) / 0.5), slack = 1 - hunger, hands = express(w, p, 'manipulation'), social = 0.4 + 0.6 * express(w, p, 'cohesion');
      // Relative shares of her day, each read off what is here and what she is; scaled so the day holds PER acts.
      const raw: Record<string, number> = {
        eat: 2.5 + 1.5 * (1 - c01(store)), rest: young ? 3 : 2, greet: others.length ? social * Math.min(3, 0.8 + 0.5 * others.length) : 0, swap: diff ? 0.5 * Math.min(2, diff / 2) : 0,
        mark: slack * (0.15 + 0.7 * hands * express(w, p, 'memory')), mind: young ? 0 : 1.2 * Math.min(2, minded), wash: e && e.surface > 0.03 ? 0.5 + e.dirt : 0.1,
        share: !young && store > 0.5 && needy.length ? 0.6 : 0, play: young ? 3 : 0.2 * slack, work: (young ? 0.3 : (2 + 1.5 * hands) * (0.3 + 2.7 * hunger) * (boundOf(p) ? 2 : 1) / (1 + 2 * (p.taken ?? 0))) };
      for (const k of KINDS) if (raw[k]) raw[k] = raw[k]! * temperMult(w, p, k) * personaMult(p, k) * absorbMult(p, k) * skewDays(p, KINDS, k) * traitMult(p, k) * callingOf(w, p, k) * (k === 'play' || k === 'mark' ? 1 + DEVELOP.VAIN * vainOf(w, p) : k === 'work' ? 1 - 0.3 * vainOf(w, p) : 1);
      if (DAYS.GENE) { const lean = dayLeans(w, p, KINDS, DAYS.GENE); for (const k of KINDS) if (raw[k]) raw[k] = raw[k]! * lean[k]!; }
      const tot = Object.values(raw).reduce((a, b) => a + b, 0) || 1, ds = (p.days ??= {}), ring = (p.dayRing ??= []);
      for (const k of Object.keys(ds)) { ds[k] = ds[k]! * DAYS.DECAY; if (ds[k]! < 0.05) delete ds[k]; }
      for (const k of KINDS) {
        const rate = raw[k] ?? 0; if (!rate) continue;
        const n = DAYS.PER * days * rate / tot, whole = Math.floor(n), cnt = whole + (u(seed, 'dn', `${p.id}:${k}`, tick) < n - whole ? 1 : 0); if (!cnt) continue;
        ds[k] = (ds[k] ?? 0) + cnt; p.dayTotal = (p.dayTotal ?? 0) + cnt; DSTATS.acts += cnt; DSTATS.byKind[k] = (DSTATS.byKind[k] ?? 0) + cnt;
        const note = (kind: string, withId?: string, obj?: string, how?: string) => { ring.push({ t: tick, kind, ...(withId ? { with: withId } : {}), ...(obj ? { obj } : {}), ...(how ? { how } : {}) }); if (ring.length > DAYS.RING) ring.shift(); };
        const warm = (b: NativePerson, a: number) => { w.affinity = { ...(w.affinity ?? {}), [`${b.id}>${p.id}`]: ((w.affinity ?? {})[`${b.id}>${p.id}`] ?? 0) + a }; };
        if (k === 'greet') { // each greeting goes to someone she is easiest with, or at random; it warms the one greeted a little
          const wt = others.map(q => 0.3 + Math.max(0, (w.affinity ?? {})[`${p.id}>${q.id}`] ?? 0)), sum = wt.reduce((a, b) => a + b, 0);
          for (let i = 0; i < Math.min(cnt, 3); i++) { let r = u(seed, 'gr', `${p.id}:${i}`, tick) * sum, q = others[others.length - 1]!; for (let j = 0; j < others.length; j++) { r -= wt[j]!; if (r <= 0) { q = others[j]!; break; } }
            const known = (w.affinity ?? {})[`${q.id}>${p.id}`] !== undefined; warm(q, DAYS.WARM); DSTATS.greets++; if (!known) { DSTATS.firstMet++; note('greet', q.id); } } }
        else if (k === 'share' && needy.length && u(seed, 'sh', p.id, tick) < DAYS.GIFT * cnt) { const q = needy[Math.floor(u(seed, 'shq', p.id, tick) * needy.length)]!; warm(q, 0.02); note('share', q.id); DSTATS.gifts++; if (DAYS.MOVE) { const amt = Math.max(0, Math.min(DAYS.MOVE * (store - (q.store ?? 0.4)), 0.5 * store)); p.store = store - amt; q.store = (q.store ?? 0.4) + amt; DSTATS.moved += amt; } }
        else if ((k === 'mark' || k === 'work') && u(seed, 'mk' + k, p.id, tick) < DAYS.KEEP * cnt) {
          // what she handles is something she knows that is here: her own knowledge of her own place picks it, and what she does with it is what her people have worked out (or plain gathering)
          const mine = things.filter(c => p.known[c.id] && (k === 'work' ? c.kind === 'organism' || c.kind === 'tool' || c.kind === 'remains' : c.kind !== 'organism'));
          const pool = k === 'mark' && mine.some(c => c.kind !== 'ground') ? mine.filter(c => c.kind !== 'ground') : mine, o = pool.length ? pool[Math.floor(u(seed, 'mo' + k, p.id, tick) * pool.length)]! : undefined, sk = (p.skills ?? []) as string[];
          if (o) { note(k, undefined, o.id, k === 'work' ? (sk.length ? sk[Math.floor(u(seed, 'mh', p.id, tick) * sk.length)]! : 'gather') : undefined); if (k === 'mark') DSTATS.marks++; else DSTATS.works++; } }
        else if (k === 'mind' && kids.length && u(seed, 'mn', p.id, tick) < DAYS.KEEP * cnt) note('mind', kids[Math.floor(u(seed, 'mnq', p.id, tick) * kids.length)]!.id);
        else if (k === 'swap' && u(seed, 'sw', p.id, tick) < DAYS.KEEP * cnt) { const q = others.find(x => Math.abs((x.store ?? 0.4) - store) > 0.15); if (q) { const mine = things.filter(c => p.known[c.id] && c.kind !== 'ground'), o = mine.length ? mine[Math.floor(u(seed, 'swo', p.id, tick) * mine.length)] : undefined; note('swap', q.id, o?.id); warm(q, 0.01);
          // goods change hands toward each other's want: the better-off hands over a little, the poorer a little back (a swap redistributes, it does not make goods)
          if (DAYS.MOVE) { const gap = store - (q.store ?? 0.4), amt = 0.3 * DAYS.MOVE * gap; p.store = store - amt; q.store = (q.store ?? 0.4) + amt; DSTATS.swapped += Math.abs(amt); } } }
        // What she does a lot becomes what she is known for, and what she does comes from need: the hungrier she is the more of her day is the work of getting food (and the more that work
        // is what she becomes known for), and only what she has to spare goes to marks, trading, minding and giving.
        if (WORKS.on && k === 'work' && !young) noteAct(p, boundOf(p) ? 'serve' : p.pursuit === 'hunt' ? 'hunt' : subsist(p), DAYS.OCC * cnt * 3 * hunger);
        else if (WORKS.on && (k === 'mark' || k === 'mind' || k === 'swap' || k === 'share')) noteAct(p, k === 'mark' ? 'mark' : k === 'mind' ? 'mind' : k === 'swap' ? 'trade' : 'give', DAYS.OCC * cnt * slack * slack * 2);
      }
    }
  }
  DSTATS.personDays += alive.length * days;
  if (tick - (DSTATS.series.at(-1)?.tick ?? -4096) >= 4096 && alive.length) { const occ: Record<string, number> = {}; for (const p of alive) { const o = occupationOf(p); occ[o] = (occ[o] ?? 0) + 1; } const st = alive.map(p => p.store ?? 0.4).sort((a, b) => a - b), tot = st.reduce((a, b) => a + b, 0) || 1, gini = st.reduce((g, x, i) => g + (2 * (i + 1) - st.length - 1) * x, 0) / (st.length * tot); DSTATS.series.push({ tick, n: alive.length, bound: alive.filter(p => boundOf(p)).length, gini: +gini.toFixed(2), store: +(alive.reduce((t, p) => t + (p.store ?? 0.4), 0) / alive.length).toFixed(2), hungry: +(alive.filter(p => (p.store ?? 0.4) < 0.5).length / alive.length).toFixed(2), occ }); }
}
