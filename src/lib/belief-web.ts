// Webs of belief: concentric commitments, each with a ground, plus how much a person cares about
// keeping them coherent. Pure and derived on demand; nothing here is saved, so old books load unchanged.
// Logic is a core commitment, not a guarantee: strongmen and sophists hold it loosely toward outsiders.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash } from './library';
import { capacitiesOf } from './niche';
import { kinOf, wealthOf } from './kinship';
import { creedOfCommunity } from './asymmetry';
import { mindOf } from './mind';
import { heritageOf, precedentFor } from './corpus-reasoning';
import { schoolingOf, DOMAINS } from './education';
import { ledgerOf } from './events';
import { CLAIM, STAKE, domainsOf } from './objections';
import { incidentBeliefs, bodilyClaim } from './bodily-beliefs';
import { communityClaimsOf } from './pass2-generation-tick';
import { adoptedReplicators, renderReplicator, originDescription } from './replicators';
import { performanceProvenance } from './oral-mnemonics';

export type Layer = 'core' | 'inner' | 'middle' | 'periphery';
// 'mimicked': kept a teacher's word with no independent agreement behind it -- form without content,
// same category as a child who repeats cause-and-effect language they don't yet grasp (real signal:
// education.ts's Lesson.mimicked, which is kept===true reached only via the rigidity roll, never
// own===teacherOutlook agreement).
// 'tacit': holds a real, competent disposition that was never built out of propositional justification
// in the first place -- Ryle's knowing-how vs. knowing-that; Dreyfus's account of expertise operating
// past deliberate reasoning. Real signal: education.ts's schoolingOf(s,c).inquiry === 'how', itself
// caused by that resident's own capacitiesOf (dexterity+brawn outweighing cunning+plasticity across
// their whole childhood), not a free-floating trait.
// 'borrowed-authority': ad verecundiam -- held because the source is real, checkably high-standing
// (wealthOf, same signal asymmetry.ts's own standings() uses), not because their trade bears on the
// claim at all (unlike 'heard', which is scoped to a source whose own trade genuinely touches the
// domain). 'motivated': ad consequentiam -- a creed's tenet (asymmetry.ts's CreedKind/CREED_TENET),
// whose real cause is that resident's own community being poorer than its neighbours (asymmetry.ts's
// growAsymmetry/standings), with the cited heritage precedent only ever the available vocabulary for
// it, never the actual reason it's held.
// 'playful': a received telling whose sound shell survived while the explanation behind it decayed
// to nothing (oral-mnemonics.ts's real MnemonicShell + oral-atoms.ts's OralGeometry.explanation --
// surfaced here, not newly built).
export type GroundKind = 'axiom' | 'teacher' | 'heritage' | 'craft' | 'witnessed' | 'heard' | 'mimicked' | 'tacit' | 'borrowed-authority' | 'motivated' | 'playful';
// corroborators: how many real, independent sources could vouch for this, when that count means
// anything (meaningful for 'heard' -- several real tradespeople the asker could have heard it from
// -- not for a single witnessed/craft/axiom ground, so left undefined there). Ad populum: more
// voices never make a claim truer, but judgeArguments' scoring below gives it real psychological
// weight anyway, same as choralReinforcement does for sound.
export interface Ground { kind: GroundKind; text: string; cite?: string | undefined; fromId?: string | undefined; corroborators?: number | undefined }
export interface BeliefNode { id: string; layer: Layer; claim: string; ground: Ground; confidence: number; dependsOn: string[] }
export type EpistemicStance = 'jurist' | 'sophist' | 'strongman' | 'traditionalist' | 'common';
export interface Web { stance: EpistemicStance; coherence: number; nodes: BeliefNode[] }

