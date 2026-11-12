// World facts (after Tarski) and event explanations (after Sellars). The world model M holds
// entities and relations — Location(person, place), Owns(person, item), Stands(building, town),
// Kin(a, b) — and a factual question is answered by checking a relation in M, never by phrasing.
// A "why" about a ledger event keeps the space of causes (what the ledger says happened) apart
// from the space of reasons (what this resident, by stance and distance, thinks it meant).
// Pure and derived on demand; nothing is saved.
import { characterName, chronicleYear, type AmnesiacState, type CharacterCard } from './amnesiac';
import { activityOf } from './pastime';
import { ownedItems } from './inventory';
import { kinAge } from './kinship';
import { ledgerOf, distanceTo, type WorldEvent, type EventKind } from './events';
import { webOf } from './belief-web';
import { adoptedReplicators, renderReplicator, originDescription } from './replicators';
import { capacitiesOf } from './niche';
import { heritageOf } from './corpus-reasoning';
import { hash } from './library';
import { deathDetermination } from './mortality';

export interface Fact { relation: string; holds: boolean; claim: string; ground: string }

const norm = (t: string) => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z'\s]/g, ' ').replace(/\s+/g, ' ').trim();
const nm = (c: CharacterCard) => characterName(c, 0);
const living = (s: AmnesiacState) => s.characters.filter(c => c.diedAt === undefined && c.communityId);
const townOf = (s: AmnesiacState, id?: string) => s.world?.communities.find(g => g.id === id);
const siteOf = (s: AmnesiacState, id?: string) => { const g = townOf(s, id); return s.world?.infill.find(i => i.id === g?.siteId); };
const DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
function bearing(s: AmnesiacState, fromId?: string, toId?: string): string {
  const a = siteOf(s, fromId), b = siteOf(s, toId);
  if (!a || !b) return 'beyond what I have walked';
  const ang = Math.atan2(b.y - a.y, b.x - a.x), d = Math.hypot(b.x - a.x, b.y - a.y);
  const dir = DIRS[((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8]!;
  return `${d > 25 ? 'a long walk' : d > 10 ? 'a fair walk' : 'not far'} to the ${dir}`;
}
/** Find a named entity mentioned in the text: a person (by any part of their name) or a town. */
function mentioned(s: AmnesiacState, t: string): { person?: CharacterCard; town?: { id: string; name: string } } {
  const words = new Set(t.split(' ').filter(w => w.length > 2));
  const town = s.world?.communities.find(g => t.includes(g.name.toLowerCase()) || g.name.toLowerCase().split(/\s+/).some(w => w.length > 3 && words.has(w)));
  const person = living(s).find(c => nm(c).toLowerCase().split(/\s+/).some(w => w.length > 2 && words.has(w)));
  return { ...(person ? { person } : {}), ...(town ? { town } : {}) };
}
const KIN_Q: [RegExp, 'parents' | 'mother' | 'father' | 'spouse' | 'children'][] = [
  [/\b(your )?(wife|husband|spouse|married)\b/, 'spouse'], [/\b(your )?(children|kids|sons?|daughters?|child)\b/, 'children'],
  [/\b(your )?(mother|mum|mam|ma)\b/, 'mother'], [/\b(your )?(father|da|dad|pa)\b/, 'father'], [/\b(your )?parents\b/, 'parents'],
];

/** Check one factual relation in M. Undefined when the sentence names no relation the model holds. */
export function factQuery(s: AmnesiacState, c: CharacterCard, text: string): Fact | undefined {
  const t = norm(text), home = c.communityId, here = townOf(s, home);
  const by = (id?: string) => s.characters.find(x => x.id === id);
  // Kin(c, x): asked about their own family.
  if (/\b(who is|who are|who's|do you have|have you (a|any)|are you)\b/.test(t) && /\byour?\b/.test(t)) {
    const hit = KIN_Q.find(([re]) => re.test(t))?.[1];
    if (hit) {
      const parents = (c.kin?.parents ?? []).map(by).filter((x): x is CharacterCard => !!x);
      const pick = hit === 'mother' ? parents.filter(p => p.kin?.sex === 'f') : hit === 'father' ? parents.filter(p => p.kin?.sex === 'm') : hit === 'parents' ? parents
        : hit === 'spouse' ? [by(c.kin?.spouseId)].filter((x): x is CharacterCard => !!x) : (c.kin?.children ?? []).map(by).filter((x): x is CharacterCard => !!x);
      const word = hit === 'children' ? 'children' : hit;
      if (!pick.length) return { relation: `Kin(${word})`, holds: false, claim: hit === 'spouse' ? 'I am not married' : hit === 'children' ? 'I have no children' : `I never knew my ${word}`, ground: c.kin?.lineage ? `I am of the ${c.kin.lineage} line all the same` : 'I came up on my own' };
      const names = pick.map(p => `${nm(p)}${p.diedAt !== undefined ? ', now dead' : ''}`).join(' and ');
      return { relation: `Kin(${word})`, holds: true, claim: hit === 'children' ? `my children are ${names}` : `my ${word} ${pick.length > 1 ? 'are' : 'is'} ${names}`, ground: pick[0]!.communityId === home ? `they live here in ${here?.name ?? 'this place'}` : `they live at ${townOf(s, pick[0]!.communityId)?.name ?? 'another place'}` };
    }
  }
  // Location(x, place): where is a person, a town, or a kind of building?
  const where = t.match(/\bwhere(?:'s| is| are| can i find| do i find| does| do)\s+(.+)$/)?.[1];
  if (where && !/^(we|this|i|you)\b/.test(where)) {
    const m = mentioned(s, where);
    if (m.person && m.person.id !== c.id) {
      const p = m.person, act = activityOf(s, p), same = p.communityId === home;
      return { relation: 'Location(person)', holds: true, claim: same ? `${nm(p)} is ${act.doing.includes(act.place) ? act.doing : `by ${act.place}`}` : `${nm(p)} lives at ${townOf(s, p.communityId)?.name ?? 'another place'}`, ground: same ? `that is where they are at this hour` : `that is ${bearing(s, home, p.communityId)}` };
    }
    if (m.town) return m.town.id === home
      ? { relation: 'Location(town)', holds: true, claim: `you are standing in ${m.town.name}`, ground: 'this is my home' }
      : { relation: 'Location(town)', holds: true, claim: `${m.town.name} is ${bearing(s, home, m.town.id)}`, ground: 'that is the way people walk to it' };
    const noun = where.replace(/^(the|a|an|your|some)\s+/, '').split(' ')[0]?.replace(/s$/, '') ?? '';
    if (noun.length > 2) {
      const blds = (s.world?.buildings ?? []).filter(b => b.completedTick !== undefined && (b.state !== 'ruined' && b.state !== 'salvaged') && `${b.name} ${b.use ?? ''}`.toLowerCase().split(/[^a-z]+/).some(w => w.replace(/s$/, '') === noun));
      const mine = blds.find(b => b.communityId === home), other = blds.find(b => b.communityId !== home);
      if (mine) return { relation: 'Stands(building)', holds: true, claim: `${mine.name} stands here in ${here?.name ?? 'this place'}`, ground: `${by(mine.builderId) ? nm(by(mine.builderId)!) : 'someone before my time'} raised it` };
      if (other) return { relation: 'Stands(building)', holds: true, claim: `there is none here, but ${townOf(s, other.communityId)?.name ?? 'another place'} has ${other.name}`, ground: `that is ${bearing(s, home, other.communityId)}` };
      const item = ownedItems(s, { kind: 'character', id: c.id }).find(i => i.name.toLowerCase().includes(noun));
      if (item) return { relation: 'Owns(item)', holds: true, claim: `${item.name} is with me`, ground: 'it is among my own things' };
      if (/\b(boat|mill|forge|smithy|chapel|church|well|granary|inn|tavern|market|bridge|kiln|barn|hall|jail|school)\b/.test(noun)) return { relation: 'Stands(building)', holds: false, claim: `there is no ${noun} that I know of`, ground: `nobody in ${here?.name ?? 'these parts'} has raised one` };
    }
  }
  // Owns(x, item) about another person: "does Breakon have a shirt?"
  const other = t.match(/^(?:does|has)\s+(.+?)\s+(?:have|got|own)\s+(?:a |an |any |some |the )?([a-z]+)/);
  if (other) {
    const p = mentioned(s, other[1]!).person, stem = other[2]!.replace(/s$/, '');
    if (p && p.id !== c.id) {
      const item = ownedItems(s, { kind: 'character', id: p.id }).find(i => i.name.toLowerCase().includes(stem));
      return item ? { relation: 'Owns(other)', holds: true, claim: `${nm(p)} has ${item.name}`, ground: p.communityId === home ? 'I have seen it on them' : 'so I have heard' }
        : { relation: 'Owns(other)', holds: false, claim: `not that I know of`, ground: `I have never seen ${nm(p)} with any ${other[2]}` };
    }
  }
  return undefined;
}

// --- Space of causes vs space of reasons --------------------------------------------------
const KIND_WORDS: [EventKind, RegExp][] = [
  ['flood', /\bflood\w*|\bwater rose|\bdrown/], ['blight', /\bblight\w*|\brot\w*|\bcrop\w* fail/], ['wreck', /\bwreck\w*|\bsank|\bboat (was )?lost/],
  ['raid', /\braid\w*|\battack\w*/], ['death', /\bdie[ds]?\b|\bdeath\b/], ['founding', /\bfound(ed|ing)\b|\bsettle(d|ment)\b/],
  ['crime', /\bst[oe]le\b|\btheft\b|\bcrime\b|\barrest\w*|\bjail\w*/], ['repurpose', /\bruin\w*|\babandon\w*|\bfell down|\bcollaps\w*/],
  ['harvest', /\bharvest\w*/], ['omen', /\bomen\w*|\bsign\b/], ['ruling', /\bruling|\bverdict|\bdecided/], ['custom', /\bcustom\w*|\btook up/],
  ['invention', /\binvent\w*|\bdiscover\w*/], ['marriage', /\bmarr(y|ied|iage)/], ['creed', /\bcreed\b/],
];
export interface Explanation { event: WorldEvent; cause: string; reason: string; distance: string; line: string; ground?: string | undefined; cite?: string | undefined; follyOperator?: FolkOperator | 'institutional' | undefined }

// --- Folk etiology: a confident but wrong reason, never a wrong cause ---------------------
// For the "acausal" natural kinds (blight/flood/wreck/omen/harvest/death/birth) a resident with
// no cultural retelling and no learned reading does not have to admit ignorance; people reach
// for an explanation drawn from whatever they actually know best — their own trade, their own
// body, a real grievance, their heritage's maxims — and apply it to an event it has nothing to
// do with. Each operator only fires when the resident really has that substrate (a trade, a
// felt weakness, a known enemy, a heritage book); with none, folkReason returns undefined and
// the honest "I do not know" in explainEvent stands. This only ever supplies a `reason` (the
// space of what this resident thinks it meant) — it never touches `cause` (the space of what
// the ledger says actually happened), so it cannot rewrite history, only misread it.
export type FolkOperator = 'trade_projection' | 'body_projection' | 'moralization' | 'ancestral_authority';
const FOLK_KINDS = new Set<EventKind>(['blight', 'flood', 'wreck', 'omen', 'harvest', 'death', 'birth']);
export function folkReason(s: AmnesiacState, c: CharacterCard, event: WorldEvent): { operator: FolkOperator; claim: string; ground: string } | undefined {
  if (!FOLK_KINDS.has(event.kind)) return undefined;
  const job = [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase();
  const cap = capacitiesOf(c);
  const enemy = Object.entries(c.bonds ?? {}).filter(([, v]) => v < -1).map(([id]) => s.characters.find(x => x.id === id)).find((x): x is CharacterCard => !!x);
  const heritage = c.communityId ? heritageOf(c) : undefined;
  const candidates: { operator: FolkOperator; claim: string; ground: string }[] = [];
  if (job) candidates.push({ operator: 'trade_projection',
    claim: `I know the signs of a bad turn from my own ${job}'s work, and I saw the same signs before that year's ${event.kind}.`,
    ground: `My own ${job}'s eye, not a witnessed cause` });
  if (cap.scruple < -1 || cap.brawn < -1) candidates.push({ operator: 'body_projection',
    claim: `I felt a weakness in myself before it happened — the kind that always goes before bad luck.`,
    ground: 'My own ailment, not a witnessed cause' });
  if (enemy) candidates.push({ operator: 'moralization',
    claim: `${characterName(enemy, 0)} has done wrong by people before, and trouble follows those who do.`,
    ground: 'A grievance of mine, not a witnessed cause' });
  if (heritage) candidates.push({ operator: 'ancestral_authority',
    claim: `${heritage.label} teaches that such things come when people forget themselves — so the elders would say.`,
    ground: "Heritage reading, not a witnessed cause" });
  if (!candidates.length) return undefined;
  return candidates[hash(`${c.id}:${event.id}:folk`) % candidates.length];
}
export function eventQuestion(event: WorldEvent): string {
  return `Why did the ${event.kind} of year ${event.year}${event.arbitration ? ` about ${event.arbitration.domain}` : ''} happen?`;
}

/** Project an arbitration record through the actual participant, without rewriting its evidence. */
export function eventAccount(s: AmnesiacState, c: CharacterCard, event: WorldEvent): string {
  const a = event.arbitration;
  if (!a || (!a.pair.includes(c.id) && a.arbiterId !== c.id)) return event.text.replace(/\.$/, '');
  const arbiter = s.characters.find(x => x.id === a.arbiterId);
  const other = s.characters.find(x => x.id !== c.id && a.pair.includes(x.id));
  const result = a.winnerId === c.id ? 'The finding went in my favour' : a.winnerId ? 'The finding went against me' : 'Neither side received an exclusive finding';
  if (a.arbiterId === c.id) return `I heard the competing claims about ${a.domain}. ${a.winnerId ? `I found for ${s.characters.find(x => x.id === a.winnerId) ? characterName(s.characters.find(x => x.id === a.winnerId) ?? c, 0) : 'one of the parties'}` : 'I made no exclusive finding'}`;
  return `${other ? characterName(other, 0) : 'Another household'} and I disputed ${a.domain}. ${arbiter ? characterName(arbiter, 0) : 'The hearing'} heard us. ${result}`;
}

/** Answer "why did [event] happen?" from the ledger (cause) and the resident's stance (reason). */
export function explainEvent(s: AmnesiacState, c: CharacterCard, text: string): Explanation | undefined {
  const t = norm(text);
  if (!/^(why|how come|what caused|what made|how did)\b/.test(t)) return undefined;
  const kind = KIND_WORDS.find(([, re]) => re.test(t))?.[0];
  const tokens = t.split(' ').filter(w => w.length > 3 && !['why', 'did', 'does', 'what', 'happen', 'happened', 'there', 'that', 'come', 'caused', 'made'].includes(w));
  const history = ledgerOf(s);
  const addressedYear = t.match(/\byear\s+(\d+)\b/)?.[1];
  const addressedKind = history.find(e => t.includes(`the ${e.kind} of year`))?.kind;
  // A quoted/complete ledger account fixes the subject even when its concern contains another
  // event-kind word (e.g. a ruling about death). Collateral nouns cannot replace that episode.
  const exact = history.find(e => norm(e.text).length > 20 && t.includes(norm(e.text)) && (!addressedYear || e.year === Number(addressedYear)));
  const pool = exact ? [exact] : history.filter(e => (!addressedKind && !kind || e.kind === (addressedKind ?? kind)) && (!addressedYear || e.year === Number(addressedYear)) && (!addressedYear || !e.arbitration || !/\babout\b/.test(t) || t.includes(`about ${e.arbitration.domain}`)));
  if (!kind && !tokens.length) return undefined;
  const hits = (e: WorldEvent) => tokens.filter(w => e.text.toLowerCase().split(/[^a-z]+/).includes(w)).length;
  const score = (e: WorldEvent) => hits(e) * 2 + (e.settlementId === c.communityId ? 1 : 0) + (e.witnesses?.includes(c.id) ? 2 : 0);
  const ranked = pool.filter(e => (!e.settlementId || e.settlementId === c.communityId || e.witnesses?.includes(c.id)) && (addressedKind || kind || hits(e) >= 2)).map(e => [e, score(e)] as const).sort((a, b) => b[1] - a[1] || b[0].year - a[0].year);
  const event = ranked[0]?.[0];
  if (!event) return undefined;
  const now = chronicleYear(s.world?.ticks ?? 0) + 60, age = kinAge(c, s);
  const dist = event.witnesses ? event.witnesses.includes(c.id) ? 'witnessed' : 'heard' : distanceTo(event.year, age, now);
  const reading = webOf(s, c).nodes.find(n => n.id !== `event:${event.id}` && (n.id === `learned:${event.id}` || n.dependsOn.includes(`event:${event.id}`)));
  const cultural = adoptedReplicators(s, c).find(n => n.domain === 'etiology' && n.payload.eventId === event.id);
  // A death has its own, better-fitting account than a generic retelling: mortality.ts already
  // separates ground truth (deathCause, never shown as-is) from what the community concludes --
  // plain fact for a natural death, a solved inquest or a folk guess for an unwitnessed violent one.
  const deceased = event.kind === 'death' && event.targetId ? s.characters.find(x => x.id === event.targetId) : undefined;
  const inquest = deceased && !cultural && !reading ? deathDetermination(s, deceased, event) : undefined;
  // Before admitting ignorance otherwise, a resident with neither a cultural retelling nor a learned
  // reading reaches for a real-but-irrelevant piece of their own life (folkReason) rather than
  // leaving the "why" unanswered — confidently wrong is how people actually talk, not a parallel fact.
  const folk = !cultural && !reading && !inquest ? folkReason(s, c, event) : undefined;
  const reason = cultural ? `${renderReplicator(s, cultural)} This is a retelling, not evidence of its cause` : reading?.claim ?? inquest?.verdict ?? folk?.claim ?? 'I do not know its cause; knowing what happened does not tell me why';
  const cause = eventAccount(s, c, event);
  const how = dist === 'witnessed' ? 'I saw it myself' : dist === 'childhood' ? 'I was a child then' : dist === 'heard' ? 'it was before my time; the elders tell it' : 'my grandmother\'s mother told it';
  const line = `In year ${event.year}, ${cause} — ${how}. ${cultural || reading || folk || inquest ? `My reading is that ${reason}.` : 'I know the outcome, but I cannot give a further cause without evidence.'}`;
  return { event, cause, reason, distance: dist, line, ground: cultural ? `${originDescription(s, cultural)}; this association does not establish a cause` : reading?.ground.text ?? (inquest ? inquest.solved ? 'A settled finding, not a confession' : 'The village\'s own guess, not a witnessed cause' : folk?.ground), cite: reading?.ground.cite, follyOperator: folk?.operator ?? (inquest && !inquest.solved ? inquest.operator : undefined) };
}
