// Sparse worldline + knot prototype (instrumentation only; wired into no game system, never saved).
// It PROJECTS an already-grown NativeCivilization into two stores and nothing else, then audits
// whether a life, a contested contact and a material can be reconstructed from them alone.
// Engine posits (ours, not research): a contact is a knot only when someone first meets a referent
// or the received form differed from the shown one (strict: the world's first sign about it); wounds, adopted craft and the end-of-youth imprint (w.lifeEvents) are always knots; births, deaths, bonds and takings are always
// knots. Everything else is folded into worldline segments.
import type { NativeCivilization, NativeReceipt } from './native-civilization';
import { nativeConcepts } from './native-civilization';

export interface WorldlineSegment {
  startTick: number; endTick: number;
  /** Dominant concept kind signed about, e.g. "signing:ground". */
  activity: string;
  location: string;
  /** From the segment's own outcomes: thriving (>=2/3 success), mixed, struggling (<1/3). */
  disposition: 'thriving' | 'mixed' | 'struggling';
  nearbyEntities: string[];
}
export interface Knot {
  id: string; tick: number; participants: string[];
  physicalOutcome: string; location: string;
}
export interface Braid { worldlines: Record<string, WorldlineSegment[]>; knots: Knot[] }

const SEGMENT_MAX = 60;

export function projectBraid(w: NativeCivilization): Braid {
  const concepts = nativeConcepts(w), home = new Map(w.people.map(p => [p.id, p.siteId]));
  const knots: Knot[] = [], met = new Set<string>();
  const open = new Map<string, { start: number; end: number; loc: string; kinds: Record<string, number>; ok: number; n: number; near: Set<string> }>();
  const worldlines: Record<string, WorldlineSegment[]> = Object.fromEntries(w.people.map(p => [p.id, []]));
  const close = (id: string) => {
    const s = open.get(id); if (!s) return;
    const kind = Object.entries(s.kinds).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'idle', r = s.ok / Math.max(1, s.n);
    (worldlines[id] ??= []).push({ startTick: s.start, endTick: s.end, activity: `signing:${kind}`, location: s.loc,
      disposition: r >= 2 / 3 ? 'thriving' : r < 1 / 3 ? 'struggling' : 'mixed', nearbyEntities: [...s.near].sort() });
    open.delete(id);
  };
  const touch = (id: string, e: NativeReceipt, loc: string, other: string) => {
    let s = open.get(id);
    if (s && (s.loc !== loc || e.tick - s.start >= SEGMENT_MAX)) { close(id); s = undefined; }
    if (!s) { s = { start: e.tick, end: e.tick, loc, kinds: {}, ok: 0, n: 0, near: new Set() }; open.set(id, s); }
    const k = concepts.get(e.referent)?.kind ?? 'unknown';
    s.end = e.tick; s.kinds[k] = (s.kinds[k] ?? 0) + 1; s.n++; if (e.success) s.ok++;
    s.near.add(other); s.near.add(e.referent);
  };
  for (const e of w.episodes) {
    const loc = e.visitSiteId ?? home.get(e.actor) ?? 'unknown';
    // Strict first meeting: the first time anyone in the world signs about a referent. A person's later firsts are folded into their segments.
    const first = met.has(e.referent) ? [] : [e.actor, e.listener]; met.add(e.referent);
    const garbled = e.received.join() !== e.form.join();
    if (first.length || garbled) knots.push({ id: e.id, tick: e.tick, participants: [e.actor, e.listener, e.referent], location: loc,
      physicalOutcome: [first.length ? `first-meeting:${first.join('+')}` : '', garbled ? 'received-differs' : '', e.success ? 'success' : 'failure'].filter(Boolean).join(';') });
    touch(e.actor, e, loc, e.listener); touch(e.listener, e, loc, e.actor);
  }
  for (const id of [...open.keys()]) close(id);
  for (const p of w.people) {
    if (p.bornAt !== undefined) knots.push({ id: `birth:${p.id}`, tick: p.bornAt, participants: [p.id, ...(p.parentIds ?? [])], physicalOutcome: 'birth', location: p.siteId });
    if (p.diedAt !== undefined) knots.push({ id: `death:${p.id}`, tick: p.diedAt, participants: [p.id], physicalOutcome: `death:${p.cause ?? 'unrecorded'}`, location: p.siteId });
  }
  for (const b of w.bonds ?? []) knots.push({ id: `bond:${b.a}:${b.b}:${b.tick}`, tick: b.tick, participants: [b.a, b.b], physicalOutcome: b.moved ? `bond;moved:${b.moved}` : 'bond', location: b.siteId });
  for (const l of w.lifeEvents ?? []) knots.push({ id: l.id, tick: l.tick, participants: [l.personId, ...(l.other ? [l.other] : [])], physicalOutcome: `${l.kind}:${l.value}`, location: l.siteId });
  for (const t of w.takings ?? []) knots.push({ id: t.id, tick: t.tick, participants: [t.takerId, t.hostId], physicalOutcome: `taking:${t.amount.toFixed(2)}`, location: t.atSite });
  knots.sort((a, b) => a.tick - b.tick || a.id.localeCompare(b.id));
  return { worldlines, knots };
}

