/**
 * Sellarsian world-models. Interiority is never read off directly: each person starts from
 * public (Rylean) deeds in the fenced ledger, and posits inner episodes — motives in others and
 * in themselves — in their own book heritage's vocabulary (Jonesian posits). Everything is
 * derived on read; the only saved state is the optional `woven` list on the protagonist.
 * Posits are hypotheses, never facts or ledger events.
 */
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { characterName } from './amnesiac';
import { ledgerOf, type WorldEvent } from './events';
import { heritageOf } from './corpus-reasoning';
import { termsFor } from './folio-lexicon';
import { STAKE, CLAIM } from './objections';
import { tradeOf } from './replicators';
import { DRIVE_LABEL, lifeOf, moodOf } from './livelihood';
import { incidentsOf } from './upbringing';
import { hash } from './library';

export interface Deed { id: string; text: string; actorId?: string; witnessed: boolean; tick: number; settlementId?: string }
export type PositKind = 'other' | 'self' | 'inherited';
/** How a posit was admitted: unsupported guess, fitted to prior belief, or fought against it. */
export type Intake = 'provisional' | 'coherent' | 'contested';
export interface Posit { id: string; holderId: string; kind: PositKind; aboutId?: string; claim: string; term: string; confidence: number; deedIds: string[]; heritage: string; intake?: Intake }
export interface FaultLine { a: string; b: string; why: string }
/** `drag` (0–1) is cognitive strain from deeds that clashed with prior belief. */
export interface WorldModel { holderId: string; deeds: Deed[]; posits: Posit[]; faults: FaultLine[]; drag: number }

export const LOCK_CONVICTION = 0.85;
export const PROVISIONAL = 0.35, COHERE = 0.15, CLASH = 0.2, REPEAT = 0.05, CLASH_STRAIN = 0.25, EASE = 0.05;
const HARM = /steal|stole|took|lie|lied|deceiv|strike|struck|weight|raid|crime|shav/i;

export interface Prior { hostile: boolean; confidence: number; intake: Intake }
const r2 = (n: number) => Math.round(n * 100) / 100;
/**
 * The intake sieve (no Myth of the Given): a seen deed never becomes belief directly. With no
 * prior it enters provisionally; fitting the prior reinforces it; contradicting it lowers
 * confidence, adds strain, and only flips the theory once the old one has worn thin.
 */
export function situate(prior: Prior | undefined, d: Deed): { prior: Prior; strain: number; clash: boolean; against?: string } {
  const hostile = HARM.test(d.text);
  if (!prior) return { prior: { hostile, confidence: PROVISIONAL, intake: 'provisional' }, strain: 0, clash: false };
  if (prior.hostile === hostile) {
    const up = prior.intake === 'provisional' ? REPEAT : COHERE;
    return { prior: { hostile, confidence: r2(Math.min(0.95, prior.confidence + up)), intake: prior.intake === 'provisional' && prior.confidence + up < 0.5 ? 'provisional' : 'coherent' }, strain: -EASE, clash: false };
  }
  const left = r2(prior.confidence - CLASH), against = prior.hostile ? 'they act from ill motive' : 'they keep faith';
  if (left < 0.2) return { prior: { hostile, confidence: PROVISIONAL, intake: 'contested' }, strain: CLASH_STRAIN, clash: true, against };
  return { prior: { ...prior, confidence: left, intake: 'contested' }, strain: CLASH_STRAIN, clash: true, against };
}

const actorOf = (e: WorldEvent) => e.arbitration?.actorId ?? e.id.match(/resident-\d+/)?.[0];

/** Public deeds the person did or saw. */
export function deedsOf(s: AmnesiacState, c: CharacterCard): Deed[] {
  return ledgerOf(s).filter(e => actorOf(e) === c.id || (e.witnesses ?? []).includes(c.id))
    .map(e => ({ id: e.id, text: e.text, ...(actorOf(e) ? { actorId: actorOf(e)! } : {}), witnessed: actorOf(e) !== c.id, tick: e.tick ?? 0, ...(e.settlementId ? { settlementId: e.settlementId } : {}) }))
    .sort((a, b) => b.tick - a.tick).slice(0, 40);
}

