// Compositional trades: a way of living exists only as [a lineage that actually lives in reach] ×
// [a physical operation its mechanical regime affords] × [the use the lineage already serves].
// The operation's agent/process nouns are not typed for flavour: they're real words attested in the
// six source texts (src/lib/corpus/books.json), kept only when their onset consonant's manner of
// articulation matches the regime's own acoustic signature (materials-science.ts). No resource in
// reach → no trade; no attested word of the right manner → no trade either (honest failure, not a
// repaired placeholder). Tool/workplace stay a small closed chaîne-opératoire lookup — a citable fact
// about what a physical operation requires, not an open vocabulary choice. Pure and deterministic.
import { cite as citeOf, getBook, getParagraph, hash } from './library';
import type { Material } from './livelihood';
import { MANNER_FOR_BEHAVIOR, onsetMannerOf, type MechanicalRegime } from './materials-science';
import corpus from './corpus/books.json';

const STOPWORDS = /^(the|and|that|with|from|have|were|they|them|than|then|but|this|these|those|which|their|would|could|should|about|other|being|every|where|after|before|while|shall|there|who|what|when|not|for|his|her|its|our|your|will|may|can|all|one|two|yea|thou|thy|thee|unto|upon)$/;
/** Already-inflected words are excluded, not respelled: suffixing our own -er/-ing onto a word that's
 *  already a gerund or past tense (e.g. "resides" -> "residesing") would be a second, colliding
 *  inflection layered onto a real word rather than a clean root, so such words are left out of the stem
 *  pool entirely instead of being patched. */
const INFLECTED = /(ing|ed)$/;

/** Every distinct content word (3+ letters) across the real source texts, mapped to the exact sentence
 *  it was first found in (book order, then paragraph order, then sentence order — deterministic). This
 *  is what lets a composed trade's name cite a real, openable line rather than just a book title: the
 *  word that licensed the trade is also the word a player can click through to see in context. */
const WORD_CITE = new Map<string, { cite: string; text: string }>();
for (const b of corpus) {
  const book = getBook(b.id);
  b.paragraphs.forEach((_, flatIdx) => {
    const page = Math.floor(flatIdx / 4) + 1, paragraph = flatIdx % 4 + 1;
    getParagraph(book, page, paragraph).forEach((text, sIdx) => {
      const sentence = sIdx + 1;
      for (const w of text.toLowerCase().match(/[a-z]{3,}/g) ?? []) {
        if (!WORD_CITE.has(w)) WORD_CITE.set(w, { cite: citeOf({ book, page, paragraph, sentence }), text });
      }
    });
  });
}

/** Decided once from the corpus itself rather than per-resource — so a saved trade name stays
 *  recoverable by `parseComposedTrade` without needing the originating resource (no `sourceId` survives
 *  a save; see src/lib/AGENTS.md). */
const CORPUS_WORDS: string[] = [...WORD_CITE.keys()].filter(w => !STOPWORDS.test(w) && !INFLECTED.test(w)).sort();

/** Regimes in a fixed order. Fluid and viscous share the 'liquid' manner (both are flow mechanics,
 *  differing only in shear resistance — see materials-science.ts), so their corpus word pools are
 *  identical and a surface word can't be told apart between the two on reload: `fluid` is listed first
 *  and wins that tie in `AGENTS` below. That tie is harmless, not just tolerated — `AFFORDANCE` and
 *  `COMPOSED_FIT` (niche.ts) both give fluid and viscous the same values on purpose, so recovering
 *  "fluid" instead of "viscous" changes no visible building, tool, or capacity fit. */
const REGIMES: MechanicalRegime[] = ['brittle', 'granular', 'fibrous', 'plastic', 'fluid', 'viscous'];

/** Real corpus words whose onset manner matches each regime's acoustic signature — computed once. */
const MANNER_WORDS: Record<MechanicalRegime, string[]> = (() => {
  const out = { brittle: [], granular: [], fibrous: [], plastic: [], fluid: [], viscous: [] } as Record<MechanicalRegime, string[]>;
  for (const w of CORPUS_WORDS) { const m = onsetMannerOf(w); for (const r of REGIMES) if (MANNER_FOR_BEHAVIOR[r] === m) out[r].push(w); }
  return out;
})();

/** Agentive/participial suffixing by the two English spelling rules the old hand-typed nouns already
 *  followed: drop a silent trailing e (smoke -> smoker), and double a final consonant only after a
 *  single short vowel letter, never after a vowel digraph (strip -> stripper, skim -> skimmer; but
 *  knead -> kneader, not kneadder; render -> renderer, not rendererer). */
