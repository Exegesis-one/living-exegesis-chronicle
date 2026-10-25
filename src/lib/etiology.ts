// Genesis etiology: the founders of each community explain the natural phenomena of their own
// ground with two or three short tales, built from the founders' own cited passages. The tales
// then live: ledger events accrete as proofs, retellings between neighbours shift them (mimesis),
// the community's drifting text distorts their words, and doubters split off rival versions.
// Pure and derived on demand — nothing is saved, so old books load unchanged.
import { hash } from './library';
import type { AmnesiacState, CharacterCard, Citation, Community } from './amnesiac';
import { groundOf, capacitiesOf } from './niche';
import { textOf } from './community-text';

export interface Phenomenon { key: string; cue: RegExp; what: string; verb: string; question: RegExp; domain: string }
export const PHENOMENA: Phenomenon[] = [
  { key: 'tide', cue: /coast|shore|bay|estuar|marsh|sea|salt/i, what: 'the tide', verb: 'rises and falls twice a day', question: /\btides?\b|\bsea\b|\bsurge/, domain: 'water' },
  { key: 'flood', cue: /river|stream|ford|fen|bottom/i, what: 'the river flood', verb: 'breaks its banks in the wet months', question: /\bfloods?\b|\briver\b|\bbanks?\b/, domain: 'water' },
  { key: 'frost', cue: /moor|mountain|crag|fell|pine|high/i, what: 'the frost', verb: 'comes down from the high ground and kills the late shoots', question: /\bfrost\b|\bcold\b|\bwinter\b|\bsnow\b/, domain: 'food' },
  { key: 'dunes', cue: /dune|sand|heath|down|steppe/i, what: 'the walking dunes', verb: 'creep over the roads', question: /\bdunes?\b|\bsand\b/, domain: 'land' },
  { key: 'sinkhole', cue: /chalk|cave|hollow|lime|stone/i, what: 'the sinking ground', verb: 'opens without warning', question: /\bsink|\bhollow\b|\bground opens|\bcave/, domain: 'land' },
  { key: 'spring', cue: /spring|well|brook|wet|meadow/i, what: 'the spring', verb: 'runs sweet in a dry year', question: /\bsprings?\b|\bwells?\b|\bwater\b/, domain: 'water' },
  { key: 'blight', cue: /field|grain|meadow|plain|farm|pasture/i, what: 'the blight', verb: 'blackens the grain in some years and not others', question: /\bblight\b|\bgrain\b|\bcrops?\b|\bharvest\b/, domain: 'food' },
  { key: 'birds', cue: /starling|bird|crow|gull|rook|wood|copse/i, what: 'the great flocks', verb: 'wheel over the roofs at dusk', question: /\bbirds?\b|\bflocks?\b|\bstarlings?\b|\bcrows?\b/, domain: 'care' },
  { key: 'storm', cue: /hill|ridge|open|plain|moor|tor/i, what: 'the lightning', verb: 'strikes the same tree again and again', question: /\blightning\b|\bthunder\b|\bstorms?\b/, domain: 'land' },
  { key: 'fog', cue: /fen|marsh|river|mere|bog/i, what: 'the fog', verb: 'swallows the lowland at first light', question: /\bfog\b|\bmist\b/, domain: 'water' },
  { key: 'wind', cue: /.*/, what: 'the wind', verb: 'turns against us at harvest', question: /\bwinds?\b|\bgales?\b/, domain: 'food' },
  { key: 'night', cue: /.*/, what: 'the night', verb: 'grows long in the cold half of the year', question: /\bnights?\b|\bdark(ness)?\b|\bsun\b|\bdays?\b|\bseasons?\b/, domain: 'care' },
];

export interface Recension { year: number; kind: 'genesis' | 'accretion' | 'retelling' | 'drift' | 'schism'; text: string; byId?: string | undefined; cause: string }
export interface Tale {
  id: string; communityId: string; phenomenon: Phenomenon; agent: string; tellerId: string;
  telling: string; command: string; citation: Citation; year: number;
}
export interface LivingTale extends Tale { current: string; versions: Recension[]; rivals: Recension[] }