export const AXIOMS: BeliefNode[] = [
  { id: 'axiom:non-contradiction', layer: 'core', claim: 'a thing cannot both be and not be in the same respect at once', ground: { kind: 'axiom', text: 'it cannot be otherwise' }, confidence: 1, dependsOn: [] },
  { id: 'axiom:sufficient-reason', layer: 'core', claim: 'nothing should be believed without a ground', ground: { kind: 'axiom', text: 'a word without an eye behind it is only breath' }, confidence: 1, dependsOn: [] },
  { id: 'axiom:modus-ponens', layer: 'core', claim: 'what follows from a rule and a fact must be owned', ground: { kind: 'axiom', text: 'if the rule holds and the deed was done, the debt is owed' }, confidence: 1, dependsOn: [] },
];

const nameOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'a neighbour' : 'a neighbour';
const first = (c?: CharacterCard) => nameOf(c).split(/\s+/)[0] ?? 'neighbour';
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? '').toLowerCase();

/** How a person relates to their own web. Capacities decide; the seed breaks ties so equals still differ. */
export function stanceOf(c: CharacterCard): EpistemicStance {
  const k = capacitiesOf(c);
  if (k.brawn >= 1 && k.scruple <= 0 && k.brawn >= k.cunning) return 'strongman';
  if (k.cunning >= 1 && k.scruple <= 0) return 'sophist';
  if (k.scruple >= 1 && k.plasticity <= -1) return 'traditionalist';
  if (k.scruple >= 1 && k.cunning >= 0) return 'jurist';
  return 'common';
}
/** 0..1: how much a contradiction troubles them. Never 1 — nobody is a perfect logician. */
export function coherenceOf(c: CharacterCard): number {
  const k = capacitiesOf(c);
  const base = { jurist: 0.85, traditionalist: 0.6, common: 0.5, sophist: 0.35, strongman: 0.2 }[stanceOf(c)];
  const jitter = (((hash(`${c.id}:coherence`) >>> 0) % 11) - 5) / 100;
  return Math.max(0.05, Math.min(0.92, base + k.scruple * 0.03 + jitter));
}

export function isKin(a: CharacterCard, b: CharacterCard): boolean {
  if (a.id === b.id) return true;
  const ka = kinOf(a), kb = kinOf(b);
  if (ka.lineage && ka.lineage === kb.lineage) return true;
  const ties = [...(ka.parents ?? []), ...(ka.children ?? []), ...(ka.spouseId ? [ka.spouseId] : [])];
  return ties.includes(b.id) || (ka.parents ?? []).some(p => (kb.parents ?? []).includes(p));
}

