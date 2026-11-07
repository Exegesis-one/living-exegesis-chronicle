/**
 * Lineage speech: residents voice the surviving forms in their community's stratigraphy as
 * ordinary talk. Pure read-time projection; nothing is saved and no history is invented.
 * - Which forms a speaker reaches for: attention × trade relevance × familiarity × visibility.
 * - Visibility is asymmetric: offices are everyday, nicknames social, rites rare and spoken only
 *   as the practice itself (never the figure's name).
 * - What a speaker knows of the reason follows age and real witness edges: a child keeps the
 *   habit, an adult the custom, an elder the memory (and dates only when they witnessed it).
 */
import { chronicleYear, type AmnesiacState, type CharacterCard } from './amnesiac';
import { communityStratigraphy, type ArchaeologicalSample } from './cultural-archaeology';
import { ledgerOf } from './events';
import { kinAge } from './kinship';
import { hash } from './library';
import type { FailureKind } from './prediction-problem-extractor';
import { parseSpeech } from './speech';

export type LineageVoice = 'child' | 'adult' | 'elder';
export interface LineageTerm { seedId: string; label: string; role?: string | undefined; sample: ArchaeologicalSample; weight: number }

const RELEVANT: Record<FailureKind, RegExp> = {
  wreck: /fish|boat|ferr|sail|net|wright|shore|wrack|salt|pilot/i,
  flood: /mill|ferr|ditch|sluice|dyke|reeve|farm|boat|fish|river/i,
  blight: /farm|mill|bak|grain|reap|thatch|granar|brew|seed|plough/i,
  fever: /heal|midwi|wife|mother|herb|priest|nurse/i,
  dispute: /reeve|clerk|judge|weigh|merchant|trad|innkeep|scribe/i,
  illicit_trade: /innkeep|merchant|trad|clerk|watch|brew|tavern|carter/i,
  theft: /keeper|merchant|store|clerk|watch|smith|trad/i,
  elder_death: /^$/,
};
const VISIBILITY = { SpecialistWatcher: 1, VigilantHabit: 0.7, ApotropaicRite: 0.3, DissolvedNothing: 0 } as const;
const TASK: Partial<Record<FailureKind, string>> = {
  wreck: 'take a boat past the bar', flood: 'set anything down on the low ground', blight: 'stack the sheaves',
};
const KIND_WORD: Record<FailureKind, string> = {
  wreck: 'wreck', flood: 'flood', blight: 'blight', fever: 'fever', dispute: 'quarrel', illicit_trade: 'night-dealing', theft: 'thieving', elder_death: 'burial',
};

const occupation = (c: CharacterCard) => (c.entries.find(e => e.field === 'Occupation')?.value ?? '').toLowerCase();
export function lineageVoice(s: AmnesiacState, c: CharacterCard): LineageVoice {
  const age = kinAge(c, s); return age < 14 ? 'child' : age < 50 ? 'adult' : 'elder';
}
const surface = (x: ArchaeologicalSample) => x.strata.find(n => n.stage !== 'question');
const roleOf = (x: ArchaeologicalSample) => x.strata.find(n => n.stage === 'observer')?.label;

/** Every surviving form of the speaker's own community, weighted for this speaker. */
export function lineageTerms(s: AmnesiacState, c: CharacterCard): LineageTerm[] {
  const g = s.world?.communities.find(x => x.id === c.communityId);
  if (!g) return [];
  const trade = occupation(c), voice = lineageVoice(s, c);
  const familiarity = voice === 'elder' ? 1 : voice === 'adult' ? 0.8 : 0.6;
  return communityStratigraphy(s, g).samples.flatMap(x => {
    const top = surface(x); if (!top) return [];
    const relevance = voice === 'elder' ? 0.9 : RELEVANT[x.failureKind].test(trade) ? 1 : 0.35;
    const weight = x.attention * relevance * familiarity * VISIBILITY[x.archetype];
    return weight > 0 ? [{ seedId: x.seedId, label: top.label, role: roleOf(x), sample: x, weight }] : [];
  }).sort((a, b) => b.weight - a.weight);
}

/** Deterministic weighted pick: every lineage can speak, heavier ones more often. */
function pickWeighted(terms: LineageTerm[], key: string, filter?: (t: LineageTerm) => boolean): LineageTerm | undefined {
  const xs = filter ? terms.filter(filter) : terms;
  const total = xs.reduce((a, t) => a + t.weight, 0);
  if (!total) return undefined;
  let r = ((hash(key) >>> 0) % 10000) / 10000 * total;
  for (const t of xs) { r -= t.weight; if (r <= 0) return t; }
  return xs.at(-1);
}

