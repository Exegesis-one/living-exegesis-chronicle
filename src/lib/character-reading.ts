// Temperament-driven philosophical development. A resident is a reader: their capacities and drive
// choose a lens, their trade and wounds choose the texts, and they read — through the living tales of
// their ground, their own cited passage, their community's drifting manuscript and remembered rulings —
// until a claim resonates with the life they actually lived. Sessions are triggered by real life events.
// Pure and derived on demand; nothing is saved.
import { hash } from './library';
import type { AmnesiacState, CharacterCard, Community } from './amnesiac';
import { capacitiesOf } from './niche';
import { lifeOf, type Drive } from './livelihood';
import { kinAge } from './kinship';
import { incidentsOf } from './upbringing';
import { livingTales } from './etiology';
import { textOf } from './community-text';
import { characterReading } from './recursive-reading';
import { iterateReading, METHODS, type HermeneuticalMethod, type LensText, type SyntheticClaim } from './hermeneutics';

export interface CandidateClaim { claim: SyntheticClaim; text: string; lens: HermeneuticalMethod; resonance: number }
export interface ReadingSession { age: number; year: number; trigger: string; textRead: string; lensApplied: HermeneuticalMethod; candidates: CandidateClaim[]; adopted: SyntheticClaim | null }
export interface ReadingProfile {
  characterId: string; lensAffinity: { method: HermeneuticalMethod; weight: number }[]; textAffinity: { label: string; weight: number }[];
  resonanceThreshold: number; sessions: ReadingSession[]; adoptedClaims: SyntheticClaim[]; currentClaim: SyntheticClaim | null;
}

const n = (v: number) => (v + 2) / 4; // capacity −2..2 → 0..1
const tradeOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? '';
const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []));
const DRIVE_WORDS: Record<Drive, RegExp> = {
  provision: /\b(share|feed|fed|store|grain|harvest|held by all|starves)\b/, mastery: /\b(cannot be otherwise|measure|strength|must|frame)\b/,
  kinship: /\b(households?|kin|children|share|first)\b/, autonomy: /\b(no one has seen|witnessed|never asked|own)\b/,
  reverence: /\b(beneath|meant|lies|sleeps|breathes|spirit)\b/, restitution: /\b(against|opposes|debt|owes|count|settle)\b/,
};
const DRIVE_LENS: Partial<Record<Drive, HermeneuticalMethod>> = { provision: 'harmonizing', mastery: 'necessitarian', reverence: 'hermeneutical', restitution: 'dialectical', autonomy: 'skeptical', kinship: 'harmonizing' };

export function lensAffinity(s: AmnesiacState, c: CharacterCard): { method: HermeneuticalMethod; weight: number }[] {
  const k = capacitiesOf(c), life = lifeOf(c);
  const g = s.world?.communities.find(x => x.id === c.communityId);
  const resent = Math.min(1, (g?.resentment ?? 0) / 12), memory = c.memory ? 0.5 : 0.2;
  const w: Record<HermeneuticalMethod, number> = {
    skeptical: n(k.cunning) * 0.6 + (1 - n(k.scruple)) * 0.4,
    synthetic: n(k.dexterity) * 0.5 + n(k.plasticity) * 0.5,
    dialectical: (1 - n(k.scruple)) * 0.4 + n(k.brawn) * 0.3 + resent * 0.3,
    necessitarian: n(k.brawn) * 0.5 + (1 - n(k.plasticity)) * 0.5,
    questioning: n(k.cunning) * 0.4 + (1 - n(k.plasticity)) * 0.4 + n(k.scruple) * 0.2,
    harmonizing: n(k.scruple) * 0.6 + (life.drive === 'provision' ? 0.4 : 0),
    hermeneutical: n(k.plasticity) * 0.7 + memory * 0.3,
  };
  const d = DRIVE_LENS[life.drive]; if (d) w[d] += 0.3;
  if (life.morale < 2) { w.dialectical += 0.15; w.questioning += 0.15; }
  METHODS.forEach(m => { w[m] += ((hash(`${c.id}:lens:${m}`) >>> 0) % 100) / 1000; }); // seeded tie-break
  const total = METHODS.reduce((t, m) => t + w[m], 0);
  return METHODS.map(m => ({ method: m, weight: Math.round((w[m] / total) * 1000) / 1000 })).sort((a, b) => b.weight - a.weight);
}

