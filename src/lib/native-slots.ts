// The small words. The people already have words for things and for each other (native-naming.ts); a sentence also needs words for
// what is done (take, hurt, give), for who speaks and where (I, you, here), and for the shape of a telling (not, before, saw, told, because).
// None of these is a thing in the world to be shown, so they are coined where an event of that kind has happened often enough at a place
// to need saying (default off, `SLOTS.on`). Each place coins its own, by the same lineage that coins every word (word-lineage.ts: copied from
// the nearest word held, changed one unit, kept if it carries and keeps apart), so two places can come to say the same thing differently.
// A word spreads by living near those who hold it, is misheard now and then (the same slip the nouns suffer), and is borrowed across a
// journey. Later words need earlier ones: the verbs wait on I and you, the telling words on the verbs, "because" on "not" and "told".
// Nothing is said in English here; the meaning of a form is only what its slot was coined for, and the translator (a later layer) reads that back.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Deed, DeedKind } from './native-deeds';
import { coinWord, type LexiconContext, type Lexeme } from './word-lineage';
import { hash, rng } from './library';
import { conform } from './native-clause';

import { SHOWING } from './native-showing';
export const SLOTS = { on: false, EVERY: 16, NEED: 0.04, MAXP: 0.5, LEARN: 0.25, MISHEAR: 0.18, BORROW: 0.1, VISIT: 0.5, CONFORM: 0.05 };
export const SLSTATS = { coined: 0, learned: 0, misheard: 0, borrowed: 0, visited: 0, byTier: {} as Record<string, number> };
export interface SlotCtx { w: NativeCivilization; siteId: string; here: NativePerson[]; deeds: Deed[]; norms: number; found: Deed[]; carried: number; died: number; kin: number; paid: number; ring: Record<string, number> }
interface Slot { tier: 0 | 1 | 2 | 3; need: (c: SlotCtx) => number; after?: string[] }
const kinds = (...k: DeedKind[]) => (c: SlotCtx) => c.deeds.filter(d => k.includes(d.kind)).length;
/** The slots, in the order the need for them arises. `need` counts what at this place calls for the word; `after` are the words it waits on. */
export const SLOT: Record<string, Slot> = {
  self: { tier: 0, need: c => c.here.length }, you: { tier: 0, need: c => c.here.length - 1 }, here: { tier: 0, need: c => c.here.length - 1 }, kin: { tier: 0, need: c => c.kin }, eat: { tier: 0, need: c => c.here.length },
  greet: { tier: 1, need: c => c.ring['greet'] ?? 0, after: ['self', 'you'] }, mark: { tier: 1, need: c => c.ring['mark'] ?? 0, after: ['self'] }, swap: { tier: 1, need: c => c.ring['swap'] ?? 0, after: ['self', 'you'] }, mind: { tier: 1, need: c => c.ring['mind'] ?? 0, after: ['self', 'kin'] },
  learn: { tier: 1, need: c => c.ring['learn'] ?? 0, after: ['self'] },
  fib: { tier: 1, need: c => c.ring['fib'] ?? 0, after: ['self'] }, filch: { tier: 1, need: c => c.ring['filch'] ?? 0, after: ['self'] }, tease: { tier: 1, need: c => c.ring['tease'] ?? 0, after: ['self'] }, watch: { tier: 1, need: c => c.ring['watch'] ?? 0, after: ['self'] }, surge: { tier: 1, need: c => c.ring['surge'] ?? 0, after: ['self'] }, low: { tier: 1, need: c => c.ring['low'] ?? 0, after: ['self'] }, please: { tier: 1, need: c => c.ring['please'] ?? 0, after: ['self'] },
  levy: { tier: 1, need: c => c.ring['levy'] ?? 0, after: ['self'] }, levied: { tier: 1, need: c => c.ring['levied'] ?? 0, after: ['self'] }, hire: { tier: 1, need: c => c.ring['hire'] ?? 0, after: ['self'] }, hired: { tier: 1, need: c => c.ring['hired'] ?? 0, after: ['self'] },
  found: { tier: 1, need: c => c.ring['found'] ?? 0, after: ['self'] }, ill: { tier: 1, need: c => c.ring['ill'] ?? 0, after: ['self', 'eat'] }, hunted: { tier: 1, need: c => c.ring['hunted'] ?? 0, after: ['self'] },
  persona: { tier: 1, need: c => c.ring['persona'] ?? 0, after: ['self'] },
  switch: { tier: 1, need: c => c.ring['switch'] ?? 0, after: ['self'] },
  judge: { tier: 1, need: c => c.ring['judge'] ?? 0, after: ['self'] }, judged: { tier: 1, need: c => c.ring['judged'] ?? 0, after: ['self'] }, ply: { tier: 1, need: c => c.ring['ply'] ?? 0, after: ['self'] }, fair: { tier: 1, need: c => c.ring['fair'] ?? 0, after: ['self'] }, ail: { tier: 1, need: c => c.ring['ail'] ?? 0, after: ['self'] },
  ramble: { tier: 1, need: c => c.ring['ramble'] ?? 0, after: ['self'] }, absorbed: { tier: 1, need: c => c.ring['absorbed'] ?? 0, after: ['self'] }, charm: { tier: 1, need: c => c.ring['charm'] ?? 0, after: ['self'] }, plain: { tier: 1, need: c => c.ring['plain'] ?? 0, after: ['self'] },
  teach: { tier: 1, need: c => c.ring['teach'] ?? 0, after: ['self'] }, taught: { tier: 1, need: c => c.ring['taught'] ?? 0, after: ['self'] }, circle: { tier: 1, need: c => c.ring['circle'] ?? 0, after: ['self'] },
  envy: { tier: 1, need: c => c.ring['envy'] ?? 0, after: ['self'] }, jeal: { tier: 1, need: c => c.ring['jeal'] ?? 0, after: ['self'] }, grat: { tier: 1, need: c => c.ring['grat'] ?? 0, after: ['self'] }, loyal: { tier: 1, need: c => c.ring['loyal'] ?? 0, after: ['self'] }, grief: { tier: 1, need: c => c.ring['grief'] ?? 0, after: ['self'] }, steady: { tier: 1, need: c => c.ring['steady'] ?? 0, after: ['self'] }, fickle: { tier: 1, need: c => c.ring['fickle'] ?? 0, after: ['self'] },
  forgave: { tier: 1, need: c => c.ring['forgave'] ?? 0, after: ['self'] },
  strayed: { tier: 1, need: c => c.ring['strayed'] ?? 0, after: ['self'] }, wronged: { tier: 1, need: c => c.ring['wronged'] ?? 0, after: ['self'] },
  devise: { tier: 1, need: c => c.ring['devise'] ?? 0, after: ['self'] }, refine: { tier: 1, need: c => c.ring['refine'] ?? 0, after: ['self'] },
  mishap: { tier: 1, need: c => c.ring['mishap'] ?? 0, after: ['self'] },
  copyerr: { tier: 1, need: c => c.ring['copyerr'] ?? 0, after: ['self'] },
  show: { tier: 1, need: c => c.ring['show'] ?? 0, after: ['self'] },
  take: { tier: 1, need: kinds('steal', 'take', 'raid', 'skim'), after: ['self', 'you'] }, hurt: { tier: 1, need: kinds('injure', 'poison'), after: ['self', 'you'] },
  foul: { tier: 1, need: kinds('befoul'), after: ['self', 'you'] }, sicken: { tier: 1, need: kinds('infect'), after: ['self', 'you'] }, accuse: { tier: 1, need: kinds('accuse'), after: ['self', 'you'] },
  die: { tier: 1, need: c => c.died, after: ['self', 'kin'] }, give: { tier: 1, need: c => c.paid + (c.ring['share'] ?? 0), after: ['self', 'you'] },
  not: { tier: 2, need: c => c.norms, after: ['take', 'hurt', 'foul', 'sicken'] }, saw: { tier: 2, need: c => c.found.length, after: ['self', 'here'] }, told: { tier: 2, need: c => c.carried, after: ['self', 'you'] },
  before: { tier: 2, need: c => c.found.filter(d => (d.foundAt ?? 0) > d.tick).length, after: ['saw'] }, doer: { tier: 2, need: c => c.found.length, after: ['self'] }, place: { tier: 2, need: c => c.found.filter(d => d.response).length, after: ['here'] },
  goods: { tier: 1, need: kinds('steal', 'raid', 'skim', 'hoard'), after: ['self', 'you'] }, mate: { tier: 1, need: kinds('take'), after: ['self', 'you'] }, water: { tier: 1, need: kinds('befoul'), after: ['self', 'you'] },
  food: { tier: 1, need: kinds('poison'), after: ['self', 'you'] }, sickness: { tier: 1, need: kinds('infect', 'accuse'), after: ['self', 'you'] },
  because: { tier: 3, need: c => c.found.filter(d => d.motive).length, after: ['not', 'told'] },
  spite: { tier: 3, need: c => c.found.filter(d => d.motive === 'spite').length, after: ['because'] }, want: { tier: 3, need: c => c.found.filter(d => d.motive === 'want' || d.motive === 'need').length, after: ['because'] },
  rank: { tier: 3, need: c => c.found.filter(d => d.motive === 'rank').length, after: ['because'] }, careless: { tier: 3, need: c => c.found.filter(d => d.motive === 'careless').length, after: ['because'] },
  illness: { tier: 3, need: c => c.found.filter(d => d.motive === 'illness').length, after: ['because'] },
};
// The practices her people have worked out (native-ecology ORDER, copied here so the two modules do not import each other) each get a verb once they are done where she lives.
for (const k of ['seep', 'fetch upstream', 'vessel', 'filter', 'well', 'channel', 'tending', 'herding', 'fire', 'carry', 'float', 'ride', 'tracking', 'returning', 'trapping', 'driving', 'gather']) SLOT[`do:${k}`] = { tier: 1, need: c => c.ring[`do:${k}`] ?? 0, after: ['self'] };
const SLOT_NAMES = Object.keys(SLOT);
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const ctxOf = (d: NativeCivilization['descent']): LexiconContext | null => d.body && d.signals ? { worldSeed: d.seed, body: d.body, channels: d.body.channels, dense: d.pav.fluidDensity !== 'thin-gaseous', base: d.signals.best } : null;
const refOf = (slot: string, siteId: string) => `fn:${slot}@${siteId}`;