const webCache = new WeakMap<AmnesiacState, Map<string, Web>>();
export function webOf(s: AmnesiacState, c: CharacterCard): Web {
  const bucket = webCache.get(s) ?? new Map<string, Web>();
  const hit = bucket.get(c.id); if (hit) return hit;
  const learned = s.world?.civic?.profiles[c.id];
  const nodes: BeliefNode[] = [...AXIOMS, ...(learned?.readings ?? []).map(r => ({ id: `learned:${r.episodeId}`, layer: 'inner' as const, claim: r.claim, ground: { kind: 'heritage' as const, text: r.reason, ...(r.fromId ? { fromId: r.fromId } : {}) }, confidence: r.confidence, dependsOn: ['axiom:sufficient-reason'] }))];
  const school = schoolingOf(s, c);
  for (const l of school.lessons.slice(0, 4)) {
    const ground = l.mimicked
      ? { kind: 'mimicked' as const, text: `${l.teacherName} taught me so when I asked "${l.question}", and I have kept to it since`, ...(l.teacherId ? { fromId: l.teacherId } : {}) }
      : { kind: 'teacher' as const, text: l.kept ? `${l.teacherName} taught me so when I asked "${l.question}"` : `I asked ${l.teacherName} "${l.question}" and found the answer wanting`, ...(l.teacherId ? { fromId: l.teacherId } : {}) };
    nodes.push({ id: `teacher:${l.domain}`, layer: 'inner', claim: `on ${DOMAINS[l.domain].label.toLowerCase()}, the ${l.outlook} view is the true one`,
      ground, confidence: l.mimicked ? 0.7 : l.kept ? 0.8 : 0.65, dependsOn: ['axiom:sufficient-reason'] });
  }
  const h = heritageOf(c), pre = precedentFor(c, h.worldview);
  nodes.push({ id: `heritage:${h.id}`, layer: 'inner', claim: pre.maxim.replace(/[.]+$/, ''), ground: { kind: 'heritage', text: `${h.label} says it`, cite: pre.citation?.cite }, confidence: 0.75, dependsOn: [] });
  const domain = STAKE[tradeOf(c)];
  if (domain) nodes.push({ id: `craft:${domain}`, layer: 'middle', claim: CLAIM[domain], ground: { kind: 'craft', text: `I have done the ${tradeOf(c)}'s work and know what it costs` }, confidence: 0.7, dependsOn: [`heritage:${h.id}`] });
  const mind = mindOf(s, c);
  for (const b of mind.beliefs.slice(0, 2)) {
    const mem = mind.memories.find(x => b.support.includes(x.id));
    const text = mem ? `when I was ${mem.ageAtEvent}, ${mem.event.replace(/^i was/i, 'I was').replace(/\.,/g, ',').replace(/[.]+$/, '')}` : `it is how ${mind.teacher || 'my elders'} lived`;
    nodes.push({ id: `mind:${b.id}`, layer: 'middle', claim: b.statement.replace(/[.]+$/, ''), ground: { kind: mem ? 'witnessed' : 'teacher', text }, confidence: b.confidence, dependsOn: [] });
  }
  const events = ledgerOf(s).filter(e => e.settlementId === c.communityId && e.witnesses?.includes(c.id) && e.kind !== 'trade' && e.kind !== 'craft').slice(-3);
  for (const e of events) nodes.push({ id: `event:${e.id}`, layer: 'periphery', claim: `in year ${e.year}, ${e.text.replace(/[.]+$/, '')}`, ground: { kind: 'witnessed', text: 'I was there', cite: e.citation.cite }, confidence: 0.9, dependsOn: [] });
  nodes.push(...incidentBeliefs(s, c));
  // 'playful': a real, existing mechanism (oral-mnemonics.ts), not new -- a received telling whose
  // sound shell (rhyme/alliteration/parallelism/refrain/beat) survived real drift while its
  // explanation substantially decayed. explanation only ever takes 1/0.65/0.3/0 (driftOral's fixed
  // -0.35 step, floored at 0): compendium.ts's own test uses the exact 0 limit, but that requires a
  // shell to survive three successive drifts while staying protected -- confirmed empirically
  // near-unreachable in bounded play (0 of 1727 real receipts across 1300+ ticks hit both at once;
  // the two that reached explanation=0 had already lost their shell). The real two-decay value (two
  // real drifts, still shelled) is the reachable, still-honest threshold -- 6 real receipts qualified
  // in that run, confirmed after fixing a floating-point miss below.
  for (const r of c.oralReceipts ?? []) {
    // 0.31, not 0.3: driftOral's two-decay value is 0.30000000000000004 (floating-point noise on
    // 1 - 0.35 - 0.35), confirmed to silently exclude every real qualifying receipt when compared
    // against the exact literal 0.3 -- caught by running this against real decayed receipts, not
    // by inspection.
    if (!r.accepted || !r.geometry.mnemonic || r.geometry.explanation > 0.31) continue;
    nodes.push({ id: `playful:${r.id}`, layer: 'periphery', claim: r.words.replace(/[.]+$/, ''),
      ground: { kind: 'playful', text: r.performance ? performanceProvenance(r.performance) : 'the words have always gone together this way; that is the whole of why', fromId: r.fromId },
      confidence: 0.5, dependsOn: [] });
  }
  // Socially held forms participate in the same reason web, but never become eyewitness facts.
  for (const r of adoptedReplicators(s, c)) {
    const p = c.cultural?.positions[r.id];
    nodes.push({ id: r.id, layer: r.domain === 'technique' || r.domain === 'precedent' ? 'middle' : 'periphery', claim: renderReplicator(s, r).replace(/[.]+$/, ''),
      ground: { kind: 'heritage', text: `${originDescription(s, r)}; this is the received form, not independent proof${r.domain === 'etiology' ? ' of its cause' : ''}`, fromId: p?.fromId },
      confidence: p?.adoption ?? 0, dependsOn: r.parentIds.filter(id => (c.cultural?.positions[id]?.adoption ?? 0) > 0.1) });
  }
  const community = s.world?.communities.find(g => g.id === c.communityId);
  if (community) for (const claim of communityClaimsOf(s, community)) nodes.push({ id: `community:${claim.id}`, layer: 'middle', claim: claim.claim,
    ground: { kind: 'heard', text: `people of ${community.name} interpret ${claim.originalBasis ?? 'their work'} this way; it is a belief, not a witnessed origin` }, confidence: claim.confidence, dependsOn: [] });
  nodes.push(...heardBeliefs(s, c, nodes));
  nodes.push(...borrowedAuthorityBeliefs(s, c));
  const creed = creedOfCommunity(s, c);
  if (creed) {
    const h = heritageOf(c);
    nodes.push({ id: `motivated:${creed.kind}`, layer: 'periphery', claim: creed.tenet,
      ground: { kind: 'motivated', text: `${h.label} gives the words for it, and it reads truest from a hungry table`, cite: creed.citation.cite },
      confidence: 0.6, dependsOn: [] });
  }
  const out: Web = { stance: stanceOf(c), coherence: coherenceOf(c), nodes };
  bucket.set(c.id, out); webCache.set(s, bucket);
  return out;
}

