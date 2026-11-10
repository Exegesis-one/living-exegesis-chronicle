// Foundational schooling. Every resident, whatever their trade, was taught as a child by an elder of
// their own settlement across eight common domains, asked that teacher questions shaped by their own
// capacities, and kept (or rebelled against) the answer. On top of that each grew one or two personal
// passions. Everything is derived on demand from the saved world, so nothing extra is saved and old
// books load unchanged. Pure, deterministic, offline.
import { hash } from './library';
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { kinAge } from './kinship';
import { capacitiesOf } from './niche';

export type Domain = 'beasts' | 'cosmos' | 'morality' | 'authority' | 'unseen' | 'kin' | 'leisure' | 'fortune';
export type Outlook = 'reverent' | 'sceptical' | 'practical' | 'tender' | 'hard';
export type Inquiry = 'why' | 'how' | 'fair';

export const DOMAINS: Record<Domain, { label: string; words: RegExp }> = {
  beasts: { label: 'beasts and creatures', words: /\b(cats?|kittens?|dogs?|hounds?|wol(f|ves)|birds?|crows?|ravens?|owls?|fish|rats?|mice|mouse|vermin|cows?|cattle|sheep|goats?|pigs?|swine|horses?|bears?|foxe?s?|deer|snakes?|serpents?|beasts?|animals?|creatures?|insects?|bees?|spiders?|frogs?|toads?)\b/ },
  cosmos: { label: 'sky and weather', words: /\b(sun|moon|stars?|sky|heavens?|weather|storms?|rain|snow|thunder|lightning|wind|clouds?|seas?|ocean|tides?|rivers?|mountains?|forests?|woods?|winter|summer|spring|autumn|seasons?|drought|floods?|earth|world|fog|mist|night|dawn)\b/ },
  morality: { label: 'right and wrong', words: /\b(truth|true|lies?|lying|liars?|thie(f|ves|very)|steal(ing)?|kill(ing)?|murder|violence|charity|kind(ness)?|honou?r|shame|debts?|oaths?|promises?|good|evil|wrong|right|sin|virtue|justice|fair|unfair|forgive(ness)?|revenge|cruel(ty)?|mercy)\b/ },
  authority: { label: 'rule and law', words: /\b(kings?|queens?|lords?|rulers?|chiefs?|laws?|constables?|judges?|war|wars|armies|army|soldiers?|tax(es)?|rebels?|rebellion|strangers?|foreigners?|borders?|power|government|crown|duty|obey|order|freedom|slaves?|masters?)\b/ },
  unseen: { label: 'death and the unseen', words: /\b(death|dead|die|dying|graves?|ghosts?|spirits?|souls?|curses?|fate|gods?|god|church|chapel|priests?|prayers?|pray|omens?|dreams?|magic|witch(es)?|heaven|hell|afterlife|luck)\b/ },
  kin: { label: 'love and family', words: /\b(love|lovers?|marr(y|iage|ied)|wed(ding)?|wi(fe|ves)|husbands?|children|child|babies|baby|mothers?|fathers?|parents?|family|old age|aging|sick(ness)?|illness|fever|remed(y|ies)|medicine|grief|friends?(hip)?|lonely|loneliness)\b/ },
  leisure: { label: 'pleasure and pastime', words: /\b(music|songs?|sing(ing)?|dance|dancing|books?|read(ing)?|stories|story|tales?|festivals?|feasts?|drink(ing)?|ale|beer|wine|games?|play(ing)?|swim(ming)?|gambl(e|ing)|jokes?|laugh(ter)?|art|paint(ing)?|poetry|poems?)\b/ },
  fortune: { label: 'coin and fortune', words: /\b(money|coins?|gold|silver|rich|wealth|poor|poverty|greed|greedy|trade|market|prices?|cost|famine|hunger|hungry|bread|wages?|work|labou?r|land|property|inherit(ance)?|beggars?|merchants?)\b/ },
};