/** "Salt-at-the-Threshold" → "Leave the salt at the threshold, mind." The figure stays unnamed. */
function ritePractice(label: string): string {
  const m = /^(.+?)-at-(.+)$/.exec(label);
  if (!m) return `We keep the ${label.toLowerCase()} here.`;
  return `Leave the ${m[1]!.toLowerCase()} at ${m[2]!.replace(/-/g, ' ').toLowerCase()}, mind.`;
}

function ambientLine(t: LineageTerm, salt: number): string {
  const x = t.sample;
  if (x.archetype === 'SpecialistWatcher') {
    const task = TASK[x.failureKind];
    if (t.role && task && salt % 2 === 0) return `Best ask a ${t.role} before you ${task}.`;
    return `The ${t.label} keeps an eye on that; always has.`;
  }
  if (x.archetype === 'VigilantHabit') return salt % 2 ? `You've got a ${t.label}'s patience.` : `That sounds like a ${t.label} question.`;
  return ritePractice(t.label);
}
function defensiveLine(t: LineageTerm): string {
  return t.sample.archetype === 'SpecialistWatcher' ? `That's for the ${t.label} to settle, not you.` : `You listen like a ${t.label}.`;
}

/** An aside woven into an ordinary reply: mostly ambient, defensive under challenge. */
export function lineageAside(s: AmnesiacState, c: CharacterCard, asked: string, turn: number): string | undefined {
  const terms = lineageTerms(s, c);
  if (!terms.length) return undefined;
  const act = parseSpeech(asked).act;
  const key = `${c.id}:${turn}:${asked.length}`;
  if (['insult', 'challenge', 'threat', 'contradict'].includes(act)) {
    if ((hash(`${key}:d`) >>> 0) % 2) return undefined;
    const t = pickWeighted(terms, key, x => x.sample.archetype !== 'ApotropaicRite');
    return t && defensiveLine(t);
  }
  if (!['greeting', 'comment', 'question', 'curiosity', 'acknowledge', 'detail'].includes(act)) return undefined;
  // Roughly one ordinary turn in three carries an inherited form; greetings more often.
  if ((hash(`${key}:a`) >>> 0) % (act === 'greeting' ? 2 : 3)) return undefined;
  const t = pickWeighted(terms, key);
  return t && ambientLine(t, hash(`${key}:s`) >>> 0);
}

/** The speaker's own account of a named form, bounded by age and real witness edges. */
export function lineageAccount(s: AmnesiacState, c: CharacterCard, t: LineageTerm): string {
  const x = t.sample, voice = lineageVoice(s, c), kind = KIND_WORD[x.failureKind];
  if (voice === 'child') return x.archetype === 'ApotropaicRite' ? `Gran says we must. I don't know why.` : `Everyone says ${t.label}. I don't know who started it.`;
  if (voice === 'adult') return x.archetype === 'ApotropaicRite' ? `It's bad luck not to. That's how it's done here.` : `It's what we call it here. Folk have said it since before my time.`;
  const byId = new Map(ledgerOf(s).map(e => [e.id, e]));
  const born = chronicleYear(s.world?.ticks ?? 0) - kinAge(c, s);
  const seen = x.anchors.map(a => byId.get(a.id)).filter(e => !!e && e.year >= born && e.witnesses?.includes(c.id));
  if (seen.length) return `That came after the ${kind} years. I was there in the year ${seen[0]!.year}. It all comes down to: ${x.question}`;
  return `The old ones said it started after the ${kind}s. I never saw them myself, but the question stayed: ${x.question}`;
}

/** A question naming one of the speaker's own forms receives their bounded account. */
export function lineageInquiry(s: AmnesiacState, c: CharacterCard, asked: string): { body: string; term: LineageTerm } | undefined {
  const q = asked.toLowerCase();
  const t = lineageTerms(s, c).filter(x => q.includes(x.label.toLowerCase()) || !!x.role && q.includes(x.role.toLowerCase())).sort((a, b) => b.label.length - a.label.length)[0];
  if (!t || !/\?|^(?:what|why|who|tell|how)\b/.test(q)) return undefined;
  return { body: lineageAccount(s, c, t), term: t };
}
