// Seminal deeds and what a place makes of them. A person acts on what drives her (spite held against someone, carelessness, want of a mate where one's own sex outnumbers the other, a body that is ill)
// against what her place offers (a water source, a shared food, a bonded pair, a young woman among kin), less the restraint of what her place has come to hold against it. Each deed does its harm in the
// ecology (foul water, a poisoned meal, sickness among those who live close, a bond broken and a household robbed), and the harm goes through the same attribution as any hurt (native-attribution.ts):
// she names a cause, and sometimes the one who did it. Where it is found out, those it touched hold a grudge, tell it, and the place condemns it: the condemnation is a norm, which strengthens each time the
// deed is found again and fades when it is not; enough of it and the doer is put out. Norms travel with bonds and kin between places, so a first deed, and how a place took it, sets what comes after and parts one
// settlement from the next. The drives, the discovery chances and every rate are engine posits (stated), bounded; the occasions, the doers and the places are read off the world.
import { tightenOf } from './native-coupling';
import { CLAIMS, answer, noteClaim } from './native-claims';
import { desiresOf, leadOf, pullOf, held, eased, fadePent, DESIRE } from './native-desire';
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express, disposition } from './native-temperament';
import { slight, grudgeOf } from './native-grievance';
import { harmed } from './native-attribution';
import { willOf } from './native-psyche';
import { noteMove } from './native-journey';
import { noteLife, standingOf } from './native-power';
import { juvenile } from './native-grammar';
import { exposed, HYPO } from './native-hypo';
import { callingOf } from './native-calling';
import { bentOf } from './native-develop';
import { riskOf } from './native-temper';
import { personaRisk } from './native-persona';
import { loreGain, LORE, guarded } from './native-lore';
import { noteAct } from './native-works';
import { worldview, drive } from './native-dread';
import { noteSighting } from './native-showing';