// Each domain is taught from one of five outlooks. A teacher's outlook becomes the lesson; the pupil's
// own outlook decides whether they kept it.
const VIEW: Record<Domain, Record<Outlook, string>> = {
  beasts: {
    reverent: 'every {t} was put on the ground for a reason, and you mock one at your cost',
    sceptical: 'a {t} is no omen and no spirit — just a creature after its supper, as we are',
    practical: 'a {t} is worth what it does: keeps vermin down, gives milk or wool, or else it eats your grain',
    tender: 'a {t} feels the cold and the whip as we do, and how a man treats one tells you how he treats people',
    hard: 'a {t} that will not earn its keep should go in the pot before winter',
  },
  cosmos: {
    reverent: 'the {t} keeps an order older than any village, and the wise read it before sowing',
    sceptical: 'the {t} does what it does whether we pray or not; watching it closely beats fearing it',
    practical: 'mark the {t} and you will know when to plant, when to stay in, and when to run',
    tender: 'there is no shame in standing still a moment to look at the {t}; it asks nothing of you',
    hard: 'the {t} does not care for you, so you had best not wait on its kindness',
  },
  morality: {
    reverent: '{t} is weighed somewhere beyond us, and the scale is never wrong',
    sceptical: 'people call a thing {t} when it suits them; ask who gains before you judge',
    practical: '{t} is a matter of whether the village can still trust you come spring',
    tender: 'behind every case of {t} is someone frightened or hungry — begin there',
    hard: '{t} is answered plainly, and the one who shirks the answer invites the next wrong',
  },
  authority: {
    reverent: 'a {t} stands in a long line of order, and a land without order eats itself',
    sceptical: 'any {t} is only folk who found a way to be obeyed; respect is earned, not inherited',
    practical: 'deal with a {t} as with weather — know its moods, keep your head down, pay what you must',
    tender: 'a {t} is only as good as how the weakest fare under it',
    hard: 'the strong make the {t}, and the rest learn to live with it or become strong',
  },
  unseen: {
    reverent: 'the {t} is near us always; keep the rites and it keeps its distance',
    sceptical: 'I have looked for the {t} with open eyes and found only stories and fog',
    practical: 'whatever the {t} is, a sensible person keeps a little salt by the door and their accounts settled',
    tender: 'we speak of the {t} to comfort the living more than to explain the dead',
    hard: 'the {t} comes for everyone; fussing over it wastes the days you have',
  },
  kin: {
    reverent: '{t} is a bond laid down before us, and we keep faith with it',
    sceptical: '{t} is fine words over what is mostly habit and need',
    practical: '{t} is shared work and shared bread; the rest follows or it does not',
    tender: '{t} is the one thing that makes the hard years bearable',
    hard: '{t} is a weight as much as a gift, and many carry it badly',
  },
  leisure: {
    reverent: '{t} has its season, like feasting before a fast, and keeps the spirit whole',
    sceptical: 'folk say {t} is idle, but the same folk do it when no one watches',
    practical: '{t} is well enough once the work is done, and not a moment before',
    tender: '{t} is how people remember they are more than their labour',
    hard: '{t} has ruined better people than me; I take it sparingly',
  },
  fortune: {
    reverent: '{t} is given and taken by a hand above ours; be grateful and be careful',
    sceptical: '{t} goes to those who already have it; the rest is a story told to keep the poor quiet',
    practical: '{t} is kept by counting it, and lost by trusting a stranger with it',
    tender: '{t} means nothing if your neighbour starves beside you',
    hard: '{t} comes to the one who takes it first; the meek get the leavings',
  },
};