/** Diffusion: a neighbour's grounded craft or witnessed belief is adopted, with attribution, by listeners
 *  whose own coherence accepts the ground. Kin take each other's word more readily. */
function heardBeliefs(s: AmnesiacState, c: CharacterCard, own: BeliefNode[]): BeliefNode[] {
  if (!c.communityId) return [];
  const g = s.world?.communities.find(x => x.id === c.communityId);
  const out: BeliefNode[] = [];
  for (const id of g?.residents ?? []) {
    const n = s.characters.find(x => x.id === id);
    if (!n || n.id === c.id || n.diedAt !== undefined) continue;
    const roll = ((hash(`${c.id}:hears:${n.id}`) >>> 0) % 100) / 100;
    const kin = isKin(c, n);
    if (roll > (kin ? 0.55 : 0.2)) continue;
    const domain = STAKE[tradeOf(n)];
    if (!domain || own.some(x => x.id === `craft:${domain}`) || out.some(x => x.id === `heard:${domain}`)) continue;
    // A jurist adopts only what a ground supports; a strongman adopts only from kin.
    const st = stanceOf(c);
    if (st === 'strongman' && !kin) continue;
    // Real independent corroborators: every other living community member who actually practises a
    // trade in this same domain, not just the one named source -- a real count of this community's
    // composition, never an invented social-proof number.
    const corroborators = (g?.residents ?? []).filter(id => { const x = s.characters.find(p => p.id === id); return !!x && x.id !== c.id && x.id !== n.id && x.diedAt === undefined && STAKE[tradeOf(x)] === domain; }).length + 1;
    out.push({ id: `heard:${domain}`, layer: 'periphery', claim: CLAIM[domain], ground: { kind: 'heard', text: `${nameOf(n)} showed me from the ${tradeOf(n)}'s work`, fromId: n.id, corroborators }, confidence: kin ? 0.6 : 0.45, dependsOn: [] });
    if (out.length >= 2) break;
  }
  return out;
}

/** Ad verecundiam: the community's one real stand-out in wealth, believed on standing alone -- their
 *  own trade need bear no relation to the claim at all, unlike heardBeliefs' craft-adjacent pass.
 *  Not everyone defers; the roll is independent per (asker, authority) pair, same discipline as every
 *  other seeded draw here. */