const FIRST: Record<DeedKind, string> = { befoul: 'fouling of the water', poison: 'poisoning', infect: 'sickness carried', take: 'taking of a mate', accuse: 'naming for a sickness', steal: 'theft', injure: 'blow', hoard: 'keeping while others starved', skim: 'skimming of the common store', raid: 'raid on a neighbouring place' };
const DOES: Record<DeedKind, string> = { befoul: 'fouled the water', poison: 'put poison in another\'s food', infect: 'carried sickness to those who lived close', take: 'took another\'s mate', accuse: 'was named for a sickness', steal: 'took what another had stored', injure: 'struck another down', hoard: 'kept plenty while others went hungry', skim: 'kept back part of what was held for all', raid: 'led others against a neighbouring place and carried off its stores' };
export const DEEDS = { on: false, BEFOUL: 0.004, POISON: 0.003, INFECT: 0.25, TAKE: 0.012, STEAL: 0.004, INJURE: 0.01, FIND: 0.35, CONDEMN: 0.3, FADE: 0.995, EXILE: 0.5, CARRY: 0.08, SICK: 0.6, SCAPE: 0.04 };
export type DeedKind = 'befoul' | 'poison' | 'infect' | 'take' | 'accuse' | 'steal' | 'injure' | 'hoard' | 'skim' | 'raid';
export type Motive = 'spite' | 'careless' | 'want' | 'illness' | 'need' | 'rank';
export type Response = 'ridicule' | 'shun' | 'repair' | 'expel' | 'hide' | 'accuse';
export interface Deed { id: string; tick: number; siteId: string; actor: string; kind: DeedKind; victims: string[]; found: boolean; motive?: Motive; /** how the place met it once found out (or kept it quiet) */ response?: Response; hidden?: true; foundAt?: number; accused?: string; /** what the doer said when found out, and a lie that was believed and may come out */ said?: 'confessed' | 'denied' | 'blamed' | 'caught'; lie?: true; blamed?: string; /** how much a hidden skim has taken so far */ size?: number }
export interface Link { t: number; e: 'origin' | 'found' | 'carried'; resp?: Response; actor?: string; by?: string[] }
export interface Norm { id: string; siteId: string; kind: DeedKind; since: number; by: string; strength: number; times: number; /** how the custom has been kept: given freely, or got by a coalition (legitimacy = gave / (gave + forced)) */ legit?: { gave: number; forced: number }; /** the custom's own history: the deed it began with and each time it was met (native-genealogy.ts reads this) */ chain?: Link[] }
/** What a deed leaves owing: the doer to those it fell on (Nietzsche, Second Essay: guilt begins in debt). Paid by putting right, or by her own conscience. */
export interface Debt { id: string; deedId: string; debtor: string; creditor: string; owed: number; paid: number; tick: number; by?: 'repair' | 'conscience' }
/** What a place holds in common and who keeps it (native-hypo.ts). `taken` is the truth, which only a shortfall shows. */
export interface Pool { stock: number; inflow: number; given: number; taken: number; steward?: string; since?: number; sacked: string[] }
export interface Mores { deeds: Deed[]; norms: Norm[]; exiled: number; debts?: Debt[]; pools?: Record<string, Pool> }
export const cloneMores = (m: Mores | undefined): Mores | undefined => m && { exiled: m.exiled, ...(m.pools ? { pools: Object.fromEntries(Object.entries(m.pools).map(([k, v]) => [k, { ...v, sacked: [...v.sacked] }])) } : {}), deeds: m.deeds.map(d => ({ ...d, victims: [...d.victims] })), norms: m.norms.map(n => ({ ...n, ...(n.chain ? { chain: n.chain.map(c => ({ ...c, ...(c.by ? { by: [...c.by] } : {}) })) } : {}) })), ...(m.debts ? { debts: m.debts.map(d => ({ ...d })) } : {}) };
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** Read-only tally of what moves a custom's strength: gains from found deeds met by the place, and the fade each pass. */
export const NORMFLOW = { gain: 0, gains: 0, fade: 0, keep: 0, keeps: {} as Record<string, number> };
/** Upkeep (default off): a custom is also kept up by being kept. Each time her place's custom is what holds a person back from a deed she would otherwise have done, it gains a little, the more so the more she dreads death (she keeps the worldview of her place; Durkheim's reaffirmation, Becker's terror management). A custom that nobody keeps still fades, and none is made by this. */
export const UPKEEP = { on: false, GAIN: 0.004 };
function kept(w: NativeCivilization, p: NativePerson, kind: DeedKind, want = 1) {
  NORMFLOW.keeps[kind] = (NORMFLOW.keeps[kind] ?? 0) + 1; if (!UPKEEP.on) return;
  const n = w.mores?.norms.find(x => x.siteId === p.siteId && x.kind === kind); if (!n || n.strength <= 0.03) return;
  const g = UPKEEP.GAIN * want * worldview(p); n.strength = c01(n.strength + g); NORMFLOW.keep += g;
}
const normAt = (w: NativeCivilization, siteId: string, kind: DeedKind) => w.mores?.norms.find(n => n.siteId === siteId && n.kind === kind)?.strength ?? 0;
/** How much a person holds back: what her place holds against it, as far as she is one to heed it. */
const restraint = (w: NativeCivilization, p: NativePerson, kind: DeedKind) => Math.min(0.95, worldview(p) * normAt(w, p.siteId, kind) * (0.4 + 0.6 * (express(w, p, 'cohesion') + express(w, p, 'memory')) / 2) + 0.5 * (p.guilt ?? 0)); // what her place holds against it, as far as she heeds it, and what she holds against herself
const sick = (p: NativePerson) => (p.health ?? 1) < DEEDS.SICK;

