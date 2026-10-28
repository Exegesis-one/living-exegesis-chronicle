// Open-sentence reasoning: when no specific rule answers a line, decompose it (frame, verb, object,
// unknown words) and answer the *action* through the resident's own trade, season, ground, temper
// and capacities. Never parrots a previous line as a topic. Adept speakers (cunning + plasticity)
// answer more fully. Pure and deterministic; no AI.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { articleOf, familiarity, meaningOf } from './lexicon';
import { presenceReply, situatedFallback } from './situated-conversation';
import { educatedReply } from './education';
import { lifeOf } from './livelihood';
import { capacitiesOf } from './niche';
import type { Mind } from './mind';
import { sceneOf, satisfy, verdict } from './scene-model';
import { framed } from './sentence-frames';

// Contractions keep their apostrophe through the word regex, so they need their own entries or a
// stray "What's?" or "Anything?" is echoed back as the supposed topic.
const STOP = new Set('i me my you your we us our a an the to of and or but is are was were be been am do does did have has had any some it this that there here with for on in at by from go going come want wanna would will can could shall should let lets let\'s just really very so not no yes what who where when why how about like get got make what\'s that\'s it\'s there\'s here\'s who\'s how\'s anything something nothing everything around think thinks thought know knows mind way never'.split(' '));
// The player's word for a role this world names differently — a translation to roles that exist
// (arbiters/reeves in dispute.ts, constables in evolution.ts, healers in trade lore), not new lore.
// Words with no analog (car, phone, gun) still fall to the honest unknown path.
export const ANALOG: Record<string, string> = {
  mayor: `We have no mayors here. We have arbiters, who settle disputes by right and reason, and reeves, who keep the boundaries and hear both sides.`,
  president: `We keep no president. The reeve and the arbiters do that work between them, each in their own domain.`,
  governor: `No governor rules here. Each household answers to the reeve, and to whatever arbiter the custom has named.`,
  police: `We have no police. A constable catches what the neighbours cannot settle themselves.`,
  officer: `We have no officers as you mean it. A constable keeps what order there is.`,
  doctor: `We have no doctors as you'd call them. A healer tends the sick here.`,
  hospital: `We have no hospital. The healer tends people in their own homes.`,
  government: `We have no government as you'd name it — the reeve, the arbiters, and the custom of the place do that work between them.`,
};
const at = <T,>(xs: T[], seed: string) => xs[(hash(seed) >>> 0) % xs.length]!;
const cap1 = (t: string) => t.replace(/^./, x => x.toUpperCase());