/** The texts a resident can reach: tales of their ground, their own passage, the manuscript, rulings. */
export function readableTexts(s: AmnesiacState, c: CharacterCard, g?: Community): (LensText & { weight: number })[] {
  const trade = tradeOf(c), out: (LensText & { weight: number })[] = [];
  if (g) {
    livingTales(s, g).forEach(t => {
      const fit = (t.phenomenon.domain === 'water' && /fish|net|eel|reed|boat|salt|ferry/.test(trade)) || (t.phenomenon.domain === 'food' && /herd|farm|lime|grain|bak|forag|hunt/.test(trade)) || (t.phenomenon.domain === 'land' && /mason|wood|clay|dig|road|build|charcoal/.test(trade));
      out.push({ text: t.current, label: `the tale of ${t.phenomenon.what}`, address: null, mutated: t.versions.length > 1, weight: fit ? 1 : 0.6 });
      t.rivals.forEach(r => out.push({ text: r.text, label: `the doubters' telling of ${t.phenomenon.what}`, address: null, weight: capacitiesOf(c).cunning > 0 ? 0.8 : 0.3 }));
    });
    const passages = textOf(g).passages.filter(p => p.sourceAddress && p.currentForm !== '[lost]');
    const h = hash(`${c.id}:manuscript`) >>> 0;
    for (let i = 0; i < Math.min(2, passages.length); i++) {
      const p = passages[(h + i * 13) % passages.length]!;
      out.push({ text: p.currentForm, label: `the community manuscript (${p.sourceAddress!.bookId}:${p.sourceAddress!.page}:${p.sourceAddress!.paragraph})`, address: p.sourceAddress, mutated: p.transmissionLog.length > 0, weight: c.memory ? 0.5 : 0.7 });
    }
    (s.world?.events ?? []).filter(e => e.kind === 'ruling' && e.settlementId === g.id).slice(-2).forEach(e => out.push({ text: e.text, label: `the ruling of year ${e.year}`, address: null, weight: 0.5 }));
  }
  const own = c.memory?.citation ?? c.entries[0]?.citation;
  const r = characterReading(s, c);
  if (own) out.push({ text: own.text, label: own.cite, address: r?.sourceAddress ?? null, weight: 0.9 });
  return out.sort((a, b) => b.weight - a.weight || a.label.localeCompare(b.label));
}

/** Resonance: does this claim touch the life this person actually lived? */
export function computeResonance(c: CharacterCard, claim: SyntheticClaim, life: Set<string>, trigger: string, current: SyntheticClaim | null): number {
  const k = capacitiesOf(c), drive = lifeOf(c).drive, cw = words(claim.proposition);
  let score = 0;
  const shared = [...cw].filter(w => life.has(w)).length;
  score += Math.min(0.35, shared * 0.09);
  if (DRIVE_WORDS[drive].test(claim.proposition.toLowerCase())) score += 0.25;
  if ([...words(tradeOf(c))].some(w => cw.has(w))) score += 0.15;
  if ([...words(trigger)].some(w => cw.has(w))) score += 0.15;
  if (current && current.proposition !== claim.proposition && /\b(yet|against|not|never|no one)\b/.test(claim.proposition)) score += n(k.plasticity) * 0.1;
  score *= 0.5 + claim.coherenceScore * 0.5;
  if (claim.ancestry.some(a => a.mutated)) score *= 0.95;
  return Math.min(1, Math.round(score * 100) / 100);
}

const cache = new WeakMap<AmnesiacState, Map<string, ReadingProfile>>();