/** Test 1. Ledger-side life events (births of self/children, deaths of kin, bonds, takings) vs. braid recall,
 *  plus how many of the person's own story/posit citations still resolve to a knot or a covering segment. */
export function auditLife(w: NativeCivilization, b: Braid, personId: string) {
  const p = w.people.find(x => x.id === personId);
  if (!p) throw new Error(`no person ${personId}`);
  const kin = new Set([...(p.parentIds ?? []), ...w.people.filter(c => c.parentIds?.includes(p.id)).map(c => c.id)]);
  const truth = new Set<string>([
    ...(p.bornAt !== undefined ? [`birth:${p.id}`] : []),
    ...w.people.filter(c => c.parentIds?.includes(p.id)).map(c => `birth:${c.id}`),
    ...w.people.filter(c => kin.has(c.id) && c.diedAt !== undefined).map(c => `death:${c.id}`),
    ...(w.bonds ?? []).filter(x => x.a === p.id || x.b === p.id).map(x => `bond:${x.a}:${x.b}:${x.tick}`),
    ...(w.takings ?? []).filter(t => t.takerId === p.id || t.hostId === p.id).map(t => t.id)]);
  const knotIds = new Set(b.knots.filter(k => k.participants.includes(p.id) || k.participants.some(x => kin.has(x) && k.physicalOutcome.startsWith('death'))).map(k => k.id));
  const recalled = [...truth].filter(t => knotIds.has(t));
  const byId = new Map(w.episodes.map(e => [e.id, e])), knotSet = new Set(b.knots.map(k => k.id)), segs = b.worldlines[p.id] ?? [];
  const cites = [...p.stories.map(s => s.episodeId), ...(p.posits ?? []).flatMap(x => x.grounds)].filter(id => byId.has(id));
  let exact = 0, segment = 0, lost = 0;
  for (const id of cites) {
    const e = byId.get(id)!;
    if (knotSet.has(id)) exact++;
    else if (segs.some(s => s.startTick <= e.tick && e.tick <= s.endTick && s.nearbyEntities.includes(e.referent) && (s.nearbyEntities.includes(e.actor) || s.nearbyEntities.includes(e.listener)))) segment++;
    else lost++;
  }
  // "Most important": the knot touching this person with the most participants who later recur in their own knots.
  const mine = b.knots.filter(k => k.participants.includes(p.id));
  return { personId, lifeEvents: truth.size, recalled: recalled.length, missing: [...truth].filter(t => !knotIds.has(t)),
    knotsTouching: mine.length, segments: segs.length, citations: cites.length, citationsExact: exact, citationsInSegment: segment, citationsLost: lost,
    nonContactKnots: mine.filter(k => !k.id.startsWith('contact:')).map(k => `${k.id} @${k.tick} ${k.physicalOutcome}`) };
}

/** Test 2. For each two-person knot: what each participant's own worldline held BEFORE it. Divergence is
 *  counted only on fields actually stored; no motive or speech is generated. */
export function auditDivergence(b: Braid, knot: Knot) {
  const people = knot.participants.filter(x => b.worldlines[x]);
  const views = people.map(id => {
    const prior = (b.worldlines[id] ?? []).filter(s => s.endTick < knot.tick);
    const last = prior.at(-1);
    const others = people.filter(o => o !== id);
    return { id, priorSegments: prior.length, lastDisposition: last?.disposition ?? 'none', lastLocation: last?.location ?? 'none',
      priorWithOther: prior.filter(s => others.some(o => s.nearbyEntities.includes(o))).length,
      priorKnots: b.knots.filter(k => k.tick < knot.tick && k.participants.includes(id)).length };
  });
  const fields = ['lastDisposition', 'lastLocation', 'priorWithOther', 'priorKnots'] as const;
  const differing = views.length < 2 ? [] : fields.filter(f => new Set(views.map(v => String(v[f]))).size > 1);
  return { knotId: knot.id, outcome: knot.physicalOutcome, views, differing };
}