const conf = (n: number, base = 0.4) => Math.min(0.95, Math.round((base + n * 0.15) * 100) / 100);

const cache = new WeakMap<AmnesiacState, Map<string, WorldModel>>();
export function worldModelOf(s: AmnesiacState, c: CharacterCard): WorldModel {
  const b = cache.get(s) ?? new Map<string, WorldModel>(); cache.set(s, b);
  const hit = b.get(c.id); if (hit) return hit;
  const m = buildModel(s, c); b.set(c.id, m); return m;
}
function buildModel(s: AmnesiacState, c: CharacterCard): WorldModel {
  const h = heritageOf(c), t = termsFor(h.id), deeds = deedsOf(s, c), posits: Posit[] = [];
  const who = (id: string) => { const x = s.characters.find(y => y.id === id); return x ? characterName(x, 0) : 'someone'; };
  const faults: FaultLine[] = [];
  // Others: witnessed deeds pass one by one through the intake sieve against the prior model.
  const byActor = new Map<string, Deed[]>();
  for (const d of deeds) if (d.witnessed && d.actorId && d.actorId !== c.id) byActor.set(d.actorId, [...(byActor.get(d.actorId) ?? []), d]);
  for (const id of Object.keys(c.bonds ?? {})) if (id !== 'player' && !byActor.has(id) && s.characters.some(x => x.id === id)) byActor.set(id, []);
  let drag = 0;
  for (const [id, ds] of byActor) {
    const bond = c.bonds?.[id] ?? 0;
    let prior: Prior | undefined = bond ? { hostile: bond < 0, confidence: conf(Math.abs(bond)), intake: 'coherent' } : undefined;
    for (const d of [...ds].sort((a, b) => a.tick - b.tick)) {
      const r = situate(prior, d);
      prior = r.prior; drag = Math.min(1, Math.max(0, drag + r.strain));
      if (r.clash) faults.push({ a: `posit:${c.id}:${id}`, b: d.id, why: `saw ${who(id)} ${d.text}, against the belief that ${r.against}` });
    }
    if (!prior) continue;
    const claim = prior.hostile ? `${who(id)} is moved by ${t.motive}; what they do in public betrays it` : `${who(id)} keeps faith; their ${t.self} runs toward the common good`;
    posits.push({ id: `posit:${c.id}:${id}`, holderId: c.id, kind: 'other', aboutId: id, claim, term: t.motive, confidence: prior.confidence, intake: prior.intake, deedIds: ds.map(d => d.id), heritage: h.label });
  }
  // Self: introspection learned from the same theory, applied to one's own deeds and condition.
  const own = deeds.filter(d => !d.witnessed), mood = moodOf(c);
  posits.push({ id: `posit:${c.id}:self`, holderId: c.id, kind: 'self', aboutId: c.id,
    claim: mood.temper === 'composed' ? `I am a creature of ${t.self}, wanting ${DRIVE_LABEL[lifeOf(c).drive]}` : `There is ${t.strain} in me; I feel it as ${mood.temper} temper and ${mood.morale} spirits`,
    term: mood.temper === 'composed' ? t.self : t.strain, confidence: conf(own.length, 0.5), deedIds: own.map(d => d.id), heritage: h.label });
  // Inherited: preformed model from trade, kin, creed and childhood.
  const dom = STAKE[tradeOf(c)];
  if (dom) posits.push({ id: `posit:${c.id}:trade`, holderId: c.id, kind: 'inherited', claim: `As a ${tradeOf(c)}, I hold that ${CLAIM[dom]}`, term: t.self, confidence: 0.7, deedIds: [], heritage: h.label });
  for (const p of c.kin?.parents ?? []) if (s.characters.some(x => x.id === p))
    posits.push({ id: `posit:${c.id}:kin:${p}`, holderId: c.id, kind: 'inherited', aboutId: p, claim: `I owe ${who(p)} my blood and my first quarrels`, term: t.self, confidence: 0.8, deedIds: [], heritage: h.label });
  const maxim = h.maxims[hash(c.id) % h.maxims.length]!;
  const foreign = (c.woven ?? []).filter(id => !id.startsWith(`posit:${c.id}:`)).length;
  posits.push({ id: `posit:${c.id}:creed`, holderId: c.id, kind: 'inherited', claim: maxim, term: t.radiance, confidence: Math.max(0.2, 0.9 - foreign * 0.1), deedIds: [], heritage: h.label });
  const inc = incidentsOf(s, c)[0];
  if (inc) posits.push({ id: `posit:${c.id}:habit`, holderId: c.id, kind: 'inherited', ...(inc.withId ? { aboutId: inc.withId } : {}), claim: `Since age ${inc.age} I ${inc.quirk}`, term: t.self, confidence: 0.75, deedIds: [], heritage: h.label });
  // Woven posits from other people's theories, now held by this person.
  for (const id of c.woven ?? []) {
    const src = s.characters.find(x => id.startsWith(`posit:${x.id}:`));
    const p = src && worldModelOf(s, src).posits.find(q => q.id === id);
    if (p) posits.push({ ...p, id: `woven:${c.id}:${p.id}`, holderId: c.id, confidence: Math.round(p.confidence * 0.8 * 100) / 100 });
  }
  // Fault lines: same subject judged both hostile and faithful; foreign theories against own creed.
  for (const a of posits) for (const b of posits) if (a.id < b.id && a.aboutId && a.aboutId === b.aboutId && a.kind !== 'inherited' && b.kind !== 'inherited' && /moved by/.test(a.claim) !== /moved by/.test(b.claim))
    faults.push({ a: a.id, b: b.id, why: `two theories of ${who(a.aboutId)} cannot both hold` });
  for (const p of posits) if (p.id.startsWith('woven:') && p.heritage !== h.label) faults.push({ a: p.id, b: `posit:${c.id}:creed`, why: `${p.heritage}'s reading strains ${h.label}'s creed (${t.doubt})` });
  return { holderId: c.id, deeds, posits, faults, drag: r2(drag) };
}