const QUESTION: Record<Domain, Record<Inquiry, string>> = {
  beasts: { why: 'why the {t} was made at all', how: 'how a {t} knows where it is going', fair: 'whether it is cruel to kill a {t}' },
  cosmos: { why: 'why the {t} behaves as it does', how: 'how anyone could foretell the {t}', fair: 'why the {t} spares one field and drowns the next' },
  morality: { why: 'why {t} matters if no one sees it', how: 'how you tell {t} from its counterfeit', fair: 'whether {t} is the same for a starving child as for a rich man' },
  authority: { why: 'why anyone obeys a {t}', how: 'how a {t} comes to rule', fair: 'whether a {t} who wrongs us must still be obeyed' },
  unseen: { why: 'why there is a {t} at all', how: 'how anyone could know about the {t}', fair: 'whether the {t} treats the good and the wicked alike' },
  kin: { why: 'why people bother with {t}', how: 'how you know {t} when you find it', fair: 'whether {t} owes more to the old or the young' },
  leisure: { why: 'why grown people bother with {t}', how: 'how one gets good at {t}', fair: 'why {t} is allowed to some and frowned on for others' },
  fortune: { why: 'why {t} sticks to some and not others', how: 'how {t} is made and kept', fair: 'whether {t} is ever deserved' },
};

export interface Passion { id: string; label: string; words: RegExp; lines: string[] }
export const PASSIONS: Passion[] = [
  { id: 'stars', label: 'the night sky', words: /\b(stars?|moon|sky|night|heavens?|comets?|planets?)\b/, lines: ['I have watched the same seven stars wheel round the pole since I was small; they go round like a millstone, and the bright wanderer that is not a star crosses them every few weeks.', 'Count the moon\'s faces and you can tell the tide, the planting and the birthing — I keep a notched stick for it.'] },
  { id: 'herbs', label: 'herbs and remedies', words: /\b(herbs?|plants?|remed(y|ies)|medicine|poisons?|flowers?|roots?|leaves|sick(ness)?|fever|heal(ing)?)\b/, lines: ['Yarrow for a cut, feverfew for the head, and never the white-flowered hemlock that grows by ditches — I learned the difference with my own stomach.', 'Most remedies are the same plant at a different dose; the art is in knowing how much makes a cure and how much a grave.'] },
  { id: 'ruins', label: 'old stones and ruins', words: /\b(ruins?|old stones?|stones?|walls?|ancients?|the past|history|ancestors?|graves?)\b/, lines: ['There are cut stones in the field edges older than any family here, squared by hands that knew more than ours.', 'Every ruin tells you how its builders failed — where the water got in, where the weight sat wrong. I go and read them.'] },
  { id: 'songs', label: 'ballads and old songs', words: /\b(songs?|sing(ing)?|ballads?|music|tunes?|verses?|poetry|poems?|tales?|stories|story)\b/, lines: ['I know forty verses of the long ballad and three different endings, depending on whose grandmother taught it.', 'A song keeps what a ledger loses: who loved whom, who drowned, who lied. Sing it wrong and the old folk correct you to the word.'] },
  { id: 'water', label: 'rivers and currents', words: /\b(rivers?|water|currents?|tides?|streams?|brooks?|swim(ming)?|boats?|sail(ing)?|fords?|sea)\b/, lines: ['Water tells you its depth by its colour and its speed by the bubbles; the calm-looking stretch is the one that drowns people.', 'I can swim the ford in flood, but only because I learned where the eddies turn back on themselves.'] },
  { id: 'law', label: 'customs and old judgments', words: /\b(laws?|customs?|rulings?|judg(e|ment)s?|rights?|disputes?|councils?|justice|crimes?|courts?)\b/, lines: ['Every ruling the council makes stands on an older one; I can tell you which, and where the elders twisted it.', 'Custom is law that nobody wrote down, so the one who remembers it best wins the argument.'] },
  { id: 'insects', label: 'small crawling things', words: /\b(insects?|bees?|ants?|beetles?|spiders?|flies|moths?|butterfl(y|ies)|worms?|bugs?)\b/, lines: ['A hive is a village that never quarrels — or rather it quarrels and kills the losers. I have sat by them for hours.', 'Watch the ants before rain: they close the doors of their hill an hour before the first drop.'] },
  { id: 'mechanism', label: 'how things are made to work', words: /\b(machines?|wheels?|mills?|gears?|levers?|tools?|engines?|clocks?|locks?|how .* works?|craft)\b/, lines: ['A lever is a promise: give me length and I give you strength. Half the work here is done badly because nobody thinks of it.', 'I took apart the mill gate once to see how the pawl stopped it slipping. Put it back, too, mostly.'] },
  { id: 'birds', label: 'birds and their ways', words: /\b(birds?|crows?|ravens?|owls?|hawks?|geese|ducks?|swallows?|larks?|nests?|feathers?)\b/, lines: ['The swallows come back to the same eaves each spring; I have marked one with a thread and seen it again three years running.', 'Crows remember a face. Throw a stone at one and its whole kin will scold you for a season.'] },
  { id: 'fortune', label: 'games of chance', words: /\b(dice|gambl(e|ing)|chance|luck|bets?|wagers?|cards|odds|games?)\b/, lines: ['Two dice favour seven above all; a fool bets on the twelve because it is pretty.', 'Luck is only the sum you did not bother to count. I count.'] },
  { id: 'weather', label: 'reading the weather', words: /\b(weather|rain|storms?|wind|clouds?|fog|mist|snow|frost|thunder|drought)\b/, lines: ['Mackerel scales in the high sky mean rain inside two days; a red dawn means the shepherds should look sharp.', 'The wind backs before a storm — turns against the sun. I have warned the field crews by it more than once.'] },
  { id: 'faith', label: 'the meaning of the old books', words: /\b(gods?|god|faith|books?|scripture|souls?|prayers?|priests?|church|meaning|truth)\b/, lines: ['I have read the same leaf a hundred ways and each reading was true for the year I read it in.', 'The old book says one thing and the priest says another; I like to sit between them and see who blinks.'] },
];

