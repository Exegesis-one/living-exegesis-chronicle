// Run: SEED=23 TICKS=8192 bun test docs/experiments/fold-check.test.ts
// How much of a person's state can be rebuilt by folding the recorded event log? (see docs/architecture-inventory.md)
import { it } from 'bun:test';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '@/lib/native-civilization';
import { learnOrder, orderHabit, inheritOrder, keyOf } from '@/lib/native-grammar';
import { hash as hashOf } from '@/lib/library';
import { lensOf } from '@/lib/native-inner';
const WIN = 0.2, LY = 0.35, SY = 0.1;
it('fold', () => {
  const seed = Number(process.env.SEED); let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
  for (let d = 0; d < Number(process.env.TICKS); d += 512) w = growNativeCivilization(w, 512, false);
  const byId = new Map(w.people.map(p => [p.id, p])), stub = new Map<string, any>(w.people.map(p => [p.id, { id: p.id, bornAt: p.bornAt, order: {} as Record<string, number> }]));
  const open = new Map(w.people.map(p => [p.id, lensOf(w, p).openness]));
  // births in time order interleaved with utterances
  const births = w.people.filter(p => p.bornAt !== undefined && p.parentIds?.length).sort((a, b) => a.bornAt! - b.bornAt!);
  let bi = 0; const us = (w.utterances ?? []);
  const born = (upTo: number) => { while (bi < births.length && births[bi]!.bornAt! <= upTo) { const c = births[bi++]!, ps = c.parentIds!.map(i => stub.get(i)).filter(Boolean); if (ps.length) stub.get(c.id)!.order = inheritOrder(ps as any, c.id); } };
  let direct = 0;
  for (const u of us) {
    born(u.tick); if (u.elided || u.displaced || u.neg || u.compound || u.marked) continue;
    const a = stub.get(u.actor), l = stub.get(u.listener); if (!a || !l) continue;
    const lean = u.order === 'agent-first' ? 1 : -1, sp = 0.5 + (open.get(u.actor) ?? 0.5), hr = 0.5 + (open.get(u.listener) ?? 0.5); direct++;
    if (u.success) { learnOrder(a, u.class, lean, WIN * sp, u.tick); learnOrder(l, u.class, lean, WIN * hr, u.tick); }
    else { const hL = orderHabit(l, u.class); learnOrder(l, u.class, lean, LY * hr, u.tick); learnOrder(a, u.class, hL >= 0 ? 1 : -1, SY * sp, u.tick); }
  }
  // compare order habits
  const alive = w.people.filter(p => p.diedAt === undefined); let n = 0, abs = 0, sign = 0, base = 0, baseSign = 0; const adultAbs: number[] = [], bornAbs: number[] = [];
  for (const p of alive) for (const cls of Object.keys(p.order ?? {})) {
    const live = orderHabit(p, cls), fold = orderHabit(stub.get(p.id), cls), init = (Number(p.bornAt === undefined) ? ((hashOf(`${p.id}:order:${cls}`) % 2001) / 1000 - 1) : 0);
    n++; abs += Math.abs(live - fold); if (Math.sign(live) === Math.sign(fold)) sign++; base += Math.abs(live - init); if (Math.sign(live) === Math.sign(init)) baseSign++; (p.bornAt === undefined ? adultAbs : bornAbs).push(Math.abs(live - fold));
  }
  const m = (a: number[]) => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3) : null;
  // compounds: derived uses
  let cn = 0, cexact = 0, cratio = 0;
  const succ = new Map<string, number>(); for (const u of us) if (u.success && !u.elided && !u.displaced && !u.neg && !u.marked) for (const id of [u.actor, u.listener]) { const k = `${id}|${keyOf(u.agent, u.patient)}`; succ.set(k, (succ.get(k) ?? 0) + 1); }
  for (const p of alive) for (const [k, c] of Object.entries(p.compounds ?? {})) { if (!c.form.length) continue; cn++; const d = succ.get(`${p.id}|${k}`) ?? 0; if (d === c.uses) cexact++; cratio += c.uses / Math.max(1, d); }
  // known words: how acquired
  const eps = new Map(w.episodes.map(e => [e.id, e])), uts = new Map(us.map(u => [u.id, u])); const how = { direct: 0, displaced: 0, textOrTold: 0, founder: 0 };
  for (const p of alive) for (const k of Object.values(p.known)) { const e = eps.get(k.receiptId), u = uts.get(k.receiptId); if (e && (e.actor === p.id || e.listener === p.id)) how.direct++; else if (u && u.listener === p.id) how.displaced++; else if (e) how.textOrTold++; else how.founder++; }
  const kn = Object.values(how).reduce((a, b) => a + b, 0);
  console.log(JSON.stringify({ seed, utter: us.length, replayed: direct, orderPairs: n, orderMAE: +(abs / n).toFixed(3), orderSignAgree: +(sign / n).toFixed(3), baselineMAE_noReplay: +(base / n).toFixed(3), baselineSign: +(baseSign / n).toFixed(3), maeFounders: m(adultAbs), maeBorn: m(bornAbs), compounds: cn, compoundExactUses: +(cexact / Math.max(1, cn)).toFixed(3), compoundMeanRatio: +(cratio / Math.max(1, cn)).toFixed(2), knownHow: Object.fromEntries(Object.entries(how).map(([k, v]) => [k, +(v / kn).toFixed(3)])), eventsLogged: { episodes: w.episodes.length, utterances: us.length, lifeEvents: (w.lifeEvents ?? []).length } }));
}, 3600000);