function borrowedAuthorityBeliefs(s: AmnesiacState, c: CharacterCard): BeliefNode[] {
  if (!c.communityId) return [];
  const g = s.world?.communities.find(x => x.id === c.communityId);
  if (!g) return [];
  const own = wealthOf(s, c);
  const richer = g.residents.map(id => s.characters.find(x => x.id === id)).filter((n): n is CharacterCard => !!n && n.id !== c.id && n.diedAt === undefined)
    .map(n => ({ n, w: wealthOf(s, n) })).filter(x => x.w > Math.max(2, own * 1.5)).sort((a, b) => b.w - a.w)[0];
  if (!richer) return [];
  const roll = ((hash(`${c.id}:borrowed:${richer.n.id}`) >>> 0) % 100) / 100;
  if (roll > 0.3) return [];
  const h = heritageOf(richer.n), pre = precedentFor(richer.n, h.worldview);
  return [{ id: `borrowed:${richer.n.id}`, layer: 'periphery', claim: pre.maxim.replace(/[.]+$/, ''),
    ground: { kind: 'borrowed-authority', text: `${nameOf(richer.n)}'s household wants for nothing, and said so; who am I to doubt someone who has done so well`, fromId: richer.n.id, cite: pre.citation?.cite },
    confidence: 0.55, dependsOn: [] }];
}