export interface Lesson { domain: Domain; teacherId?: string; teacherName: string; teacherOutlook: Outlook; question: string; kept: boolean; outlook: Outlook; mimicked: boolean }
export interface Schooling { teacherName: string; teacherId?: string; inquiry: Inquiry; lessons: Lesson[]; passions: Passion[] }

const OUTLOOKS: Outlook[] = ['reverent', 'sceptical', 'practical', 'tender', 'hard'];
const at = <T,>(xs: readonly T[], n: number) => xs[(n >>> 0) % xs.length]!;

function outlookOf(c: CharacterCard, domain: string): Outlook {
  const cap = capacitiesOf(c);
  // Capacities tilt, the seed decides: two equally clever people can still disagree.
  const weights: Record<Outlook, number> = {
    reverent: 1 + Math.max(0, cap.scruple) - Math.max(0, cap.cunning),
    sceptical: 1 + Math.max(0, cap.cunning) + Math.max(0, cap.plasticity),
    practical: 1 + Math.max(0, cap.dexterity) + Math.max(0, cap.brawn) * 0.5,
    tender: 1 + Math.max(0, cap.scruple) + Math.max(0, -cap.brawn) * 0.5,
    hard: 1 + Math.max(0, cap.brawn) + Math.max(0, -cap.scruple),
  };
  const total = OUTLOOKS.reduce((a, o) => a + Math.max(0.2, weights[o]), 0);
  let roll = ((hash(`${c.id}:outlook:${domain}`) >>> 0) % 1000) / 1000 * total;
  for (const o of OUTLOOKS) { roll -= Math.max(0.2, weights[o]); if (roll <= 0) return o; }
  return 'practical';
}

const cache = new Map<string, Schooling>();

