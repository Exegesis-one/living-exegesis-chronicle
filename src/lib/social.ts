import { hash, motifs, type Motif } from './library';
import type { Citation } from './amnesiac';

export type MotifVector = Partial<Record<Motif, number>>;
export interface ResidentQuestion {
  id: string;
  askerId: string;
  targetId: string;
  targetResidentId: string;
  targetKind: 'resident' | 'building';
  text: string;
  claimFragment: string;
  motifs: Motif[];
  citation: Citation;
  createdTick: number;
}
export const MAX_RESIDENT_QUESTIONS = 2;
export const ATLAS_QUESTION_STEPS = 4;

/** One increment per detected category per generated text, not per keyword. */
export function addMotifs(vector: MotifVector = {}, found: readonly Motif[]): MotifVector {
  const next = { ...vector };
  for (const motif of new Set(found)) next[motif] = (next[motif] ?? 0) + 1;
  return next;
}

export function retainQuestion(questions: readonly ResidentQuestion[], question: ResidentQuestion) {
  return [...questions, question].sort((a, b) => a.createdTick - b.createdTick).slice(-MAX_RESIDENT_QUESTIONS);
}

export interface SocialTarget { id: string; residentId: string; kind: 'resident' | 'building'; name: string; x: number; y: number }
export function nearestSocialTarget(origin: { x: number; y: number }, askerId: string, targets: readonly SocialTarget[]) {
  return targets.filter(t => t.residentId !== askerId).sort((a, b) =>
    Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y)
    || a.id.localeCompare(b.id))[0];
}

/** Trades unlock as a settlement grows: frontier survival, then household craft, then civic offices. */
export const OCCUPATION_TIERS = [
  ['Net mender', 'Forager', 'Well digger', 'Fisher', 'Woodcutter', 'Clay gatherer', 'Charcoal burner'],
  ['Woodworker', 'Mason', 'Potter', 'Weaver', 'Tanner', 'Baker', 'Provision keeper', 'Smith', 'Herder'],
  ['Copyist', 'Reeve', 'Chronicler', 'Toll warden', 'Healer', 'Miller', 'Chandler', 'Harbour master', 'Bailiff'],
] as const;
export function settlementTier(buildings: number, residents: number) {
  return buildings >= 5 || residents >= 8 ? 2 : buildings >= 2 || residents >= 4 ? 1 : 0;
}
const TRADE_CUES: [RegExp, string[]][] = [
  [/sea|fish|net|tide|shore|boat|ship|sail/i, ['Net mender', 'Fisher', 'Harbour master']],
  [/well|water|spring|rain|thirst/i, ['Well digger', 'Miller']],
  [/wood|tree|forest|branch|bough|timber/i, ['Woodcutter', 'Woodworker']],
  [/stone|rock|wall|iron|coal|fire|forge/i, ['Charcoal burner', 'Mason', 'Smith']],
  [/clay|earth|dust|pot|vessel/i, ['Clay gatherer', 'Potter']],
  [/field|flower|garden|herb|fruit|grain|bread|corn/i, ['Forager', 'Baker', 'Provision keeper']],
  [/sheep|lamb|flock|beast|cattle|wool/i, ['Herder', 'Weaver', 'Tanner']],
  [/book|word|letter|write|read|learn|record/i, ['Copyist', 'Chronicler']],
  [/king|lord|law|rule|judge|command|power/i, ['Reeve', 'Bailiff', 'Toll warden']],
  [/sick|wound|heal|blood|pain|fever/i, ['Healer']],
  [/light|lamp|candle|wax/i, ['Chandler']],
];
/** Only unlocked trades are chosen; the newest tier is favoured once it opens. */
export function occupationFor(text: string, tier: number, seed: number): string {
  const unlocked = OCCUPATION_TIERS.slice(0, tier + 1).flat() as string[];
  const cued = TRADE_CUES.filter(([re]) => re.test(text)).flatMap(([, trades]) => trades).filter(t => unlocked.includes(t));
  if (cued.length) return cued[seed % cued.length] ?? cued[0]!;
  const newest = OCCUPATION_TIERS[Math.min(tier, 2)] as readonly string[];
  const pool = seed % 3 ? newest : unlocked;
  return pool[(seed >>> 2) % pool.length] ?? 'Forager';
}