const STOP = new Set('which there their these those would could should shall about upon every other being where while whose great little after before under again never always still though thing things often seven three almost rather above below within without among along'.split(' '));
const nameOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'a founder' : 'a founder';
const tradeOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? '' : '';
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const nowYear = (s: AmnesiacState) => (s.world?.events ?? []).reduce((n, e) => Math.max(n, e.year), 0);

/** The founders' source nouns become the agents of the tales: the cited passage speaks the cause. */
function agentFrom(text: string, seed: number): string {
  const nouns = (text.toLowerCase().match(/[a-z]{5,}/g) ?? []).filter(w => !STOP.has(w) && !/ing$|ly$|ed$/.test(w));
  const noun = nouns[seed % Math.max(1, nouns.length)] ?? 'sleeper';
  const epithet = ['Great', 'Old', 'Drowned', 'Buried', 'Hungry', 'Patient', 'Blind', 'Grey'][(seed >>> 4) % 8]!;
  return `the ${epithet} ${cap(noun)}`;
}

const SHAPES = [
  (a: string, p: Phenomenon) => `${cap(p.what)} ${p.verb} because ${a} lies under the ground and breathes; when it breathes in, the world draws back, and when it breathes out, the world is pressed upon.`,
  (a: string, p: Phenomenon) => `${cap(p.what)} ${p.verb} because ${a} once owed a debt to the first households and still walks the land looking for the one it owes.`,
  (a: string, p: Phenomenon) => `${cap(p.what)} ${p.verb} because ${a} was wounded when the world was made, and ${p.what} is its old wound opening and closing.`,
  (a: string, p: Phenomenon) => `${cap(p.what)} ${p.verb} because ${a} keeps a count of every promise broken here, and ${p.what} is how it settles the count.`,
  (a: string, p: Phenomenon) => `${cap(p.what)} ${p.verb} because ${a} sleeps, and ${p.what} is the turning of its dream.`,
];
const COMMANDS = ['so nothing is taken from it between its breaths', 'so a share is left at the threshold for it', 'so no promise is made where it can hear', 'so the eldest keeps its count and the young keep quiet', 'so the work stops when it stirs'];

/** Two or three tales per community, told by its founders at genesis. */
export function genesisTales(s: AmnesiacState, g: Community): Tale[] {
  const ground = groundOf(s, g);
  const folk = g.residents.map(id => s.characters.find(c => c.id === id)).filter((c): c is CharacterCard => !!c);
  const founders = folk.filter(c => !c.kin?.parents?.length);
  const tellers = founders.length ? founders : folk;
  if (!tellers.length) return [];
  const h = hash(`etiology:${g.id}`) >>> 0;
  const local = PHENOMENA.filter(p => p.key !== 'wind' && p.key !== 'night' && p.cue.test(ground));
  const pool = [...local, PHENOMENA.find(p => p.key === 'wind')!, PHENOMENA.find(p => p.key === 'night')!];
  const count = 2 + (h % 2);
  const chosen: Phenomenon[] = [];
  for (let i = 0; chosen.length < count && i < pool.length * 2; i++) {
    const p = pool[(h + i) % pool.length]!;
    if (!chosen.includes(p)) chosen.push(p);
  }
  const founded = Math.max(0, nowYear(s) - 60);
  return chosen.map((p, i) => {
    const teller = tellers[(h + i) % tellers.length]!;
    const cite = teller.memory?.citation ?? teller.entries[0]!.citation;
    const seed = hash(`${g.id}:${p.key}:${teller.id}`) >>> 0;
    const agent = agentFrom(`${cite.text} ${teller.reading?.finalOutput.keywords.join(' ') ?? ''}`, seed);
    const telling = SHAPES[seed % SHAPES.length]!(agent, p);
    return { id: `${g.id}:tale:${p.key}`, communityId: g.id, phenomenon: p, agent, tellerId: teller.id, telling, command: `We keep it ${COMMANDS[(seed >>> 6) % COMMANDS.length]}.`, citation: cite, year: founded };
  });
}

const KIND_FOR: Record<string, RegExp> = { water: /flood|wreck|death/, food: /blight|harvest|raid/, land: /flood|ruling|dispute|repurpose/, care: /death|birth|omen|marriage/ };
const cache = new Map<string, LivingTale[]>();