/** The teachers, questions and passions of one resident's childhood. */
export function schoolingOf(s: AmnesiacState, c: CharacterCard): Schooling {
  const key = `${c.id}:${s.characters.length}`;
  const hit = cache.get(key); if (hit) return hit;
  const age = kinAge(c, s), cap = capacitiesOf(c);
  const elders = s.characters.filter(x => x.id !== c.id && x.communityId && x.communityId === c.communityId && kinAge(x, s) >= age + 15);
  const pickTeacher = (d: string) => {
    if (!elders.length) return undefined;
    const ranked = [...elders].sort((a, b) => { const ca = capacitiesOf(a), cb = capacitiesOf(b); return (cb.cunning + cb.scruple) - (ca.cunning + ca.scruple) || a.id.localeCompare(b.id); });
    return at(ranked.slice(0, 3), hash(`${c.id}:teacher:${d}`));
  };
  const inquiry: Inquiry = cap.scruple > Math.max(cap.cunning, cap.dexterity) ? 'fair' : cap.cunning + cap.plasticity >= cap.dexterity + cap.brawn ? 'why' : 'how';
  const lessons = (Object.keys(DOMAINS) as Domain[]).map((domain): Lesson => {
    const t = pickTeacher(domain);
    const teacherOutlook = t ? outlookOf(t, domain) : at(OUTLOOKS, hash(`${c.communityId}:${domain}:custom`));
    const own = outlookOf(c, domain);
    // Pliable pupils keep the lesson; stubborn or contrary ones go their own way. When the keep comes
    // from real agreement (own === teacherOutlook) there is independent content behind it; when it
    // comes only from the rigidity roll below, the pupil kept the teacher's word without their own
    // view ever backing it -- form without content, same category as a child who parrots cause and
    // effect they do not yet grasp (see belief-web.ts's 'mimicked' GroundKind).
    const agreed = own === teacherOutlook;
    const kept = agreed || ((hash(`${c.id}:kept:${domain}`) >>> 0) % 4) < 1 + Math.max(0, Math.round(cap.plasticity * -1 + 1));
    return { domain, ...(t ? { teacherId: t.id } : {}), teacherName: t ? characterName(t, 0) : 'the old women at the well', teacherOutlook, question: QUESTION[domain][inquiry], kept, outlook: kept ? teacherOutlook : own, mimicked: kept && !agreed };
  });
  const main = lessons[0]!;
  const n = 1 + ((hash(`${c.id}:passions`) >>> 0) % 2);
  const passions: Passion[] = [];
  for (let i = 0; passions.length < n && i < 12; i++) { const p = at(PASSIONS, hash(`${c.id}:passion:${i}`)); if (!passions.includes(p)) passions.push(p); }
  const out: Schooling = { teacherName: main.teacherName, ...(main.teacherId ? { teacherId: main.teacherId } : {}), inquiry, lessons, passions };
  cache.set(key, out);
  return out;
}

const fill = (t: string, topic: string) => t.replace(/\{t\}/g, topic);
const cap1 = (t: string) => t.replace(/^./, x => x.toUpperCase());

/** An opinion for any line touching a passion or a schooled domain; undefined when nothing does. */
export function educatedReply(s: AmnesiacState, c: CharacterCard, asked: string): string | undefined {
  const text = asked.toLowerCase();
  const sch = schoolingOf(s, c);
  const passion = sch.passions.find(p => p.words.test(text));
  const seed = hash(`${c.id}:${text}`);
  if (passion) return `Now you've found me out — ${passion.label} is my great interest. ${at(passion.lines, seed)}`;
  for (const lesson of sch.lessons) {
    const m = text.match(DOMAINS[lesson.domain].words);
    if (!m) continue;
    const topic = m[0];
    const view = cap1(fill(VIEW[lesson.domain][lesson.outlook], topic)) + '.';
    const asking = `As a child I asked ${lesson.teacherName} ${fill(lesson.question, topic)}.`;
    const memory = lesson.kept
      ? `${asking} The answer stuck: ${fill(VIEW[lesson.domain][lesson.teacherOutlook], topic)}.`
      : `${asking} I was told ${fill(VIEW[lesson.domain][lesson.teacherOutlook], topic)} — I never swallowed it.`;
    return (seed % 3 === 0) ? `${view} ${memory}` : `${memory} ${(seed % 3 === 1 || lesson.kept) ? '' : `My own view: ${view.charAt(0).toLowerCase()}${view.slice(1)}`}`.trim();
  }
  return undefined;
}