/** Adopt another person's posit into the protagonist's model. Idempotent. */
export function weave(s: AmnesiacState, heroId: string, positId: string): AmnesiacState {
  return { ...s, characters: s.characters.map(c => c.id !== heroId || (c.woven ?? []).includes(positId) ? c : { ...c, woven: [...(c.woven ?? []), positId] }) };
}

/** Mean strong convictions about others per resident, by community. */
/** Communities whose residents hold a conviction strong enough to lock their ground's gears. */
export function convictionByCommunity(s: AmnesiacState): Map<string, number> {
  const sum = new Map<string, [number, number]>();
  for (const c of s.characters) if (c.communityId && c.diedAt === undefined) {
    const strong = worldModelOf(s, c).posits.filter(p => p.confidence >= LOCK_CONVICTION && p.kind === 'other').length;
    const [a, n] = sum.get(c.communityId) ?? [0, 0]; sum.set(c.communityId, [a + strong, n + 1]);
  }
  return new Map([...sum].map(([k, [a, n]]) => [k, a / n]));
}

/** Mean cognitive drag of living residents, by community; it slows their ground's gears. */
export function dragByCommunity(s: AmnesiacState): Map<string, number> {
  const sum = new Map<string, [number, number]>();
  for (const c of s.characters) if (c.communityId && c.diedAt === undefined) {
    const [a, n] = sum.get(c.communityId) ?? [0, 0]; sum.set(c.communityId, [a + worldModelOf(s, c).drag, n + 1]);
  }
  return new Map([...sum].map(([k, [a, n]]) => [k, a / n]));
}