export function stepDeeds(w: NativeCivilization, tick: number) {
  if (!DEEDS.on || !w.eco) return;
  const seed = w.descent.seed, md = (w.mores ??= { deeds: [], norms: [], exiled: 0 }), alive = w.people.filter(p => p.diedAt === undefined), by = new Map(alive.map(p => [p.id, p]));
  const bySite = new Map<string, NativePerson[]>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  const act = (kind: DeedKind, p: NativePerson, victims: NativePerson[], motive?: Motive) => { const d: Deed = { id: `deed:${kind}:${p.id}:${tick}`, tick, siteId: p.siteId, actor: p.id, kind, victims: victims.map(v => v.id), found: false, ...(motive ? { motive } : {}) }; md.deeds.push(d); noteSighting(w, `ev:deed:${kind}`, p); if (LORE.on && (kind === 'steal' || kind === 'poison')) noteAct(p, kind, 1); const owe = { befoul: 0.25, poison: 0.3, take: 0.5, infect: 0.12, accuse: 0, steal: 0.4, injure: 0.35, hoard: 0, skim: 0.3, raid: 0.45 }[kind] ?? 0; if (owe > 0) for (const v of victims.slice(0, 3)) (md.debts ??= []).push({ id: `debt:${d.id}:${v.id}`, deedId: d.id, debtor: p.id, creditor: v.id, owed: owe, paid: 0, tick }); return d; };
  for (const p of alive) fadePent(p);
  for (const [siteId, here] of bySite) {
    const e = w.eco.sites[siteId]; if (!e) continue; const adults = here.filter(p => !juvenile(p, tick));
    // Sickness among those who live close: a body that is ill gives it to those who share a home or a bond, the more where cleanliness is not kept (hygiene is a matter of attention and memory).
    for (const p of adults) if (sick(p)) for (const q of here) { if (q.id === p.id || sick(q)) continue; const near = (p.home && p.home === q.home) || (w.bonds ?? []).some(b => !b.endedAt && ((b.a === p.id && b.b === q.id) || (b.b === p.id && b.a === q.id)));
      if (!near) continue; const care = (express(w, p, 'sensing') + express(w, p, 'memory')) / 2, chance = DEEDS.INFECT * (1 - 0.8 * care) * (1 - restraint(w, p, 'infect')) * 0.2;
      if (u(seed, 'inf', `${p.id}:${q.id}`, tick) < chance) { q.health = Math.max(0.05, (q.health ?? 1) - 0.15); const d = act('infect', p, [q], 'illness'); harmed(w, q, 0.2, `person:${p.id}`); void d; } }
    for (const p of adults) {
      const wants = desiresOf(w, p, here, adults), lead = leadOf(p, wants), pull = pullOf(p, wants);
      { const k = ({ goods: 'steal', revenge: 'poison', mate: 'take' } as Partial<Record<string, DeedKind>>)[lead]; if (k && !juvenile(p, tick)) kept(w, p, k, wants[lead]); } // tempted each pass and held back by what her place holds: that is what keeps a custom up
      if (DESIRE.CONTINUOUS) { const kind = ({ mate: 'take', goods: 'steal', revenge: 'poison', standing: 'injure' } as const)[lead as 'mate']; if (kind) { const rs = restraint(w, p, kind); if (rs > 0.02) held(p, lead, DESIRE.HOLD * wants[lead] * rs); } }
      const worst = Math.max(0, ...here.filter(q => q.id !== p.id).map(q => grudgeOf(p, q.id))), spite = c01(worst + 0.5 * (p.resent ?? 0));
      // Befouling the water: from spite, or carelessness; the more where water is scarce, where it would be felt.
      if (e.surface > 0.03 && u(seed, 'bf', p.id, tick) < DEEDS.BEFOUL * (spite + 0.3 * (1 - express(w, p, 'sensing'))) * (1 - restraint(w, p, 'befoul'))) { e.dirt = c01(e.dirt + 0.25); act('befoul', p, here.filter(q => q.id !== p.id), spite > 0.3 ? 'spite' : 'careless'); }
      // Poison for someone she holds a grudge against, once she has seen what hurts; she needs the will.
      const poisonRoll = worst > 0.35 && e.pain > 0.5 && lead === 'revenge' ? u(seed, 'po', p.id, tick) : 1, poisonBase = DEEDS.POISON * drive(p) * willOf(w, p) * pull.revenge;
      if (poisonRoll < poisonBase && poisonRoll >= poisonBase * (1 - restraint(w, p, 'poison'))) held(p, 'revenge', 0.05 * wants.revenge);
      if (poisonRoll < poisonBase * (1 - restraint(w, p, 'poison'))) {
        const tgt = here.filter(q => q.id !== p.id).sort((a, b) => grudgeOf(p, b.id) - grudgeOf(p, a.id))[0]; if (tgt && grudgeOf(p, tgt.id) > 0.35) { tgt.health = Math.max(0.05, (tgt.health ?? 1) - 0.3); act('poison', p, [tgt], 'spite'); harmed(w, tgt, 0.35, `person:${p.id}`); } }
      // Taking: someone without a bond, where her sex outnumbers the other, takes another's mate or a young woman from among her kin.
      const bonded = (id: string) => (w.bonds ?? []).some(b => !b.endedAt && (b.a === id || b.b === id));
      if (p.sex && p.sex !== 'clone' && !bonded(p.id)) {
        const mine = adults.filter(q => q.sex === p.sex).length, theirs = adults.filter(q => q.sex && q.sex !== 'clone' && q.sex !== p.sex).length, crowd = c01((mine - theirs) / Math.max(2, adults.length));
        const takeRoll = crowd > 0 && lead === 'mate' ? u(seed, 'tk', p.id, tick) : 1, takeBase = DEEDS.TAKE * drive(p) * (0.5 * crowd + 0.5 * pull.mate) * (0.3 + willOf(w, p)) * (1.2 - express(w, p, 'cohesion'));
        if (takeRoll < takeBase && takeRoll >= takeBase * (1 - restraint(w, p, 'take'))) held(p, 'mate', 0.05 * wants.mate);
        if (takeRoll < takeBase * (1 - restraint(w, p, 'take'))) { eased(p, 'mate');
          const cands = here.filter(q => q.sex && q.sex !== 'clone' && q.sex !== p.sex && q.id !== p.id && !(p.parentIds?.includes(q.id) || q.parentIds?.includes(p.id)) && (!juvenile(q, tick) || tick - (q.bornAt ?? 0) > 350));
          const tgt = cands.map(q => ({ q, v: (bonded(q.id) ? 1 : 0.4) + u(seed, 'tkc', `${p.id}:${q.id}`, tick) })).sort((a, b) => b.v - a.v)[0]?.q;
          if (tgt) { const old = (w.bonds ?? []).find(b => !b.endedAt && (b.a === tgt.id || b.b === tgt.id)), kin = here.filter(q => q.id !== p.id && (q.parentIds?.includes(tgt.id) || tgt.parentIds?.includes(q.id) || (old && (q.id === old.a || q.id === old.b))));
            if (old) old.endedAt = tick; (w.bonds ??= []).push({ a: p.id, b: tgt.id, tick, siteId }); tgt.mood = Math.max(-1, (tgt.mood ?? 0) - 0.3);
            const d = act('take', p, kin.length ? kin : [tgt], 'want'); for (const k of kin) slight(w, k, p.id, 0.45, d.id); } } }
      // Stealing: someone in want, or covetous of what another holds, takes from the best-stocked who is not her own; only if she can face them.
      const stealBase = DEEDS.STEAL * drive(p) * (1 + loreGain(p, 'steal')) * callingOf(w, p, 'steal') * bentOf(p, 'filch') * riskOf(w, p) * personaRisk(p, 'steal') * pull.goods * (0.3 + willOf(w, p)), stealRoll = lead === 'goods' ? u(seed, 'st', p.id, tick) : 1;
      if (stealRoll < stealBase && stealRoll >= stealBase * (1 - restraint(w, p, 'steal'))) held(p, 'goods', 0.05 * wants.goods);
      if (stealRoll < stealBase * (1 - restraint(w, p, 'steal'))) {
        const tgt = here.filter(q => q.id !== p.id && (q.store ?? 0) > (p.store ?? 0) + 0.3 && !guarded(w, q, tick) && !(p.parentIds?.includes(q.id) || q.parentIds?.includes(p.id))).sort((a, b) => (b.store ?? 0) - (a.store ?? 0))[0];
        if (tgt) { const take = Math.min(1.5, 0.3 * (tgt.store ?? 0)); tgt.store = (tgt.store ?? 0) - take; p.store = Math.min(8, (p.store ?? 0) + take); eased(p, 'goods'); const d = act('steal', p, [tgt], (p.store ?? 0) < 0.4 ? 'need' : 'want'); slight(w, tgt, p.id, 0.2 + 0.3 * c01(take), d.id); } }
      // Striking: from a grudge or a wish to stand above, at one she can beat (by standing); it hurts, and who she hurt does not forget.
      const strikeBase = DEEDS.INJURE * drive(p) * riskOf(w, p) * personaRisk(p, 'injure') * Math.max(pull.revenge, pull.standing) * (0.3 + willOf(w, p)), strikeRoll = lead === 'revenge' || lead === 'standing' ? u(seed, 'ij', p.id, tick) : 1;
      if (strikeRoll < strikeBase && strikeRoll >= strikeBase * (1 - restraint(w, p, 'injure'))) held(p, lead, 0.05 * wants[lead]);
      if (strikeRoll < strikeBase * (1 - restraint(w, p, 'injure'))) {
        const mine = standingOf(w, p), tgt = here.filter(q => q.id !== p.id && !(p.parentIds?.includes(q.id) || q.parentIds?.includes(p.id)) && !guarded(w, q, tick) && standingOf(w, q) < mine + 0.05).sort((a, b) => (lead === 'revenge' ? grudgeOf(p, b.id) - grudgeOf(p, a.id) : standingOf(w, b) - standingOf(w, a)))[0];
        if (tgt && (lead === 'standing' || grudgeOf(p, tgt.id) > 0.2)) { tgt.health = Math.max(0.05, (tgt.health ?? 1) - 0.3 * (0.5 + c01(mine - standingOf(w, tgt)))); eased(p, lead); const d = act('injure', p, [tgt], lead === 'revenge' ? 'spite' : 'rank'); harmed(w, tgt, 0.4, `person:${p.id}`); slight(w, tgt, p.id, 0.4, d.id); } }
    }
    // The character of the place, from what presses on it and what its people are like (tight where threat is high, and where its people are cautious and bound to one another).
    const threat = c01(0.5 * c01(e.pain / 3) + 0.3 * c01(2 * e.pred) + 0.4 * c01(2 * here.filter(sick).length / Math.max(1, here.length))), mean = (l: 'cohesion' | 'memory' | 'sensing') => here.length ? here.reduce((t, q) => t + express(w, q, l), 0) / here.length : 0.5;
    const tight = c01(0.5 * threat + 0.25 * mean('cohesion') + 0.25 * (mean('memory') + mean('sensing')) / 2 + tightenOf(w, siteId));
    // An outbreak no one can trace, in a place that is tight and afraid: someone is blamed, the one most held against by the rest.
    const lately = md.deeds.filter(d => d.siteId === siteId && tick - d.tick < ECO_FIND_WINDOW);
    if (here.filter(sick).length >= 2 && !lately.some(d => d.found) && tight > 0.45 && u(seed, 'scape', siteId, tick) < DEEDS.SCAPE * tight && !lately.some(d => d.kind === 'accuse')) {
      const mark = here.map(q => ({ q, v: here.reduce((t, o) => t + (o.id === q.id ? 0 : grudgeOf(o, q.id)), 0) - 0.5 * standingOf(w, q) })).sort((a, b) => b.v - a.v)[0];
      if (mark && mark.v > 0.2) { const d = act('accuse', mark.q, here.filter(sick)); d.found = true; d.response = 'accuse'; d.accused = mark.q.id; d.motive = 'illness';
        for (const o of here) if (o.id !== mark.q.id) slight(w, o, mark.q.id, 0.12, d.id);
        const nn = md.norms.find(x => x.siteId === siteId && x.kind === 'infect'); if (nn) nn.strength = c01(nn.strength + 0.1); else md.norms.push({ id: `norm:${siteId}:infect`, siteId, kind: 'infect', since: tick, by: mark.q.id, strength: 0.15, times: 0 });
        w.records.push({ id: d.id + ':accused', parents: [mark.q.id, ...d.victims], step: tick, domain: 'usage', process: 'one blamed for sickness no one could trace', parts: ['tether', 'envelope'], values: { tight },
          reason: `Sickness spread among them and no one could say whence, and ${mark.q.name} was named for it, the one most held against by the rest.` });
        if (u(seed, 'scx', d.id, tick) < DEEDS.EXILE * tight) { const to = w.sites.filter(s => s.id !== siteId)[Math.floor(u(seed, 'scto', d.id, tick) * Math.max(1, w.sites.length - 1))]; if (to) { mark.q.siteId = to.id; mark.q.home = undefined; noteMove(mark.q, 'exile'); md.exiled++; } } } }
    // Finding out: harm that fell on this place is traced back, by those who saw or were told; a few remember who. Then the place answers, in the way its character and the doer's standing leave open.
    for (const d of md.deeds) {
      if (d.found || d.siteId !== siteId || tick - d.tick > ECO_FIND_WINDOW * (d.hidden ? 8 : 1)) continue; const actor = by.get(d.actor); if (!actor) continue;
      const watchers = here.filter(q => q.id !== d.actor), keen = watchers.length ? watchers.reduce((t, q) => t + (express(w, q, 'sensing') + express(w, q, 'memory')) / 2, 0) / watchers.length : 0;
      if (u(seed, 'find', d.id, tick) >= DEEDS.FIND * (0.3 + keen) * (d.kind === 'take' ? 1.5 : 1) * (d.hidden ? 0.25 : 1) * (1 - Math.min(0.8, 0.5 * loreGain(actor, d.kind))) * (d.kind === 'skim' ? (0.5 + Math.min(3, d.size ?? 0)) * HYPO.FIND : 1)) continue;
      const touched = d.kind === 'befoul' ? watchers : d.victims.map(id => by.get(id)).filter(Boolean) as NativePerson[];
      const kinShare = watchers.length ? watchers.filter(q => actor.parentIds?.includes(q.id) || q.parentIds?.includes(actor.id) || (actor.parentIds ?? []).some(x => q.parentIds?.includes(x))).length / watchers.length : 0, rank = c01(standingOf(w, actor) / 2);
      for (const t of touched) slight(w, t, d.actor, 0.2, d.id);
      // Kept quiet: where the doer's kin are many or her standing high, a place that would rather not know closes over it; the hurt keep it, and it may come out later.
      if (!d.hidden && u(seed, 'hide', d.id, tick) < c01(0.15 + 0.5 * kinShare + 0.3 * rank) * (1 - 0.6 * tight) * 0.9) { d.hidden = true; d.response = 'hide';
        w.records.push({ id: d.id + ':hid', parents: [d.actor, ...d.victims], step: tick, domain: 'usage', process: 'a deed kept quiet', parts: ['envelope'], values: { kin: kinShare, standing: rank }, reason: `Those who knew of what ${actor.name} had done kept it among themselves, her kin being many or her word weighing, and the place did not speak of it.` }); continue; }
      // What she says: own it, deny it, or lay it on another; believed or not by how far her word has held with those who hear it. A lie that was believed may come out, and then it is worse for her.
      let owed = 1; const serious0 = d.kind === 'poison' || d.kind === 'take' || d.kind === 'injure';
      if (CLAIMS.on) {
        if (d.lie) { d.said = 'caught'; owed = 1.5; noteClaim(w, watchers, d.actor, false, 2); const cleared = d.blamed ? by.get(d.blamed) : undefined; if (cleared) { noteClaim(w, watchers, cleared.id, true, 1); slight(w, cleared, d.actor, 0.3, d.id); } }
        else { const a = answer(w, d.id, actor, watchers, keen, tight, serious0);
          if (a.said === 'confessed') { d.said = 'confessed'; owed = 0.8; noteClaim(w, watchers, d.actor, true, 1); }
          else if (a.believed) { d.said = a.said; d.lie = true; d.hidden = true; if (a.target) { d.blamed = a.target.id; a.target.mood = Math.max(-1, (a.target.mood ?? 0) - 0.25); const aff = (w.affinity ??= {}); for (const q of watchers) aff[`${q.id}>${a.target.id}`] = (aff[`${q.id}>${a.target.id}`] ?? 0) - 0.4; slight(w, a.target, d.actor, 0.3, d.id); }
            w.records.push({ id: d.id + ':said', parents: [d.actor, ...d.victims], step: tick, domain: 'usage', process: a.said === 'denied' ? 'a deed denied and believed' : 'a deed laid on another and believed', parts: ['envelope'], values: { believed: 1 }, reason: `${actor.name} ${a.said === 'denied' ? 'said it was not so' : `said it was ${a.target?.name ?? 'another'}`}, and those who heard her believed it.` }); continue; }
          else { d.said = a.said; owed = a.said === 'blamed' ? 1.6 : 1.4; noteClaim(w, watchers, d.actor, false, a.said === 'blamed' ? 2 : 1); } }
      }
      d.found = true; d.foundAt = tick; if (d.kind === 'skim') exposed(w, actor, d, watchers);
      let n = md.norms.find(x => x.siteId === siteId && x.kind === d.kind);
      const care = watchers.length ? watchers.reduce((t, q) => t + express(w, q, 'cohesion'), 0) / watchers.length : 0.5;
      if (!n) { n = { id: `norm:${siteId}:${d.kind}`, siteId, kind: d.kind, since: tick, by: touched[0]?.id ?? d.actor, strength: 0, times: 0, chain: [{ t: tick, e: 'origin', actor: d.actor, by: touched.map(x => x.id).slice(0, 4) }] }; md.norms.push(n);
        w.records.push({ id: `${n.id}:${tick}`, parents: [d.actor, ...d.victims], step: tick, domain: 'usage', process: `the first ${FIRST[d.kind]} found out`, parts: ['tether', 'envelope'], values: { found: 1 },
          reason: `${actor.name} ${DOES[d.kind]} at ${w.sites.find(s => s.id === siteId)?.name ?? siteId}, and it was found out, and what was said of it then is where the place's custom began.` }); }
      // How it is met: shame first where the place is loose and the doer ordinary, shunning where it is tight, putting right where it can be, putting out where it has gone far.
      const serious = d.kind === 'poison' || d.kind === 'take' || d.kind === 'injure' || n.strength >= 0.5, cohe = mean('cohesion');
      const options: [Response, number][] = [['ridicule', (0.5 * (1 - tight) + 0.3 * (1 - rank) + 0.1) * (serious ? 0.4 : 1)], ['shun', 0.4 * tight + 0.2 * cohe + 0.05], ['repair', d.kind === 'befoul' || d.kind === 'take' ? 0.3 * cohe + 0.3 * mean('memory') + 0.05 : 0], ['expel', serious ? 0.6 * tight * (0.3 + n.strength) * (1 - rank) : 0.02]];
      const tot = options.reduce((t, o) => t + o[1], 0); let x = u(seed, 'resp', d.id, tick) * tot, resp: Response = 'ridicule'; for (const [k, v] of options) { x -= v; if (x <= 0) { resp = k; break; } }
      d.response = resp; let gain = DEEDS.CONDEMN * (0.4 + care) * owed; (n.chain ??= []).push({ t: tick, e: 'found', resp, actor: d.actor }); if (n.chain.length > 60) n.chain.splice(1, 1);
      // Outlets blocked: where she cannot answer back or leave (tight, and her kin and bonds are here), what is done to her turns inward as bad conscience (Nietzsche, Second Essay).
      if (resp === 'ridicule' || resp === 'shun') { const kinHere = here.filter(q => actor.parentIds?.includes(q.id) || q.parentIds?.includes(actor.id)).length + ((w.bonds ?? []).some(b => !b.endedAt && (b.a === actor.id || b.b === actor.id)) ? 1 : 0), trapped = tight * c01(kinHere / 3); actor.guilt = c01((actor.guilt ?? 0) + 0.3 * trapped); }
      if (resp === 'repair') for (const db of md.debts ?? []) if (db.deedId === d.id && db.paid < db.owed) { db.paid = db.owed; db.by = 'repair'; }
      if (resp === 'ridicule') { actor.mood = Math.max(-1, (actor.mood ?? 0) - 0.25); gain *= 0.6; }
      else if (resp === 'shun') { const aff = (w.affinity ??= {}); for (const q of watchers) aff[`${q.id}>${actor.id}`] = (aff[`${q.id}>${actor.id}`] ?? 0) - 0.6; gain *= 1.1; }
      else if (resp === 'repair') { if (d.kind === 'befoul') e.dirt = c01(e.dirt - 0.3); else { const give = 0.5 * (actor.store ?? 0); actor.store = (actor.store ?? 0) - give; const to = touched[0]; if (to) to.store = (to.store ?? 0) + give; } noteLife(w, 'deed', actor, 0.1, undefined, d.id); gain *= 0.7; }
      NORMFLOW.gain += c01(n.strength + gain) - n.strength; NORMFLOW.gains++; n.strength = c01(n.strength + gain); n.times++;
      if (resp === 'expel' || (n.strength >= 0.5 && u(seed, 'exile', d.id, tick) < DEEDS.EXILE * (n.strength) * care * (1 - rank))) {
        d.response = 'expel'; const to = w.sites.filter(s => s.id !== siteId).sort((a, b) => (a.id < b.id ? -1 : 1))[Math.floor(u(seed, 'exto', d.id, tick) * Math.max(1, w.sites.length - 1))];
        if (to) { actor.siteId = to.id; actor.home = undefined; noteMove(actor, 'exile'); md.exiled++; noteLife(w, 'grievance', actor, 0.3, undefined, d.id);
          w.records.push({ id: `exile:${d.id}`, parents: [d.actor], step: tick, domain: 'usage', process: 'one put out', parts: ['tether'], values: { strength: n.strength }, reason: `${actor.name} was put out of ${w.sites.find(s => s.id === siteId)?.name ?? siteId} for it, and went to ${to.name}.` }); } }
      else w.records.push({ id: `${d.id}:${resp}`, parents: [d.actor, ...d.victims], step: tick, domain: 'usage', process: `a deed met with ${resp}`, parts: ['tether'], values: { tight, strength: n.strength }, reason: resp === 'ridicule' ? `The place made light of ${actor.name} for it until she felt it.` : resp === 'shun' ? `The place turned its back on ${actor.name}, and none would sit with her.` : `${actor.name} was made to put right what she had done.` });
    }
  }
  // Debts weigh on those who owe them; a conscience that has grown heavy pays them unasked.
  for (const db of md.debts ?? []) { if (db.paid >= db.owed) continue; const d = by.get(db.debtor); if (!d) continue; const cons = (express(w, d, 'cohesion') + express(w, d, 'memory')) / 2; d.guilt = c01((d.guilt ?? 0) + 0.03 * cons * (db.owed - db.paid));
    if ((d.guilt ?? 0) > 0.5 && u(seed, 'conscience', db.id, tick) < 0.1) { db.paid = db.owed; db.by = 'conscience'; d.guilt = (d.guilt ?? 0) * 0.5; if (w.eco?.sites[d.siteId] && md.deeds.find(x => x.id === db.deedId)?.kind === 'befoul') w.eco.sites[d.siteId]!.dirt = c01(w.eco.sites[d.siteId]!.dirt - 0.15);
      w.records.push({ id: `${db.id}:paid`, parents: [db.debtor, db.creditor], step: tick, domain: 'usage', process: 'a debt paid unasked', parts: ['tether'], values: { owed: db.owed }, reason: `${d.name} put right what she owed ${w.people.find(x => x.id === db.creditor)?.name ?? 'one she had wronged'}, though none had made her.` }); } }
  for (const p of alive) if (p.guilt) { p.guilt *= 0.985; if (p.guilt < 0.01) p.guilt = undefined; else p.mood = Math.max(-1, (p.mood ?? 0) - 0.006 * p.guilt); }
  // A custom is kept up by being re-found and fades when it is not; it travels with those who go between places (bonds and kin carry what their place holds).
  for (const n of md.norms) { NORMFLOW.fade += n.strength * (1 - DEEDS.FADE); n.strength *= DEEDS.FADE; }
  md.norms = md.norms.filter(n => n.strength > 0.03);
  for (const b of w.bonds ?? []) { if (b.endedAt) continue; const x = by.get(b.a), y = by.get(b.b); if (!x || !y || x.siteId === y.siteId) continue;
    for (const [from, to] of [[x, y], [y, x]] as const) for (const n of md.norms.filter(q => q.siteId === from.siteId)) if (u(seed, 'carry', `${n.id}:${to.id}`, tick) < DEEDS.CARRY && normAt(w, to.siteId, n.kind) < n.strength * 0.6) {
      const t = md.norms.find(q => q.siteId === to.siteId && q.kind === n.kind); if (t) t.strength = c01(t.strength + 0.1 * n.strength); else md.norms.push({ id: `norm:${to.siteId}:${n.kind}`, siteId: to.siteId, kind: n.kind, since: tick, by: from.id, strength: 0.5 * n.strength, times: 0, chain: [{ t: tick, e: 'carried', by: [from.id] }] }); } }
  md.deeds = md.deeds.filter(d => tick - d.tick < 4000 || d.found).slice(-600);
}
const ECO_FIND_WINDOW = 400;
export function deedsReport(w: NativeCivilization) { const md = w.mores, by: Record<string, number> = {}; for (const d of md?.deeds ?? []) by[d.kind] = (by[d.kind] ?? 0) + 1; const norms: Record<string, string> = {}; for (const n of md?.norms ?? []) norms[`${n.siteId}:${n.kind}`] = n.strength.toFixed(2); return { deeds: by, found: (md?.deeds ?? []).filter(d => d.found).length, norms, exiled: md?.exiled ?? 0 }; }
void disposition;