/** Each trade's jurisdiction becomes its ideology: what it fears losing is what it asks about. */
export const TRADE_QUESTIONS: Record<string, string[]> = {
  'beast milker': ['Who may milk a beast bred from the common herd?', 'Must milk be shared when a neighbour has hungry children?'],
  'fibre dresser': ['Who owns fibres shed on shared ground?', 'May a family keep its weaving method secret?'],
  'dog breeder': ['Who owns a new strain born from two households’ beasts?', 'Must an injured racing beast be retired?'],
  'dog race keeper': ['Who answers when a race injures a beast?', 'Who must witness the race before bets are paid?'],
  'casino keeper': ['Who judges a disputed gaming debt?', 'May a hungry household wager its last stores?'],
  'narcotics seller': ['Who answers for harm from a sleep-inducing plant?', 'May a common medicinal plant be sold only behind locked doors?'],
  'watch investigator': ['Can an accusation stand without a witness?', 'Who may inspect evidence held by the watch?'],
  archaeologist: ['Who owns a find buried beneath common ground?', 'Which layer tells the older account?'],
  'proto scientist': ['Must a finding hold under a repeated trial?', 'Who may check the instruments that define the measure?'],
  philosopher: ['What would overturn the reason for this rule?', 'Does the rule bind its maker as well?'],
  genealogist: ['Whose testimony establishes a forgotten parent?', 'Should an uncertain family origin be recorded as uncertain?'],
  mystic: ['Which part of a vision may another person test?', 'Who remembers the practice before it was sacred?'],
  'cult leader': ['May a member leave a sworn fellowship?', 'Who may challenge the founder’s account?'],
  'net mender': ['Who owns fish caught in another household’s waters?', 'Who repairs a net torn on a neighbour’s stakes?', 'Does a drowned man’s boat belong to his kin or to the crew who found it?'],
  fisher: ['Who may fish the inlet when its keeper has not returned?', 'Must the first catch of the season be shared or sold?', 'Who decides when the shoals are too thin to take?'],
  forager: ['Who may gather on ground no household has cleared?', 'Must a forager leave the last of a plant for the next season?', 'Who owns fruit that falls across a boundary?'],
  'well digger': ['Who may draw from a well dug on common ground?', 'If a new well dries an old one, who owes the debt?', 'Who must keep the water clean when everyone drinks?'],
  woodcutter: ['Who owns the timber from a dead neighbour’s grove?', 'May a tree be felled that shelters someone else’s roof?', 'Who replants what the whole settlement has burned?'],
  'clay gatherer': ['Who owns the clay bank after the river moves it?', 'May a pit be dug where the dead are buried?', 'Who fills the holes that others leave behind?'],
  'charcoal burner': ['Whose wood may be burned for the common fire?', 'Who answers for smoke that sickens the neighbours?', 'Must the forge be fed before the hearths in winter?'],
  woodworker: ['Who owns the timber from a dead neighbour’s grove?', 'If a shared beam fails, is the maker or the household to blame?', 'Who may claim a door made for a house that was never built?'],
  mason: ['Which boundary stone is lawful when two have been set?', 'Who clears a fallen wall that served two households?', 'May stone be taken from a ruin that someone still mourns?'],
  potter: ['Who may use the kiln when the fuel was gathered by one?', 'Is a cracked vessel the potter’s fault or the user’s?', 'Who owns the mark pressed into shared clay?'],
  weaver: ['Who owns cloth woven from wool given in trade?', 'Must a burial shroud be made without payment?', 'Whose pattern may be copied, and whose is a family’s alone?'],
  tanner: ['Who may work hides near the drinking water?', 'Does the skin of a stray beast belong to the hunter or the herder?', 'Who bears the stench that one trade brings to all?'],
  baker: ['Must bread be baked for those who brought no grain?', 'Who eats first when the oven fails?', 'May a baker refuse a neighbour who has never repaid?'],
  'provision keeper': ['Who may draw from the granary during a famine?', 'Must the stores be opened to strangers in winter?', 'Who keeps the key when the keeper is ill?'],
  smith: ['Should iron become knives or spade-heads this season?', 'If a lent axe breaks, who owes the metal?', 'Who may command the forge in a time of fear?'],
  herder: ['Does a stray beast belong to the fence it broke or the meadow it grazed?', 'Who may drive a flock across sown ground?', 'Who pays for a lamb taken by wolves on common pasture?'],
  copyist: ['Which version of the account should be preserved?', 'May a debt be struck from the ledger if every witness is dead?', 'Who decides which names are copied into the new book?'],
  reeve: ['Who gave the keeper the right to decide for the neighbours?', 'Must a ruling stand if the one who made it has left?', 'Who may challenge a judgement without losing a place at the table?'],
  chronicler: ['Which year should be remembered as the founding?', 'Should a shameful season be written down or forgotten?', 'Whose account becomes the history when two disagree?'],
  'toll warden': ['Who may cross the bridge without paying?', 'Should a stranger pay more than a neighbour?', 'Where does the toll go when the road is not mended?'],
  healer: ['Must medicine gathered on common ground be given freely?', 'Who tends the sick when doing so risks the whole settlement?', 'May a healer refuse someone who has harmed another?'],
  miller: ['Whose grain is ground first when the stream runs low?', 'How much may the miller keep for the grinding?', 'Who owns the water that turns the wheel?'],
  chandler: ['Should a light be kept burning for someone who may never return?', 'Who pays for the lamps that guide strangers?', 'Must candles be given for the dead before the living?'],
  'harbour master': ['Who may moor in the sheltered berth during a storm?', 'Does salvage belong to the finder or the drowned?', 'Who decides when the boats may not go out?'],
  bailiff: ['Who may enter a house whose household has gone?', 'Must a seized tool be returned when its owner repents?', 'Who guards the guardians of the common store?'],
};

