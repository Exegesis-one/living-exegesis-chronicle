// A dispute council that keeps turning until the player stops: each round the player speaks or acts,
// then every participant answers in turn with an opinion, a question or an action of their own.
// Pure and deterministic: reasoning is built from memory, precedent, ties and trade, never from AI.
import { hash, type Motif } from './library';
import type { AmnesiacState, CharacterCard, JournalEntry } from './amnesiac';
import { creedOf, DRIVE_LABEL, lifeOf, moodOf } from './livelihood';
import { bondOf, grievance, PLAYER_ID, type Dispute } from './dispute';
import { biographyOf } from './biography';
import { philosophyLine, thinkerOf, type Thinker } from './philosophy';
import { mindsetOf } from './mythos';
import { rubricReply } from './rubric';
import type { ConversationMemory } from './dialogue';

export type PlayerMove = 'ask' | 'inspect' | 'witness' | 'compromise' | 'press';
export type LineKind = 'player' | 'opinion' | 'question' | 'action';
export interface CouncilLine { speakerId: string; kind: LineKind; text: string; round: number; grounds?: string }
export interface Council { round: number; log: CouncilLine[]; lean: Record<string, number>; used: Record<string, string[]>; pledges: string[]; conversations?: Record<string, ConversationMemory> }

export const PLAYER_MOVES: { move: PlayerMove; label: string }[] = [
  { move: 'inspect', label: 'Inspect the ground in question' },
  { move: 'witness', label: 'Call a neighbour as witness' },
  { move: 'compromise', label: 'Propose they share it' },
  { move: 'press', label: 'Press for the plain truth' },
];

const nameOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'A neighbour' : 'A neighbour';
const tradeOf = (c?: CharacterCard) => (c?.entries.find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const lower = (t: string) => t.replace(/^./, m => m.toLowerCase()).replace(/\.$/, '');

export function openCouncil(d: Dispute): Council {
  const log: CouncilLine[] = [{ speakerId: d.askerId, kind: 'opinion', text: d.petition, round: 0 }];
  if (d.interjection && d.interjectorId) log.push({ speakerId: d.interjectorId, kind: 'opinion', text: d.interjection, round: 0 });
  return { round: 0, log, lean: {}, used: {}, pledges: [] };
}

/** The order in which people speak after the player: petitioner first, then the interjector. */
export const speakersOf = (d: Dispute) => [d.askerId, ...(d.interjectorId ? [d.interjectorId] : [])];

interface Ground { key: string; weight: number; text: string }

/** Everything a person could reasonably argue from: why they hold their view, weighted by how much it matters to them. */
export function groundsFor(s: AmnesiacState, c: CharacterCard, d: Dispute, rivalId?: string): Ground[] {
  const g: Ground[] = [];
  const community = s.world?.communities.find(x => x.id === d.communityId);
  const rival = s.characters.find(x => x.id === rivalId);
  const motifs: Motif[] = d.question.motifs;
  if (c.memory) g.push({ key: 'memory', weight: 2 + motifs.filter(m => c.memory!.text.toLowerCase().includes(m)).length,
    text: `I remember ${lower(c.memory.text)}. That is why I cannot treat this lightly.` });
  const precedent = [...(community?.rulings ?? [])].reverse().find(r => r.motifs.some(m => motifs.includes(m)));
  if (precedent) g.push({ key: 'precedent', weight: 3, text: `This was weighed before: ${lower(precedent.text)}. A settlement that forgets its own rulings has none.` });
  const tie = rival ? bondOf(c, rival.id) : 0;
  if (rival && tie < 0) g.push({ key: 'grievance', weight: 2 + -tie, text: `${nameOf(rival)} has gone against me before, and I have not forgotten it.` });
  if (rival && tie > 0) g.push({ key: 'trust', weight: 1 + tie, text: `I do not want to lose ${nameOf(rival)}'s trust over this; we have stood together.` });
  const trust = bondOf(c, PLAYER_ID);
  if (trust) g.push({ key: 'stranger', weight: 1 + Math.abs(trust), text: trust > 0 ? 'You heard me fairly once; I hope you will again.' : 'You ruled against me before. Forgive me if I doubt this hearing.' });
  const heard = c.heard?.[0];
  if (heard) g.push({ key: 'story', weight: 1, text: `The neighbours tell of ${lower(heard)}. Stories like that are how we learned what matters.` });
  const creed = creedOf(c);
  if (creed) g.push({ key: 'creed', weight: creed.held === 'believes' ? 2.5 : 1.2, text: `I hold that ${lower(creed.tenet)}. That is how I measure this.` });
  const lean = Object.entries(c.motifVector ?? {}).filter(([m]) => motifs.includes(m as Motif)).reduce((n, [, v]) => n + (v ?? 0), 0);
  const life = lifeOf(c); const mood = moodOf(c);
  g.push({ key: 'drive', weight: 2 + (life.drive === 'provision' && motifs.includes('power') ? 1 : 0), text: `What I want most is ${DRIVE_LABEL[life.drive]}; I weigh this by that.` });
  if (mood.sustenance === 'straitened' || mood.sustenance === 'famished') g.push({ key: 'hunger', weight: 3 + (mood.sustenance === 'famished' ? 2 : 0), text: mood.sustenance === 'famished' ? 'I have not eaten properly in days. Do not ask me to give anything away.' : 'My stores are thin. I cannot afford to be generous with this.' });
  const stake = (Object.entries(life.stores) as [string, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0];
  if (stake) g.push({ key: 'stores', weight: 1.5, text: `I have ${stake[1]} measures of ${stake[0]} put by with my own hands; I know what labour is worth.` });
  const lately = [...life.log].reverse().find(e => e.withId === rivalId) ?? life.log.at(-1);
  if (lately) g.push({ key: 'lately', weight: lately.withId === rivalId ? 3 : 1.5, text: `Not long ago: ${lower(lately.text)}. That stays with me.` });
  const belief = community?.beliefs?.find(b => motifs.includes(b.motif)) ?? community?.beliefs?.[0];
  if (belief) g.push({ key: 'belief', weight: 2.5, text: `Here we hold that ${belief.text}.` });
  if (mood.temper === 'aggrieved' || mood.temper === 'desperate') g.push({ key: 'temper', weight: 2, text: mood.temper === 'desperate' ? 'I am past being reasonable about this.' : 'I have been wronged too often to give way easily.' });
  g.push({ key: 'trade', weight: 1 + lean * 0.5, text: `As a ${tradeOf(c)}, I answer for the work, and the work depends on how this is settled.` });
  // Inner life: the same biography, philosophy and myth stance that drive visits now drive the council.
  const bio = biographyOf(s, c);
  g.push({ key: 'conviction', weight: 2.2, text: `I believe ${bio.belief}, because ${bio.because}.` });
  const turning = bio.archive.find(m => m.kind === 'turning');
  if (turning) g.push({ key: 'turning', weight: 1.8, text: `When I was ${turning.age} I ${lower(turning.text).replace(/^was /, 'was ')}. I have weighed things differently since.` });
  g.push({ key: 'school', weight: 1.6, text: philosophyLine(c, 'world', hash(d.questionId)) });
  const mind = mindsetOf(s, c);
  if (mind) g.push({ key: 'myth', weight: motifs.length ? 1.7 : 1, text: `${mind.myth.title} teaches that ${lower(mind.claim)}; ${mind.stance === 'doubter' ? 'I doubt it, but others here will rule by it' : mind.stance === 'practical' ? 'whatever the truth, the custom keeps people fed' : 'I take that seriously here'}.` });
  g.push({ key: 'yield', weight: 0.8, text: `I would give way ${bio.unless}.` });
  return g.sort((a, b) => b.weight - a.weight || a.key.localeCompare(b.key));
}

/** What a person does with their hands when words are not enough — chosen by their trade. */
const ACTIONS: Record<string, string[]> = {
  water: ['lays a coil of net on the table and offers the next catch to be shared', 'goes to the shore and marks the disputed water with a stake'],
  ground: ['paces out the boundary and lays stones along it', 'brings an armful of the cut timber and sets it before you'],
  record: ['unrolls a tally-stick and reads the old notches aloud', 'writes the claim down and asks you to put a mark beside it'],
  store: ['sets a measure of grain from their own store on the table as surety', 'opens their storehouse door and invites you to count'],
  care: ['brings an old neighbour who will be affected to sit with the council', 'offers to tend whoever loses by the ruling'],
  fire: ['banks the forge and refuses to work until this is settled', 'offers a mended tool to the other side as a show of good faith'],
};
const actionPool = (c: CharacterCard) => {
  const t = tradeOf(c);
  if (/net|fish|harbour|well|miller/.test(t)) return ACTIONS['water']!;
  if (/wood|mason|clay|herd|carpent|forager/.test(t)) return ACTIONS['ground']!;
  if (/copy|chronic|reeve|bailiff|toll/.test(t)) return ACTIONS['record']!;
  if (/heal|chandler|weaver/.test(t)) return ACTIONS['care']!;
  if (/smith|charcoal|potter|tanner/.test(t)) return ACTIONS['fire']!;
  return ACTIONS['store']!;
};

const REBUT: Record<string, string> = {
  memory: 'A memory is not a deed of ownership.', precedent: 'That ruling was made for another season.', grievance: 'An old quarrel is not an argument.',
  creed: 'A saying is not a fact.', belief: 'What the settlement holds is not what the ground shows.', hunger: 'Hunger is real, but it does not make a claim right.',
  conviction: 'Believing it hard does not make it so.', myth: 'The old telling cuts both ways.', school: 'That is a fine thought, and it settles nothing.',
  drive: 'Everyone here wants something.', stores: 'Labour stored is not labour owed.', lately: 'One recent turn is not the whole story.', trade: 'My work depends on it too.',
};
const COUNTER: Record<Thinker, string> = {
  socrates: 'What do you think fairness means here — and would {other} say the same?',
  hume: 'Have you seen with your own eyes what {other} claims, or only heard it?',
  kant: 'Could you rule this way for everyone in the settlement, or only for {other}?',
  spinoza: 'Do you know what drives {other} to want this, all the way down?',
  james: 'Whatever you decide, will it work come the lean season?',
  leibniz: 'Have you asked what this ruling makes room for afterwards?',
};

/** How each move from the player lands on a given speaker. */
function reactTo(move: PlayerMove, c: CharacterCard, d: Dispute, text: string, addressed: boolean): string {
  switch (move) {
    case 'inspect': return d.question.citation.text ? `“Look closely, then. You will see what I have been saying.”` : '“There is little to see; it is what people did that matters.”';
    case 'witness': return grievance(c) > 1 ? '“Choose your witness carefully — half of them owe someone here.”' : '“Let them speak. I have nothing to hide.”';
    case 'compromise': return bondOf(c, PLAYER_ID) < 0 ? '“Halves satisfy no one; but I will hear the terms.”' : '“A share I could live with, if it is written down.”';
    case 'press': return '“The plain truth, then.”';
    default: return addressed && text ? '' : '';
  }
}

/** One full round: the player's move, then every participant takes a turn. Never mutates the saved world. */
export function councilRound(s: AmnesiacState, d: Dispute, council: Council, move: PlayerMove, said = '', toId?: string): Council {
  const round = council.round + 1;
  const speakers = speakersOf(d);
  const playerText = move === 'ask' ? `You ask ${toId ? nameOf(s.characters.find(c => c.id === toId)) : 'the council'}: “${said.trim()}”`
    : `You ${PLAYER_MOVES.find(m => m.move === move)!.label.toLowerCase()}.${said.trim() ? ` “${said.trim()}”` : ''}`;
  const log: CouncilLine[] = [...council.log, { speakerId: PLAYER_ID, kind: 'player', text: playerText, round }];
  const lean = { ...council.lean }, used = { ...council.used }, pledges = [...council.pledges];
  const conversations = { ...(council.conversations ?? {}) };
  speakers.forEach((id, i) => {
    const c = s.characters.find(x => x.id === id);
    if (!c) return;
    const rivalId = speakers[1 - i];
    const addressed = !toId || toId === id;
    const pool = groundsFor(s, c, d, rivalId);
    const seen = used[id] ?? [];
    const fresh = pool.filter(g => !seen.includes(g.key));
    const ground = (fresh.length ? fresh : pool)[0]!;
    used[id] = fresh.length ? [...seen, ground.key] : [ground.key];
    // Grievance or pressure turns words into deeds; every third round they question the player back.
    const h = hash(`${d.questionId}:${id}:${round}`);
    const acts = move === 'press' || move === 'compromise' || (grievance(c) > 1 && round % 2 === 0) || h % 4 === 0;
    const asks = !acts && round % 3 === 0;
    const who = nameOf(c);
    // A direct question gets a direct answer from the person's own life, not a recited argument.
    let reaction = reactTo(move, c, d, said, addressed && move === 'ask');
    if (move === 'ask' && said.trim() && addressed) {
      const result = rubricReply(s, c, said, undefined, conversations[id]);
      conversations[id] = result.memory;
      log.push({ speakerId: id, kind: result.memory.social?.move?.awaiting ? 'question' : 'opinion', round, grounds: ground.key, text: result.reply });
      return; // A direct answer is the whole turn; never append an unrelated argument or deed.
    }
    if (move === 'ask' && !addressed) {
      const heard = conversations[toId ?? ''];
      const known = [...lifeOf(c).stories ?? []].find(story => story.fromId === toId);
      const source = known ? `I heard ${nameOf(s.characters.find(x => x.id === toId))} tell ${lower(known.tenet)}; I ${known.held === 'doubts' ? 'doubted it' : 'took part of it seriously'}.` : heard?.fact ? `I heard the answer about ${heard.fact.topic}, but I have no independent evidence for it.` : `I will let ${nameOf(s.characters.find(x => x.id === toId))} answer for their own experience.`;
      log.push({ speakerId: id, kind: 'opinion', round, grounds: ground.key, text: `${who}: “${source}”` });
      return;
    }
    // The second speaker answers the first speaker's ground rather than talking past them.
    const prev = i > 0 ? log.filter(l => l.round === round && l.speakerId === speakers[0]).at(-1) : undefined;
    if (prev?.grounds && prev.grounds !== ground.key && !reaction) reaction = REBUT[prev.grounds] ? `“${REBUT[prev.grounds]}”` : '';
    if (acts) {
      const deed = actionPool(c)[h % 2]!;
      const yields = move === 'compromise' && bondOf(c, PLAYER_ID) >= 0;
      if (yields) pledges.push(`${who} ${deed}`);
      lean[id] = (lean[id] ?? 0) + (yields ? -1 : 1);
      log.push({ speakerId: id, kind: 'action', round, grounds: ground.key, text: `${who} ${deed}. “${ground.text}”`.replace(/\s+/g, ' ') });
    } else if (asks) {
      const other = nameOf(s.characters.find(x => x.id === rivalId));
      const q = (rivalId ? COUNTER[thinkerOf(c)] : 'And what would you do, stranger, if it were your own house?').replace('{other}', other);
      log.push({ speakerId: id, kind: 'question', round, grounds: ground.key, text: `${who} asks: “${q}”`.replace(/\s+/g, ' ') });
    } else {
      lean[id] = (lean[id] ?? 0) + (ground.weight >= 3 ? 1 : 0);
      log.push({ speakerId: id, kind: 'opinion', round, grounds: ground.key, text: `${who}: “${ground.text}”`.replace(/\s+/g, ' ') });
    }
  });
  return { round, log, lean, used, pledges, conversations };
}

/** How firmly a speaker holds their claim: positive digs in, negative is ready to yield. */
export const firmness = (council: Council, id: string) => council.lean[id] ?? 0;

/** The council's record as one journal entry, so the exchange is remembered whatever is decided. */
export function councilRecord(s: AmnesiacState, d: Dispute, council: Council, adjourned: boolean): JournalEntry {
  const name = (id: string) => id === PLAYER_ID ? 'You' : nameOf(s.characters.find(c => c.id === id));
  const text = council.log.filter(l => l.round > 0).map(l => l.kind === 'player' ? l.text : `${l.text}`).join('\n')
    + (council.pledges.length ? `\n\nPledged: ${council.pledges.join('; ')}.` : '')
    + (adjourned ? `\n\nThe council adjourns without a ruling; ${name(d.askerId)}'s question stays open.` : '');
  return { chapter: s.chapter, phase: s.phase, heading: `Council in session — round ${council.round}`, text, citation: { ...d.question.citation, note: 'Council deliberation' }, tick: s.world?.ticks ?? 0 };
}

/** Leaving without a ruling: the question stays open, but both speakers remember being heard. */
export function rememberCouncil(s: AmnesiacState, d: Dispute, council: Council): AmnesiacState {
  const characters = s.characters.map(c => {
    const conversation = council.conversations?.[c.id];
    if (!conversation) return c;
    return { ...c, recollections: [...(c.recollections ?? []), { withId: PLAYER_ID, tick: s.world?.ticks ?? 0, cite: d.question.citation.cite, stance: 'asked' as const, conversation, text: `Discussed ${conversation.fact?.topic ?? 'an unresolved question'} with the stranger in council.` }].slice(-6) };
  });
  return { ...s, characters };
}

export function adjournCouncil(s: AmnesiacState, d: Dispute, council: Council): AmnesiacState {
  if (!council.round) return s;
  s = rememberCouncil(s, d, council);
  const tick = s.world?.ticks ?? 0;
  const characters = s.characters.map(c => speakersOf(d).includes(c.id)
    ? { ...c, recollections: [...(c.recollections ?? []), { withId: PLAYER_ID, tick, cite: d.question.citation.cite, stance: 'asked' as const, text: `The stranger heard us out for ${council.round} round${council.round > 1 ? 's' : ''} but left the matter open.` }].slice(-6) }
    : c);
  return { ...s, characters, journal: [...s.journal, councilRecord(s, d, council, true)] };
}