export function readingProfile(s: AmnesiacState, c: CharacterCard): ReadingProfile {
  const age = kinAge(c, s), now = (s.world?.events ?? []).reduce((m, e) => Math.max(m, e.year), 0);
  const key = `${c.id}:${age}:${(s.world?.events ?? []).length}:${s.world?.communities.find(x => x.id === c.communityId)?.text?.lastMutatedTick ?? 0}`;
  const bucket = cache.get(s) ?? new Map<string, ReadingProfile>();
  const hit = bucket.get(key); if (hit) return hit;
  const g = s.world?.communities.find(x => x.id === c.communityId);
  const lenses = lensAffinity(s, c), texts = readableTexts(s, c, g), k = capacitiesOf(c);
  const threshold = Math.round((0.3 + (1 - n(k.plasticity)) * 0.2) * 100) / 100;
  const born = now - age;
  // Triggers: coming of age, events the person lived through, middle age, old age.
  const triggers: { age: number; year: number; text: string }[] = [];
  triggers.push(age >= 15 ? { age: 15, year: born + 15, text: 'coming of age, the first reading' } : { age, year: now, text: 'the first tales heard as a child' });
  (s.world?.events ?? []).filter(e => e.year > born + 15 && (e.witnesses?.includes(c.id) || (e.settlementId === c.communityId && /death|raid|ruling|flood|blight|crime/.test(e.kind)))).slice(0, 3)
    .forEach(e => triggers.push({ age: e.year - born, year: e.year, text: `${e.kind}: ${e.text}` }));
  if (age >= 35) triggers.push({ age: 35, year: born + 35, text: 'the middle years, testing what was held' });
  if (age >= 55) triggers.push({ age: 55, year: born + 55, text: 'old age, a review of everything believed' });
  triggers.sort((a, b) => a.year - b.year);
  const lifeWords = words([...incidentsOf(s, c).map(i => `${i.text} ${i.quirk}`), c.memory?.text ?? '', tradeOf(c), ...lifeOf(c).log.slice(-12).map(l => l.text)].join(' '));
  const sessions: ReadingSession[] = [], adopted: SyntheticClaim[] = [];
  let current: SyntheticClaim | null = null;
  triggers.slice(0, 5).forEach((t, si) => {
    if (!texts.length) return;
    // Older readers vary less: they reach for their own lens first, the young range more widely.
    const range = t.age >= 55 ? 1 : t.age >= 35 ? 2 : 3;
    const tries: CandidateClaim[] = [];
    let chosen: CandidateClaim | null = null, read = texts[0]!, lens = lenses[0]!.method;
    outer: for (let ti = 0; ti < Math.min(3, texts.length); ti++) {
      const text = texts[(ti + si) % texts.length]!;
      for (let li = 0; li < Math.min(range + ti, lenses.length); li++) {
        const method = lenses[li]!.method;
        const second = lenses[(li + 1 + si) % lenses.length]!.method;
        const lensA = texts[(ti + si + 1) % texts.length]!, lensB = texts[(ti + si + 2) % texts.length]!;
        const former = current;
        const base: LensText = former && si > 0 ? { text: former.proposition, label: 'my former position', address: former.ancestry[0]?.sourceAddress ?? null } : text;
        const claim = iterateReading(base, [{ method, lens: lensA }, ...(t.age >= 25 ? [{ method: second, lens: lensB }] : [])], c.communityId ?? '', c.id, t.year);
        if (former && si > 0) claim.ancestry = [...former.ancestry, ...claim.ancestry.map(a => ({ ...a, iteration: a.iteration + former.depth }))];
        claim.depth = claim.ancestry.length;
        const cand = { claim, text: text.label, lens: method, resonance: computeResonance(c, claim, lifeWords, t.text, current) };
        tries.push(cand); read = text; lens = method;
        if (cand.resonance >= threshold) { chosen = cand; break outer; }
      }
    }
    // A first reading always leaves something, even if it sits uneasily.
    if (!chosen && !current) chosen = [...tries].sort((a, b) => b.resonance - a.resonance)[0] ?? null;
    if (chosen) { current = chosen.claim; adopted.push(chosen.claim); read = texts.find(x => x.label === chosen!.text) ?? read; lens = chosen.lens; }
    sessions.push({ age: t.age, year: t.year, trigger: t.text, textRead: read.label, lensApplied: lens, candidates: tries, adopted: chosen?.claim ?? null });
  });
  const profile: ReadingProfile = { characterId: c.id, lensAffinity: lenses, textAffinity: texts.map(t => ({ label: t.label, weight: t.weight })), resonanceThreshold: threshold, sessions, adoptedClaims: adopted, currentClaim: current };
  if (bucket.size > 500) bucket.clear();
  bucket.set(key, profile); cache.set(s, bucket);
  return profile;
}

/** Council rulings become synthetic claims held by the arbiter, citable and traceable by later people. */
export function rulingClaims(s: AmnesiacState, communityId: string): SyntheticClaim[] {
  return (s.world?.events ?? []).filter(e => e.kind === 'ruling' && e.settlementId === communityId).map(e => ({
    id: `ruling:${e.id}`, proposition: e.text, depth: 1, coherenceScore: 0.7, communityId, holderId: e.arbitration?.arbiterId ?? e.witnesses?.[0] ?? 'neighbours',
    createdTick: e.tick ?? e.year, lastTestedTick: e.tick ?? e.year, ...(e.textInteraction?.unstable ? { unstable: true } : {}),
    ancestry: [{ sourceAddress: null, sourceText: e.citation.text, lensMethod: 'harmonizing' as const, lensSource: `the council of year ${e.year}${e.witnesses?.length ? `, witnessed by ${e.witnesses.length}` : ''}`, outputProposition: e.text, iteration: 1, tick: e.tick ?? e.year, communityId }],
  }));
}