/** What a person holds for a slot, if anything. */
export const slotOf = (p: NativePerson, slot: string) => p.slots?.[slot];

export function stepSlots(w: NativeCivilization, tick: number) {
  if (!SLOTS.on || tick % SLOTS.EVERY || !w.mores) return;
  const ctx = ctxOf(w.descent); if (!ctx) return;
  const r = rng(hash(`${w.descent.seed}:slots:${tick}`)), lex = w.descent.lexicon;
  const by = new Map<string, NativePerson[]>(); for (const p of w.people) if (p.diedAt === undefined) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const unitsOf = (ref: string) => { const f = lex.find(l => l.referent === ref)?.form; return f ? new Set(lex.filter(l => l.form.channel === f.channel).flatMap(l => l.form.units)) : new Set<string>(); };
  const hear = (f: string[], ref: string) => { // the slip: one unit heard as another that the people already say
    if (r() >= SLOTS.MISHEAR || f.length === 0) return f; const pool = [...unitsOf(ref)].sort(); if (pool.length < 2) return f; const out = [...f]; out[Math.floor(r() * out.length)] = pool[Math.floor(r() * pool.length)]!; SLSTATS.misheard++; return out;
  };
  for (const [siteId, here] of by) {
    const md = w.mores, deeds = md.deeds.filter(d => d.siteId === siteId), norms = md.norms.filter(n => n.siteId === siteId);
    const ring: Record<string, number> = {}; for (const p of here) for (const x of p.dayRing ?? []) { const key = x.how ? `do:${x.how}` : x.kind; ring[key] = (ring[key] ?? 0) + 1; }
    const c: SlotCtx = { w, siteId, here, deeds, norms: norms.length, found: deeds.filter(d => d.found), carried: norms.reduce((s, n) => s + (n.chain ?? []).filter(l => l.e === 'carried').length, 0),
      died: w.people.filter(p => p.diedAt !== undefined && p.siteId === siteId).length, kin: here.filter(p => here.some(q => q.parentIds?.includes(p.id))).length, ring, paid: (md.debts ?? []).filter(d => d.paid > 0 && w.people.find(p => p.id === d.debtor)?.siteId === siteId).length };
    const held = new Set(here.flatMap(p => Object.keys(p.slots ?? {})));
    // Coinage: a place that has need of a word and the words it waits on gives it a form, through one of those who is there.
    for (const slot of SLOT_NAMES) {
      const s = SLOT[slot]!; if (held.has(slot) || here.length < 2) continue; if (SHOWING.OPEN && s.tier >= 1) continue; /* these are named by pointing now (native-showing.ts) */ if (s.after && !s.after.every(a => held.has(a))) continue;
      const need = s.need(c); if (need <= 0 || r() >= Math.min(SLOTS.MAXP, SLOTS.NEED * need)) continue;
      const ref = refOf(slot, siteId), tier = `fn:tier${s.tier}`, existing = lex.some(l => l.referent === ref);
      let word: Lexeme | undefined = existing ? lex.find(l => l.referent === ref) : undefined;
      if (!word) { const coined = coinWord(ctx, { id: ref, features: [`slot:${slot}`, `site:${siteId}`, tier, ...(s.after ?? []).map(a => `fn:${a}`)], frequency: s.tier === 0 ? 0.8 : s.tier === 1 ? 0.5 : 0.35 }, lex, 8, 'derive'); word = { ...coined, trace: coined.trace.filter(x => x.kept) }; lex.push(word); w.records.push({ id: `coined:${ref}`, parents: [ref, ...(word.parent.startsWith('need:') ? [] : [word.parent])], step: tick, domain: 'usage', process: 'small word coined at a place that needed it', parts: ['template', 'tether'], values: { need }, reason: `"${slot}" was needed ${need} times at ${siteId}; copied and varied from the nearest word held.` }); }
      const coiner = here[Math.floor(r() * here.length)]!; (coiner.slots ??= {})[slot] = { f: [...word.form.units], ref }; held.add(slot);
      SLSTATS.coined++; SLSTATS.byTier[s.tier] = (SLSTATS.byTier[s.tier] ?? 0) + 1;
    }
    conform(w, here, SLOTS.CONFORM);
    // Spread by living near: each who lacks a word may learn it from one who holds it, with the usual slip.
    for (const slot of held) {
      const holders = here.filter(p => p.slots?.[slot]); if (!holders.length) continue; const share = holders.length / here.length;
      for (const p of here) { if (p.slots?.[slot] || r() >= SLOTS.LEARN * share) continue; const from = holders[Math.floor(r() * holders.length)]!.slots![slot]!; (p.slots ??= {})[slot] = { f: hear(from.f, from.ref), ref: from.ref }; SLSTATS.learned++; }
    }
  }
  // Across a journey: a visitor and one of the place she walked to may teach each other, and take on each other's form where they differ.
  const last = w.slotsLast ?? tick - SLOTS.EVERY; w.slotsLast = tick;
  for (const e of w.episodes) {
    if (e.tick <= last || e.tick > tick || !e.visitSiteId || r() >= SLOTS.VISIT) continue;
    const a = w.people.find(p => p.id === e.actor), b = w.people.find(p => p.id === e.listener); if (!a || !b || a.diedAt !== undefined || b.diedAt !== undefined || a.siteId === b.siteId) continue;
    SLSTATS.visited++;
    for (const [from, to] of [[a, b], [b, a]] as const) for (const [slot, h] of Object.entries(from.slots ?? {})) {
      const mine = to.slots?.[slot];
      if (!mine) { if (r() < 0.5) { (to.slots ??= {})[slot] = { f: hear(h.f, h.ref), ref: h.ref }; SLSTATS.learned++; } }
      else if (mine.f.join('|') !== h.f.join('|') && r() < SLOTS.BORROW) { to.slots![slot] = { f: hear(h.f, h.ref), ref: h.ref }; SLSTATS.borrowed++; }
    }
  }
}