/** The tale as it lives now: accretions from the ledger, retellings, textual drift and schisms. */
export function livingTales(s: AmnesiacState, g: Community): LivingTale[] {
  const key = `${g.id}:${(s.world?.events ?? []).length}:${g.residents.length}:${textOf(g).lastMutatedTick}`;
  const hit = cache.get(key); if (hit) return hit;
  const events = (s.world?.events ?? []).filter(e => e.settlementId === g.id || (!e.settlementId && e.kind !== 'founding'));
  const layer = textOf(g).passages.flatMap(p => p.semanticLayer);
  const folk = g.residents.map(id => s.characters.find(c => c.id === id)).filter((c): c is CharacterCard => !!c);
  const out = genesisTales(s, g).map(t => {
    const versions: Recension[] = [{ year: t.year, kind: 'genesis', text: `${t.telling} ${t.command}`, byId: t.tellerId, cause: `first told by ${nameOf(s.characters.find(c => c.id === t.tellerId))}` }];
    let current = t.telling, command = t.command;
    // Accretion: real ledger events of the right kind become proofs inside the tale.
    events.filter(e => (KIND_FOR[t.phenomenon.domain] ?? /death/).test(e.kind)).slice(0, 3).forEach(e => {
      const clause = ` In year ${e.year}, when ${e.text.replace(/^./, x => x.toLowerCase()).replace(/\.$/, '')}, the elders said ${t.agent} had stirred.`;
      current += clause;
      versions.push({ year: e.year, kind: 'accretion', text: clause.trim(), byId: e.witnesses?.[0], cause: `the ledger: ${e.kind}` });
    });
    // Mimesis: a retelling by someone of a different trade bends the agent toward their own work.
    const reteller = folk.filter(c => c.id !== t.tellerId && (c.bonds?.[t.tellerId] ?? 0) > 0)[0] ?? folk.find(c => c.id !== t.tellerId);
    if (reteller && tradeOf(reteller)) {
      const trade = tradeOf(reteller);
      const changed = `Some say ${t.agent} is the ${trade}'s spirit, and ${t.phenomenon.what} answers to the ${trade}'s work.`;
      current += ` ${changed}`;
      versions.push({ year: t.year + 10 + (hash(reteller.id) % 20), kind: 'retelling', text: changed, byId: reteller.id, cause: `retold by ${nameOf(reteller)}, a ${trade}` });
    }
    // Drift: the community's diverged words replace the tale's words.
    for (const e of layer) {
      const re = new RegExp(`\\b${e.word}\\b`, 'i');
      if (re.test(current) && e.localDenotation !== e.sourceDenotation) {
        current = current.replace(re, e.localDenotation);
        versions.push({ year: e.divergedAt, kind: 'drift', text: `"${e.word}" is now heard as "${e.localDenotation}"`, cause: 'the community text drifted' });
      }
    }
    if (/\bcount\b/.test(current) && (g.resentment ?? 0) >= 6) { command = 'We keep it so the rich settle the count first.'; versions.push({ year: nowYear(s), kind: 'drift', text: command, cause: 'resentment bent the command' }); }
    // Schism: a cunning, unscrupulous neighbour tells the rival version.
    const doubter = folk.find(c => { const k = capacitiesOf(c); return k.cunning >= 1 && k.scruple <= 0 && c.id !== t.tellerId; });
    const rivals: Recension[] = doubter ? [{ year: nowYear(s) - (hash(doubter.id) % 15), kind: 'schism', byId: doubter.id, cause: `${nameOf(doubter)} doubts it`, text: `${cap(t.phenomenon.what)} ${t.phenomenon.verb} by itself; ${t.agent} is a story the keepers tell so that the share left at the threshold comes to them.` }] : [];
    versions.sort((a, b) => a.year - b.year);
    return { ...t, current: `${current} ${command}`, versions, rivals };
  });
  if (cache.size > 200) cache.clear();
  cache.set(key, out);
  return out;
}

/** The tale a question about nature is asking after, if any. */
export function taleFor(s: AmnesiacState, g: Community | undefined, question: string): LivingTale | undefined {
  if (!g) return undefined;
  const q = question.toLowerCase();
  const tales = livingTales(s, g);
  return tales.find(t => t.phenomenon.question.test(q)) ?? (/\bwhy (do|does|is|are)\b/.test(q) && /\b(world|nature|land|weather|sky|things)\b/.test(q) ? tales[0] : undefined);
}