function suffixed(word: string, suffix: 'er' | 'ing'): string {
  if (/[^aeiouy]e$/i.test(word)) return word.slice(0, -1) + suffix;
  if (/(^|[^aeiouy])[aeiou][bcdfgklmnprtvz]$/i.test(word)) return word + word.slice(-1) + suffix;
  return word + suffix;
}

/** Tool and workplace per regime: a closed, citable chaîne-opératoire affordance table, not an open
 *  vocabulary choice. Kept from the old OPERATIONS table's tool/place columns verbatim, except fluid
 *  and viscous now share one combined list (see the REGIMES comment above and niche.ts's `LIQUID_FIT`):
 *  since their word pools are identical, giving them separate tables would mean the SAME stem produces
 *  a different building depending on which of the two indistinguishable regimes got recovered on
 *  reload — a real, visible inconsistency, not just a label mismatch. Sharing the list removes that. */
const LIQUID_AFFORDANCE: [tool: string, place: string][] = [
  ['rendering pot and skimming ladle', 'rendering hearth'], ['smoke racks and slow-fire pit', 'smokehouse'],
  ['plunge churn and settling pans', 'churning room'], ['shallow pans and horn skimmer', 'cool room'],
];
const AFFORDANCE: Record<MechanicalRegime, [tool: string, place: string][]> = {
  brittle: [['anvil stone and hammerstone', 'cracking floor'], ['antler billet and pressure flaker', 'knapping floor']],
  granular: [['jointed flail and winnowing tray', 'threshing floor'], ['saddle quern and rubbing stone', 'quern house']],
  fibrous: [['bone stripping comb and soaking trough', 'retting pond'], ['drop spindle and twining board', 'twining shed']],
  plastic: [['kneading board and wetting bowl', 'kneading yard'], ['wooden moulds and smoothing paddle', 'moulding shed']],
  viscous: LIQUID_AFFORDANCE, fluid: LIQUID_AFFORDANCE,
};
/** The tool/place variant is a function of the chosen word, not a separate dice roll: this keeps
 *  `composeTrade` and the `AGENTS` reverse map (used by `parseComposedTrade`) in exact lockstep without
 *  needing to save which variant was picked. */
function affordanceOf(regime: MechanicalRegime, stem: string): [tool: string, place: string] {
  const variants = AFFORDANCE[regime];
  return variants[(hash(`aff#${stem}`) >>> 0) % variants.length]!;
}

interface Op { regime: MechanicalRegime; stem: string; process: string; tool: string; place: string; citation: { cite: string; text: string } }
/** Reverse lookup from an agent-suffixed surface word back to the work it names — built once from the
 *  same real corpus words `composeTrade` draws from, so a saved trade name needs no catalogue entry.
 *  Two distinct real corpus words occasionally suffix to the identical surface form (e.g. "lock" and
 *  "locke" both -> "locker"; "laps" and "lapse" both -> "lapser") beyond the deliberate fluid/viscous
 *  tie above — a small, known extension of the same accepted imprecision (first one registered in
 *  REGIMES/alphabetical order wins the slot). It only affects regime/kit/building recovered from a bare
 *  name with no `sourceId` (the existing lossy-reload path in src/lib/AGENTS.md), never the citation a
 *  player actually sees: `composeTrade` and `composedTradeCitation` always save the real quote for the
 *  word actually used, at creation time, so the displayed source line is never affected by this tie. */
const AGENTS = new Map<string, Op>();
for (const regime of REGIMES) {
  for (const stem of MANNER_WORDS[regime]) {
    const agent = suffixed(stem, 'er');
    if (AGENTS.has(agent)) continue; // first regime in REGIMES order keeps a colliding surface word
    const [tool, place] = affordanceOf(regime, stem);
    AGENTS.set(agent, { regime, stem, process: suffixed(stem, 'ing'), tool, place, citation: WORD_CITE.get(stem)! });
  }
}

export interface LocalResource { id: string; name: string; value: string; kind: string; regime?: MechanicalRegime | undefined }
export interface ComposedTrade { trade: string; sourceId: string; regime: MechanicalRegime; gathers: Material[]; kit: string; building: string; detail: string; citation: { cite: string; text: string } }