/** Read-only: which slots have words, where, how many forms, and whether places differ. */
export function slotsReport(w: NativeCivilization) {
  const live = w.people.filter(p => p.diedAt === undefined), sites = [...new Set(live.map(p => p.siteId))];
  const rows = SLOT_NAMES.map(slot => {
    const holders = live.filter(p => p.slots?.[slot]), forms = new Set(holders.map(p => p.slots![slot]!.f.join('|'))), modal = new Map<string, string>();
    for (const s of sites) { const m = new Map<string, number>(); for (const p of holders.filter(q => q.siteId === s)) { const k = p.slots![slot]!.f.join('|'); m.set(k, (m.get(k) ?? 0) + 1); } const top = [...m].sort((a, b) => b[1] - a[1])[0]; if (top) modal.set(s, top[0]); }
    return { slot, tier: SLOT[slot]!.tier, share: +(holders.length / Math.max(1, live.length)).toFixed(2), sites: modal.size, forms: forms.size, siteForms: new Set(modal.values()).size };
  });
  const tiers = [0, 1, 2, 3].map(t => { const rs = rows.filter(x => x.tier === t); return { tier: t, slots: rs.length, withWord: rs.filter(x => x.share > 0).length, meanShare: +(rs.reduce((s, x) => s + x.share, 0) / rs.length).toFixed(2) }; });
  return { people: live.length, sites: sites.length, tiers, rows, stats: SLSTATS };
}