/** A question is an interpretation, not an established fact about its target. The asker's trade shapes it. */
export function makeQuestion(askerId: string, target: SocialTarget, citation: Citation, tick: number, occupation?: string): ResidentQuestion | null {
  const found = motifs(citation.text);
  if (!found.length) return null;
  const theme = found[hash(citation.text + tick) % found.length] ?? found[0];
  if (!theme) return null;
  const claims: Record<Motif, string[]> = {
    water: ['Who is allowed to draw water here when the basins run low?', 'Why should the first catch belong to the keeper rather than the fisher?', 'Who takes responsibility when the current carries a neighbour away?'],
    power: ['Who gave the keeper the right to decide for the neighbours?', 'Why must a promise made by one household bind the others?', 'Who may challenge a ruling without losing a place at the table?'],
    faith: ['Why is a light kept burning for someone who may never return?', 'Who decides which promises are sacred and which can be broken?', 'Must a stranger share the prayers before sharing the meal?'],
    memory: ['Who remembers the person whose tools are still being used?', 'Why is one account of the past repeated while another is kept quiet?', 'Who will keep the names of neighbours after their households are gone?'],
  };
  const claimFragment = citation.text.split(/[;:—]/)[0]?.trim().slice(0, 180) ?? citation.text.slice(0, 180);
  const trade = occupation ? TRADE_QUESTIONS[occupation.toLowerCase()] : undefined;
  const bank = trade ?? claims[theme];
  const concern = bank[hash(claimFragment + target.id) % bank.length] ?? bank[0] ?? '';
  const text = `${target.kind === 'building' ? `At ${target.name}` : `Concerning ${target.name}`}: ${concern}`;
  return { id: `question-${tick}`, askerId, targetId: target.id, targetResidentId: target.residentId,
    targetKind: target.kind, text, claimFragment, motifs: found, citation: { ...citation, note: text }, createdTick: tick };
}