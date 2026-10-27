// Open-sentence reasoning: when no specific rule answers a line, decompose it (frame, verb, object,
// unknown words) and answer the *action* through the resident's own trade, season, ground, temper
// and capacities. Never parrots a previous line as a topic. Adept speakers (cunning + plasticity)
// answer more fully. Pure and deterministic; no AI.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { articleOf, bridge, familiarity, knownWorld, lensOf, meaningOf } from './lexicon';
import { educatedReply } from './education';
import { lifeOf } from './livelihood';
import { capacitiesOf } from './niche';
import type { Mind } from './mind';

const STOP = new Set('i me my you your we us our a an the to of and or but is are was were be been am do does did have has had any some it this that there here with for on in at by from go going come want wanna would will can could shall should let lets let\'s just really very so not no yes what who where when why how about like get got make'.split(' '));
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
  // Asked what they know of a subject: the encyclopedia, as far as this person could know it.
  const about = asked.toLowerCase().match(/\b(?:tell me (?:about|of)|what do you know (?:about|of)|do you know (?:anything )?(?:about|of)|know anything (?:about|of)|heard (?:of|about)|what can you tell me about)\s+(?:the |a |an |your )?([a-z]+)/)?.[1];
  if (about) { const k = knowledgeReply(s, c, about, work, seed); if (k) return [k]; }
  // Everyone was schooled as a child: answer any common subject from their own taught opinion.
  const taught = educatedReply(s, c, asked);
  if (taught) return [taught];
  if (r.unknown) {
    return [adept ? `"${r.unknown}" — that's no word we use here. Say what it does, and I'll tell you what a ${trade} would make of it.`
      : `I don't know the word "${r.unknown}". Say it plainer.`];
  }
  if (r.object) {
    const gloss = meaningOf(r.object)?.gloss;
    if (r.frame === 'command') return [`${cap1(r.verb!)} ${r.object}? ${m.temperament === 'irritable' ? `Do it yourself.` : `Why should I, and what's it to you?`}`];
    // Definitions answer only explicit definition requests; here the word web carries the meaning
    // across to something this person knows, through their own books and myth.
    void gloss;
    const walk = associateLine(s, c, r.object, work, seed);
    if (walk) return [walk];
    return [adept ? `${cap1(r.object)}? ${at([`I know a little of it, though it's far from ${work}. What about it?`, `Now that's a turn from ${work}. Go on.`, `I'd have to think on that. What's your interest?`], seed)}`
      : `${cap1(r.object)}? ${at([`I've little to say about that.`, `That's not something a ${trade} thinks on.`, `Ask someone who knows more of it than me.`], seed)}`];
  }
  if (r.frame === 'command') return [m.temperament === 'irritable' ? `Don't order me about.` : `What do you want me to ${r.verb}, exactly?`];
  return [at([`I've no answer to that. But tell me — what brings you this way?`, `Hm. Go on — what are you after?`, `Say what you want plainly.`], seed)];
}

const first = (t: string) => t.replace(/^[A-Z][a-z]+, /, '').replace(/^(?:a |the )?(?:name|term) (?:properly |popularly |commonly |generally )?(?:given|applied|used|restricted)(?: to| for)?(?: the)? /, 'the ').split(/(?<=[a-z]{2})\. /)[0]!.replace(/[.…]+$/, '');
/** What a resident can say of a subject: an expert speaks fully, the schooled from a lesson, others by hearsay or by walking the word web. */
export function knowledgeReply(s: AmnesiacState, c: CharacterCard, topic: string, work: string, seed: string): string | undefined {
  const a = articleOf(topic), f = familiarity(s, c, topic);
  if (a && f === 'expert') return `${cap1(a.topic)}? That I know. ${cap1(first(a.text))}. It's bread and salt to ${work}.`;
  if (a && f === 'common') return `${cap1(a.topic)}? Everyone knows ${a.topic}. ${cap1(first(a.text).split(/;/)[0]!)}. ${at(['Why, have you none?', 'What of it?', 'Do they not have it where you come from?'], seed)}`;
  if (a && f === 'schooled') return `${at(['My teacher made us learn it', 'We had it at lessons as children', 'I took an interest, once'], seed)}: ${first(a.text).split(/;/)[0]!.replace(/^./, x => x.toLowerCase())}. More than that I couldn't swear to.`;
  if (a && f === 'hearsay') return `Only hearsay. They say ${first(a.text).split(/[,;]/)[0]!.replace(/^a /, 'it is a ').replace(/^the /, 'it is the ')} — but I've never had to know it.`;
  return associateLine(s, c, topic, work, seed) ?? (a ? `${cap1(a.topic)}? Not a thing I know. Ask a learned person.` : undefined);
}

const HEDGE = /^(think|guess|suppose|reckon|maybe|perhaps|probably|sure|could|would|should|might|must|shall|will|want|know|mean|feel|like|just|really|well|okay|yeah|makes?|made|making|gets?|does|done|goes|takes?|gives?|keeps?|seems?|important|matters?|things?|stuff|help|able)$/;
/** Walk the word web from an unfamiliar word to the listener's own world, and speak from where it lands. */
export function associateLine(s: AmnesiacState, c: CharacterCard, word: string, work: string, seed: string): string | undefined {
  const w = word.toLowerCase().trim().split(/\s+/).pop() ?? '';
  if (w.length < 4 || HEDGE.test(w) || !meaningOf(w)) return undefined;
  const path = bridge(w, knownWorld(s, c), lensOf(s, c));
  if (!path || path.length < 2) return undefined;
  const end = path[path.length - 1]!, mid = path.slice(1, -1);
  void mid;
  // Speak from where the walk lands; the path itself is private reasoning, never recited.
  return `${cap1(w)}? ${at([`Nearest I come to that is ${end}, in ${work}.`, `That puts me in mind of ${end}, as I know it from ${work}.`, `I'd only know it by way of ${end}. What about it?`], seed)}`;
}