/** What the worked matter becomes, read from the regime and the use the lineage already serves. */
function gathersOf(regime: MechanicalRegime, value: string, kind: string): Material[] {
  if (value === 'timber') return ['timber'];
  if (value === 'fibre') return ['fleece'];
  if (value === 'pigment') return ['herbs'];
  if (value === 'milk' || regime === 'granular') return ['grain'];
  if (regime === 'viscous') return kind === 'fauna' ? ['meat'] : ['herbs'];
  if (regime === 'fibrous') return kind === 'fauna' ? ['pelt'] : ['herbs'];
  return kind === 'fauna' ? ['meat'] : ['herbs'];
}

/** Uses that open composed work. Racing and narcotics stay with their socially gated trades. */
const WORKABLE = new Set(['food', 'fibre', 'timber', 'milk', 'pigment']);

export function composeTrade(r: LocalResource): ComposedTrade | undefined {
  if (!r.regime || !WORKABLE.has(r.value)) return undefined;
  const words = MANNER_WORDS[r.regime];
  if (!words.length) return undefined; // honest failure: no attested word of the required manner
  const stem = words[(hash(`op#${r.id}`) >>> 0) % words.length]!;
  const [tool, place] = affordanceOf(r.regime, stem);
  const species = r.name.trim().split(/\s+/).map(w => w[0]!.toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  return {
    trade: `${species} ${suffixed(stem, 'er')}`, sourceId: r.id, regime: r.regime, gathers: gathersOf(r.regime, r.value, r.kind),
    kit: tool, building: `${r.name.toLowerCase()} ${place}`, detail: `with ${r.name.toLowerCase()} laid out for ${suffixed(stem, 'ing')}`,
    citation: WORD_CITE.get(stem)!,
  };
}

/** Every trade the lineages in reach afford; unique by name, ordered for determinism. */
export function composeTrades(resources: LocalResource[] | undefined): ComposedTrade[] {
  const out = new Map<string, ComposedTrade>();
  for (const r of resources ?? []) { const t = composeTrade(r); if (t && !out.has(t.trade.toLowerCase())) out.set(t.trade.toLowerCase(), t); }
  return [...out.values()].sort((a, b) => a.trade.localeCompare(b.trade));
}

/** Recover a saved composed trade's work from its own name (no world needed), or undefined. */
export function parseComposedTrade(trade: string): Omit<ComposedTrade, 'sourceId'> | undefined {
  const words = trade.trim().split(/\s+/); if (words.length < 2) return undefined;
  const hit = AGENTS.get(words[words.length - 1]!.toLowerCase()); if (!hit) return undefined;
  const species = words.slice(0, -1).join(' ').toLowerCase();
  return { trade, regime: hit.regime, gathers: gathersOf(hit.regime, 'food', 'flora'), kit: hit.tool, building: `${species} ${hit.place}`, detail: `with ${species} laid out for ${hit.process}`, citation: hit.citation };
}

/** A parallel local word for an already-composed trade: drawn from the same real corpus pool and
 *  manner class as the trade's own agent noun, but via an independent seed, so it usually differs from
 *  the trade's own name. Fixes `lexicon.ts`'s "one shared local term per trade": previously that term
 *  was just the trade's own name split into characters and rejoined (vacuous — "X" names X). Undefined
 *  for a non-composed (authored/civic) trade: honest failure, not a fabricated word for a trade with no
 *  real regime to draw one from. */
export function lexiconWordFor(trade: string, seed: string): string | undefined {
  const hit = parseComposedTrade(trade);
  if (!hit) return undefined;
  const words = MANNER_WORDS[hit.regime];
  if (!words.length) return undefined;
  return words[(hash(`lex#${seed}`) >>> 0) % words.length]!;
}

/** A composed trade's own citation, for the Occupation entry that names it: the real sentence whose
 *  word licensed the trade, not the resident's unrelated founding reading. `baseNote` is kept as the
 *  entry's leading sentence; the quoted source line is appended so the citation stays genuinely
 *  resolution-matched (an openable real line, not generated flavor) rather than decorative. Returns
 *  undefined for a non-composed trade, so call sites fall back to their existing citation untouched. */
export function composedTradeCitation(trade: string, baseNote: string): { cite: string; text: string; note: string } | undefined {
  const hit = parseComposedTrade(trade);
  if (!hit) return undefined;
  const title = hit.citation.cite.split(' — ')[0];
  return { cite: hit.citation.cite, text: hit.citation.text, note: `${baseNote} Named from a real line of ${title}: "${hit.citation.text}"` };
}