// ---------- Propositions and contradiction ----------
export interface Proposition { subject: string; predicate: string; negated: boolean; text: string }
const NEG = /\b(not|never|no|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|haven't|hasn't|can't|cannot|won't)\b/;
const STOP = new Set(['i', 'a', 'an', 'the', 'any', 'some', 'my', 'me', 'have', 'has', 'had', 'got', 'do', 'does', 'did', 'is', 'are', 'was', 'were', 'am', 'be', 'not', 'never', 'no', 'dont', 'doesnt', 'didnt', 'isnt', 'arent', 'wasnt', 'werent', 'havent', 'hasnt', 'cant', 'cannot', 'wont', 'of', 'to', 'for', 'and', 'but', 'so', 'just', 'really', 'at', 'all', 'it']);
/** A small, honest proposition reader: subject + content words, with polarity. Questions are not claims. */
export function propositionOf(text: string): Proposition | undefined {
  const t = text.toLowerCase().replace(/[“”"]/g, '').trim();
  if (!t || /\?$/.test(t) || /^(why|what|who|how|when|where|do you|did you|are you|will you|can you)\b/.test(t)) return undefined;
  const m = t.match(/^(i|we|you|he|she|they|it|there|[a-z]+)\b/);
  if (!m) return undefined;
  const subject = m[1] === 'we' ? 'i' : m[1]!;
  const words = t.replace(/['’]/g, '').split(/[^a-z]+/).filter(w => w && !STOP.has(w) && w !== subject).map(w => w.replace(/s$/, ''));
  if (!words.length) return undefined;
  return { subject, predicate: words.slice(0, 3).join(' '), negated: NEG.test(t), text: text.trim() };
}
/** ¬(p ∧ ¬p): same subject, overlapping predicate, opposite polarity. */
export function contradicts(a: Proposition, b: Proposition): boolean {
  if (a.subject !== b.subject || a.negated === b.negated) return false;
  const wa = a.predicate.split(' '), wb = b.predicate.split(' ');
  return wa.some(w => w.length > 2 && wb.includes(w));
}
export function findContradiction(earlier: string[], said: string): { earlier: string; now: string } | undefined {
  const p = propositionOf(said); if (!p) return undefined;
  for (const e of [...earlier].reverse()) { const q = propositionOf(e); if (q && contradicts(q, p)) return { earlier: e, now: said }; }
  return undefined;
}

/** How this person meets a contradiction, depending on stance, heritage and whether the speaker is kin. */
export function answerContradiction(s: AmnesiacState, c: CharacterCard, hit: { earlier: string; now: string }, toKin: boolean): string {
  const st = stanceOf(c), h = heritageOf(c).id, seed = hash(`${c.id}:${hit.now}`) >>> 0;
  const was = hit.earlier.replace(/[.!]+$/, ''), now = hit.now.replace(/[.!]+$/, '');
  if (st === 'strongman' && !toKin) return [`You said "${was}", now "${now}". Hold both ends of the rope if you like — I hold the rope.`, `Words go one way, then the other. Mine don't need to; I have the hands to back them.`][seed % 2]!;
  if (st === 'sophist') return `"${was}", and now "${now}"? Clever, if you meant to be. If you didn't, choose one, and then we can bargain.`;
  if (h === 'contraries') return `You said "${was}" and now "${now}". If they are contraries, both may live; if they are contradictions, one of them is a lie. Which is it?`;
  if (h === 'preacher') return `First "${was}", then "${now}". A fool multiplies words. Both cannot stand.`;
  if (h === 'melancholy') return `"${was}" — then "${now}". Either you are mistaken, or you hope I am not listening.`;
  return `You said "${was}", and now "${now}". Both cannot be true in the same respect. Which do you stand by?`;
}

/** Asking "why?": walk the web backward to a ground, with a dual standard toward outsiders. */
export function reasonFor(s: AmnesiacState, c: CharacterCard, about: string | undefined, listener?: CharacterCard): string {
  const web = webOf(s, c), toKin = !!listener && isKin(c, listener);
  const words = (about ?? '').toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const domains = domainsOf(about ?? '');
  const scored = web.nodes.filter(n => n.layer !== 'core').map(n => ({ n, score: words.filter(w => n.claim.toLowerCase().includes(w)).length * 2
    + (domains.some(d => n.id.endsWith(`:${d}`)) ? 3 : 0) + n.confidence + (!words.length && (n.layer === 'middle' || n.layer === 'inner') ? 1 : 0) }));
  const node = scored.sort((a, b) => b.score - a.score || a.n.id.localeCompare(b.n.id))[0]?.n;
  if (web.stance === 'strongman' && !toKin) {
    const seed = hash(`${c.id}:power:${about ?? ''}`) >>> 0;
    return [`Why? Because I say it, and there are more of my blood on this ground than of yours.`, `You want a reason, stranger? The reason is I hold the ${tradeOf(c) || 'ground'}'s tools and you hold none.`, `Reasons are for kin. For you, it is enough that it is so.`][seed % 3]!;
  }
  // A resident whose whole childhood ran on 'how' (schoolingOf's inquiry, caused by their own
  // dexterity+brawn outweighing cunning+plasticity) was never built to answer "why" propositionally
  // in the first place -- Ryle's knowing-how, not knowing-that. This only preempts a thin, secondhand
  // ground (no match at all, a borrowed maxim, a kept-without-agreement lesson): real witnessed or
  // craft grounding is their own, and a 'how' resident states that as plainly as anyone.
  const tacit = schoolingOf(s, c).inquiry === 'how' && (!node || node.ground.kind === 'heritage' || node.ground.kind === 'teacher' || node.ground.kind === 'mimicked');
  if (tacit) return `I don't hold a reason for it. My hands know; ask them, not me.`;
  if (!node) return `I hold it because ${AXIOMS[1]!.ground.text}, and I have not seen better.`;
  const ground = groundLine(s, node);
  if (node.id.startsWith('incident:')) return `${bodilyClaim(node.claim)}, because ${ground}. That is my experience, not a rule for everyone.`;
  const dep = node.dependsOn.map(id => web.nodes.find(x => x.id === id)).find(Boolean);
  const kinNote = toKin && web.stance === 'strongman' ? `You are my own blood, ${first(listener)}, so I'll give you the true reason: ` : toKin ? `Between kin: ` : '';
  return `${kinNote}I hold that ${node.claim}, because ${ground}${dep && dep.layer !== 'core' ? `; and that rests on this — ${dep.claim}` : ''}.`.replace(/\s+/g, ' ');
}
function groundLine(s: AmnesiacState, n: BeliefNode): string {
  const from = n.ground.fromId ? s.characters.find(x => x.id === n.ground.fromId) : undefined;
  switch (n.ground.kind) {
    case 'witnessed': return n.ground.text === 'I was there' ? 'I was there and saw it' : n.ground.text.replace(/^./, x => x.toLowerCase()).replace(/[.]+$/, '');
    case 'heard': return `${from ? nameOf(from) : 'a neighbour'} showed me, and I could find no fault in it`;
    case 'mimicked': return `${n.ground.text.replace(/[.]+$/, '')}, though if you pressed me on why, I could not tell you past that`;
    case 'tacit': return n.ground.text.replace(/[.]+$/, '');
    case 'borrowed-authority': return n.ground.text.replace(/[.]+$/, '');
    case 'motivated': return n.ground.text.replace(/[.]+$/, '');
    case 'playful': return `${n.ground.text.replace(/[.]+$/, '')}; no reason has come down with it`;
    default: return n.ground.text.replace(/[.]+$/, '');
  }
}

// ---------- Arguments and reason-based arbitration ----------
export interface Argument { speakerId: string; claim: string; ground: Ground | undefined; grounded: boolean; selfContradicts: boolean; bluster: boolean; line: string }
/** What a disputant actually puts forward: their best-matching node, or bluster when they don't care to ground it. */
export function argueCase(s: AmnesiacState, c: CharacterCard, concern: string, rival?: CharacterCard): Argument {
  const web = webOf(s, c), seed = hash(`${c.id}:argue:${concern}`) >>> 0;
  const domains = domainsOf(concern);
  const words = concern.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const relevant = web.nodes.filter(n => n.layer !== 'core').map(n => ({ n, r: (domains.some(d => n.id.endsWith(`:${d}`)) ? 3 : 0) + words.filter(w => n.claim.toLowerCase().includes(w)).length }))
    .sort((a, b) => b.r - a.r || b.n.confidence - a.n.confidence)[0];
  const careless = ((seed % 100) / 100) > web.coherence;
  const bluster = (web.stance === 'strongman' && !(rival && isKin(c, rival))) || (careless && web.stance !== 'jurist');
  const node = relevant?.n;
  // Careless arguers sometimes claim the ground is shared and theirs alone in one breath.
  const selfContradicts = careless && web.stance !== 'jurist' && seed % 3 === 0;
  const claim = node?.claim ?? `my household should have its way on ${concern}`;
  const line = bluster
    ? `${selfContradicts ? `It is common ground, and it is mine to keep. ` : ''}I need give no reason beyond this: it is mine, and I will not be moved.`
    : `${selfContradicts ? `The ground is common to all — yet none but my household may take from it. ` : ''}I hold that ${claim}, because ${node ? groundLine(s, node) : 'it has always been so'}.`;
  return { speakerId: c.id, claim, ground: node?.ground, grounded: !bluster && !!node && node.ground.kind !== 'axiom', selfContradicts, bluster, line: line.replace(/\s+/g, ' ') };
}

export interface Verdict { winner: 'asker' | 'interjector' | 'common'; decree: string; scores: [number, number]; reasons: string[] }
// mimicked sits below heard: a neighbour's heard claim is at least independently vouched by someone
// else's real work, where a mimicked lesson has no independent check behind it at all, just a kept
// word. tacit sits at heard's weight: a real, competent disposition, but one that can offer no
// propositional defense if pressed, so it can't outweigh anyone who actually grounds their claim.
// borrowed-authority sits below heard: heard at least connects to a source whose own trade touches
// the claim; borrowed-authority connects to nothing but the source's unrelated wealth. motivated
// carries a real citation, same text-level grounding as heritage, but discounted below it: an arbiter
// who actually checked would notice the "reason" only ever shows up in the mouths of the people it
// benefits, which heritage's own maxims (precedentFor, reasoned from worldview, not from want) don't.
// playful sits lowest of the non-axiom kinds: unlike mimicked (a kept propositional stance, at least
// claim-shaped) it carries no explanation at all by construction (explanation === 0), just a
// retained sound.
const GROUND_WEIGHT: Record<GroundKind, number> = { witnessed: 3, craft: 2, teacher: 1.5, heritage: 1.5, heard: 1, tacit: 1, motivated: 1, mimicked: 0.5, 'borrowed-authority': 0.5, playful: 0.25, axiom: 0 };
/** Cap on the ad populum boost (judgeArguments' score()): even every real tradesperson in a
 *  community corroborating caps out at 1.5x heard's base weight (1.5), never past craft's (2) --
 *  a crowd's agreement never outweighs someone's own real, direct experience of the work. */
const CORROBORATION_CAP = 0.5;
/** The arbiter weighs reasons, but is a person: their stance tilts the scale and kin pull at them. */
export function judgeArguments(s: AmnesiacState, arbiter: CharacterCard | undefined, a: Argument, b: Argument | undefined): Verdict {
  const coherence = arbiter ? coherenceOf(arbiter) : 0.5, st = arbiter ? stanceOf(arbiter) : 'common';
  const people = s.characters;
  const score = (x: Argument) => {
    const reasons: string[] = [];
    let n = 0;
    if (x.grounded && x.ground) {
      // Ad populum: real independent corroborators add real social weight, saturating (CORROBORATION_CAP),
      // never truth -- at corroborators=1 (the floor; no other real tradesperson in this community),
      // the factor is exactly 1, so every existing seed's single-source 'heard' claims are unchanged.
      const corroboration = x.ground.corroborators ? 1 + CORROBORATION_CAP * (1 - Math.exp(-(x.ground.corroborators - 1) / 3)) : 1;
      n += GROUND_WEIGHT[x.ground.kind] * (0.5 + coherence) * corroboration;
      reasons.push(`${nameOf(people.find(p => p.id === x.speakerId))} gave a ground (${x.ground.kind}${x.ground.corroborators && x.ground.corroborators > 1 ? `, heard from ${x.ground.corroborators}` : ''})`);
    }
    if (x.selfContradicts) { n -= 3 * coherence; reasons.push(`${nameOf(people.find(p => p.id === x.speakerId))} contradicted themself`); }
    if (x.bluster) { n += st === 'strongman' ? 1.5 : -1.5 * coherence; reasons.push(`${nameOf(people.find(p => p.id === x.speakerId))} ${st === 'strongman' ? 'stood firm' : 'offered only force'}`); }
    const sp = people.find(p => p.id === x.speakerId);
    if (arbiter && sp && isKin(arbiter, sp)) { n += 2 * (1 - coherence); if (1 - coherence > 0.4) reasons.push(`blood pulled at the arbiter`); }
    return { n, reasons };
  };
  const sa = score(a), sb = b ? score(b) : { n: 0, reasons: [] };
  const winner = !b || Math.abs(sa.n - sb.n) < 0.75 ? 'common' : sa.n > sb.n ? 'asker' : 'interjector';
  const win = winner === 'asker' ? a : winner === 'interjector' ? b : undefined, lose = winner === 'asker' ? b : winner === 'interjector' ? a : undefined;
  const wn = first(people.find(p => p.id === win?.speakerId)), ln = first(people.find(p => p.id === lose?.speakerId));
  const decree = !win ? `Neither reason outweighs the other; the custom stands until better grounds are brought.`
    : st === 'strongman' && win.bluster ? `${wn} holds firm and has the strength to keep it. So it stands.`
    : `I find for ${wn}: ${win.grounded ? `they showed a ground — ${groundLine(s, { id: '', layer: 'middle', claim: win.claim, ground: win.ground!, confidence: 1, dependsOn: [] })}` : 'theirs was the steadier word'}${lose?.selfContradicts ? `, while ${ln} said a thing and its opposite at once` : lose?.bluster ? `, while ${ln} gave force where a reason was asked` : ''}.`;
  return { winner, decree, scores: [sa.n, sb.n], reasons: [...sa.reasons, ...sb.reasons] };
}

export const WHY = /^(but )?why\b|\bon what (ground|grounds)\b|\bwhat makes you (think|say|believe)\b|\bhow do you know\b|\bwhat('s| is) your reason\b/i;