/** Test 3. A referent's biography from the braid vs. the full ledger. */
export function auditMaterial(w: NativeCivilization, b: Braid, referent: string) {
  const eps = w.episodes.filter(e => e.referent === referent);
  const truthHandlers = new Set(eps.flatMap(e => [e.actor, e.listener]));
  const truthSites = new Set(eps.map(e => e.visitSiteId ?? w.people.find(p => p.id === e.actor)?.siteId));
  const ks = b.knots.filter(k => k.participants.includes(referent));
  const segHandlers = new Set(Object.entries(b.worldlines).filter(([, ss]) => ss.some(s => s.nearbyEntities.includes(referent))).map(([id]) => id));
  const braidHandlers = new Set([...ks.flatMap(k => k.participants.filter(x => x !== referent)), ...segHandlers]);
  return { referent, ledgerContacts: eps.length, knots: ks.length, firstKnot: ks[0] ? `${ks[0].id} @${ks[0].tick}` : null,
    handlersLedger: truthHandlers.size, handlersRecovered: [...truthHandlers].filter(h => braidHandlers.has(h)).length,
    sitesLedger: truthSites.size, sitesRecovered: [...truthSites].filter(s => ks.some(k => k.location === s) || Object.values(b.worldlines).some(ss => ss.some(x => x.location === s && x.nearbyEntities.includes(referent)))).length,
    failuresLedger: eps.filter(e => !e.success).length, failuresInKnots: ks.filter(k => k.physicalOutcome.includes('failure')).length,
    transformations: 0, transformationNote: 'the ledger records signing ABOUT this thing; no extraction, shaping or transfer of it exists to recover' };
}

/** The least a contact must keep for its minds to be regenerated: who, about what, how it went, and whether what the listener expected differed.
 *  Forms, received forms, routing and parent lists are left out (they are the bulk of a receipt). */
export interface ContactDigest { id: string; tick: number; actor: string; listener: string; referent: string; gameId: string; response: NativeReceipt['response']; success: boolean; mismatch: boolean; witnesses?: string[] }
export const contactDigest = (w: NativeCivilization): ContactDigest[] => w.episodes.map(e => ({ id: e.id, tick: e.tick, actor: e.actor, listener: e.listener, referent: e.referent, gameId: e.gameId, response: e.response, success: e.success, mismatch: !!e.mismatch, ...(e.witnesses?.length ? { witnesses: e.witnesses } : {}) }));
export interface DerivedPosit { holder: string; about: string; state: string; episodeId: string }
/** Regenerates every person's posit states by replaying the digest in order (mirror of addMinds, states only: grounds and teachers are not regenerated). */
export function derivePosits(digest: readonly ContactDigest[]): DerivedPosit[] {
  const out: DerivedPosit[] = [], failures = new Map<string, number>();
  const put = (holder: string, about: string, state: string, episodeId: string) => out.push({ holder, about, state, episodeId });
  for (const e of digest) {
    const key = `${e.referent}|${[e.actor, e.listener].sort().join('|')}`, earlier = failures.get(key) ?? 0;
    if (e.response === 'repair') {
      put(e.actor, e.listener, e.mismatch ? 'kept-other-way' : 'unattending', e.id);
      const learned = out.filter(p => p.holder === e.listener && p.about !== e.listener && (p.state === 'unattending' || p.state === 'kept-other-way') && p.episodeId !== e.id);
      const st = e.mismatch && learned.some(p => p.state === 'kept-other-way') ? 'kept-other-way' : learned.some(p => p.state === 'unattending') ? 'unattending' : undefined;
      if (st) put(e.listener, e.listener, st, e.id);
    } else if (e.response === 'coordinate') {
      if (earlier) { put(e.actor, e.listener, 'came-to-trust', e.id); put(e.listener, e.actor, 'came-to-trust', e.id); } else put(e.listener, e.actor, 'knows-the-work', e.id);
    } else put(e.listener, e.actor, 'delights', e.id);
    for (const id of e.witnesses ?? []) put(id, e.response === 'repair' ? e.listener : e.actor, e.response === 'repair' ? (e.mismatch ? 'kept-other-way' : 'unattending') : e.response === 'coordinate' ? 'knows-the-work' : 'delights', e.id);
    if (!e.success) failures.set(key, earlier + 1);
  }
  return out;
}