/** Verb stems a trade can hear as a command about its own work. */
export const TRADE_VERBS: [RegExp, RegExp, string][] = [
  [/herd|shep|graz|drover/, /^(herd|graze|shepherd|drove|pen)$/, 'beasts with four legs'],
  [/fish|net|boat/, /^(fish|net|catch|gut)$/, 'fish, and they at least hold still once caught'],
  [/smith|forge|iron/, /^(forge|hammer|shoe|temper|smith)$/, 'iron'],
  [/hunt|trap|fowl/, /^(hunt|trap|snare|track|stalk)$/, 'game'],
  [/farm|plough|till|reap/, /^(plough|plow|reap|sow|till|harvest)$/, 'ground'],
  [/mason|stone|quarr/, /^(cut|dress|quarry|build|lay)$/, 'stone'],
  [/wood|carp|join|cooper/, /^(build|plane|carve|saw|join)$/, 'timber'],
  [/bak|mill/, /^(bake|knead|grind|mill)$/, 'dough'],
  [/brew/, /^(brew|ferment)$/, 'barley'],
  [/lime|kiln|burn/, /^(burn|fire|slake)$/, 'stone in a kiln'],
  [/weav|spin|loom/, /^(weave|spin|card)$/, 'wool'],
  [/scrib|copy|clerk/, /^(write|copy|record|read)$/, 'words on a leaf'],
];
const LEISURE = /\b(swim|swimming|dance|dancing|drink|drinking|walk|walking|fish|fishing|play|playing|sing|singing|hunt|hunting|ride|riding|run|running|sail|sailing|race|wander|eat|feast|bathe|climb|explore|travel|sleep|rest|kiss|marry|fly)\b/;
const INVITE = /^(do you |would you |d'?you |you )?(want|wanna|care|fancy|like)( to)?\b|^(shall we|let'?s|lets|come|how about|why don'?t we|we should)\b/;

function contentWords(text: string) {
  return (text.toLowerCase().match(/[a-z']+/g) ?? []).filter(w => w.length > 2 && !STOP.has(w));
}

export interface OpenReading { frame: 'invitation' | 'trade-command' | 'command' | 'question' | 'statement'; verb?: string | undefined; object?: string | undefined; unknown?: string | undefined; foreign?: boolean }

export function readSentence(text: string, trade: string): OpenReading {
  const t = text.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z'\s?]/g, ' ').trim();
  const words = t.replace(/\?/g, '').split(/\s+/).filter(Boolean);
  const leisure = t.match(LEISURE)?.[1];
  if (INVITE.test(t) && leisure) return { frame: 'invitation', verb: leisure };
  const first = words[0] ?? '';
  const tv = TRADE_VERBS.find(([re, verbs]) => re.test(trade) && verbs.test(first));
  if (tv) return { frame: 'trade-command', verb: first, object: words.slice(1).join(' ') || undefined };
  if (TRADE_VERBS.some(([, verbs]) => verbs.test(first)) && words.length <= 4) return { frame: 'command', verb: first, object: words.slice(1).join(' ') || undefined, foreign: true };
  const content = contentWords(t);
  // Only a sentence with no recognisable word at all is treated as foreign speech; the excerpted
  // dictionary lacks many inflections, so one missing word is not proof of nonsense.
  const known = (w: string) => [w, w.replace(/(ed|ing|es|s)$/, ''), w.replace(/(ied|ies)$/, 'y'), w.replace(/(.)\1(ed|ing)$/, '$1')].some(x => x.length > 2 && meaningOf(x));
  const unknown = content.length > 0 && !content.some(known) ? content[0] : undefined;
  const object = content.find(known);
  if (/\?$/.test(t) || /^(who|what|where|when|why|how|is|are|do|does|did|can|could|will|would)\b/.test(t)) return { frame: 'question', object, unknown };
  if (/^(give|tell|show|bring|take|go|get|fetch|make|stop|teach|help|come)\b/.test(first)) return { frame: 'command', verb: first, object: words.slice(1).join(' ') || undefined };
  return { frame: 'statement', object, unknown };
}

/** A grounded answer for any line no other rule claimed. Returns lines, most specific first. */
export function openReply(s: AmnesiacState, c: CharacterCard, m: Mind, asked: string): string[] {
  const presence = presenceReply(s, c, m, asked);
  if (presence) return [presence.body];
  // Questions about the present scene are settled by the world model, then voiced in a learned frame.
  const sat = satisfy(sceneOf(s, c), asked);
  if (sat && sat.polar && !(sat.predicate === 'has' && !sat.holds)) return [`${verdict(sat)}${framed(s, c, sat.claim, sat.ground, `${c.id}:${asked}:frame`).text}`];
  const trade = m.trade.toLowerCase();
  const r = readSentence(asked, trade), cap = capacitiesOf(c), life = lifeOf(c);
  const adept = cap.cunning + cap.plasticity >= 2;
  const season = ['spring', 'summer', 'autumn', 'winter'][Math.floor((s.world?.ticks ?? 0) / 60) % 4]!;
  const g = s.world?.communities.find(x => x.id === c.communityId);
  const terrain = (s.world?.infill.find(p => p.id === g?.siteId)?.terrain as string | undefined) ?? 'land';
  const seed = `${c.id}:${asked}`;
  const work = `the ${trade}'s work`;
  if (r.frame === 'invitation') {
    const gerund = /ing$/.test(r.verb!) ? r.verb! : `${r.verb!.replace(/e$/, '')}ing`;
    const v = gerund.replace(/ing$/, '').replace(/(m|n|p|g|t)\1$/, '$1');
    const cold = season === 'winter' || (season === 'autumn' && /water|swim|bathe|sail/.test(v));
    const reason = cold && /swim|bathe|sail/.test(v) ? `In ${season}? The water would stop your heart.`
      : life.food <= 1 ? `I can't spare the hours; my store is near empty.`
      : `Not while ${work} waits — it won't do itself.`;
    const warm = m.temperament === 'warm' || m.temperament === 'curious';
    const lines = m.temperament === 'wary' ? [`${cap1(v)}? With a stranger I met this morning? No. ${reason}`]
      : warm ? [`${cap1(gerund)} — now there's a thought. ${reason} Ask me again when the day's done.`]
      : [`${cap1(gerund)}? ${reason}`];
    if (adept) lines[0] += ` ${terrain === 'coast' ? 'The cove by the rocks is the place for it, if you go.' : terrain === 'marsh' ? 'Mind the soft ground if you go.' : 'Ask the young ones; they know the good spots.'}`;
    return lines;
  }
  if (r.frame === 'trade-command') {
    const what = TRADE_VERBS.find(([re]) => re.test(trade))![2];
    const v = r.verb!;
    const target = (r.object ?? '').trim();
    if (target === 'me' || target === 'you') return [m.temperament === 'warm' || m.temperament === 'curious'
      ? `${cap1(v)} you? You're no stray, though you wander like one. I ${v} ${what}, not people.`
      : `I ${v} ${what}, stranger, not wanderers. Find someone else to drive about.`];
    return [`${cap1(v)} ${target || 'it'}? That's my work, and I know it. ${adept ? `Tell me what you want done and what it's worth to you.` : `What do you want of it?`}`];
  }
  if (r.frame === 'command' && r.foreign) {
    const v = r.verb!, o = (r.object ?? '').trim();
    return [`${cap1(v)}${o ? ` ${o === 'me' ? 'you' : o}` : ''}? I'm a ${trade}, not one who would ${v}. ${adept ? `Find whoever does that work here — or tell me why you'd ask a ${trade}.` : `Ask elsewhere.`}`];
  }
  // The player's vocabulary for a role this world names differently: translate, don't invent.
  const analog = (asked.toLowerCase().match(/[a-z]+/g) ?? []).map(w => w.replace(/s$/, '')).find(w => Object.hasOwn(ANALOG, w));
  if (analog) return [ANALOG[analog]!];
  // Asked what they know of a subject: the encyclopedia, as far as this person could know it.
  const about = asked.toLowerCase().match(/\b(?:tell me (?:about|of)|what do you know (?:about|of)|do you know (?:anything )?(?:about|of)|know anything (?:about|of)|heard (?:of|about)|what can you tell me about)\s+(?:the |a |an |your )?([a-z]+)/)?.[1];
  if (about) { const k = knowledgeReply(s, c, about, work, seed); if (k) return [k]; }
  // Everyone was schooled as a child: answer any common subject from their own taught opinion.
  const taught = educatedReply(s, c, asked);
  if (taught) return [taught];
  return situatedFallback(s, c, m, asked);
}

const first = (t: string) => t.replace(/^[A-Z][a-z]+, /, '').replace(/^(?:a |the )?(?:name|term) (?:properly |popularly |commonly |generally )?(?:given|applied|used|restricted)(?: to| for)?(?: the)? /, 'the ').split(/(?<=[a-z]{2})\. /)[0]!.replace(/[.…]+$/, '');
/** What a resident can say of a subject: an expert speaks fully, the schooled from a lesson, others by hearsay or by walking the word web. */
export function knowledgeReply(s: AmnesiacState, c: CharacterCard, topic: string, work: string, seed: string): string | undefined {
  const a = articleOf(topic), f = familiarity(s, c, topic);
  if (a && f === 'expert') return `${cap1(a.topic)}? That I know. ${cap1(first(a.text))}. It's bread and salt to ${work}.`;
  if (a && f === 'common') return `${cap1(a.topic)}? Everyone knows ${a.topic}. ${cap1(first(a.text).split(/;/)[0]!)}. ${at(['Why, have you none?', 'What of it?', 'Do they not have it where you come from?'], seed)}`;
  if (a && f === 'schooled') return `${at(['My teacher made us learn it', 'We had it at lessons as children', 'I took an interest, once'], seed)}: ${first(a.text).split(/;/)[0]!.replace(/^./, x => x.toLowerCase())}. More than that I couldn't swear to.`;
  if (a && f === 'hearsay') return `Only hearsay. They say ${first(a.text).split(/[,;]/)[0]!.replace(/^a /, 'it is a ').replace(/^the /, 'it is the ')} — but I've never had to know it.`;
  return a ? `${cap1(a.topic)}? I haven't learned enough about that to answer you reliably.` : undefined;
}

/** Compatibility for callers: lexical reachability is not a conversational answer. */
export function associateLine(_s: AmnesiacState, _c: CharacterCard, _word: string, _work: string, _seed: string): undefined { return undefined; }
