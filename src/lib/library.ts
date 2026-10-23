// The Library Engine: a deterministic, procedurally generated library of 10,000 books.
// Every book, page, paragraph and sentence is derived from a seed, so the same
// citation always yields the same text.

export const GENRES = [
  "fantasy", "mythology", "history", "detective fiction", "philosophy",
  "science", "religion", "poetry", "travel writing", "folklore",
] as const;
export type Genre = (typeof GENRES)[number];

export const BOOKS_PER_GENRE = 1000;
export const TOTAL_BOOKS = GENRES.length * BOOKS_PER_GENRE;
export const PAGES_PER_BOOK = 400;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const pick = <T,>(r: () => number, a: readonly T[]) => a[Math.floor(r() * a.length)] as T;

const BANK: Record<Genre, { n: string[]; a: string[]; v: string[]; t: string[] }> = {
  fantasy: {
    n: ["the drowned crown", "a lantern-bearer", "the ninth gate", "a wyrm of salt", "the glass orchard", "an exiled heir", "the hollow knight", "a blade without a name", "the ash tower", "the moon-well"],
    a: ["ancient", "shattered", "silver", "forbidden", "weeping", "unbroken", "nameless"],
    v: ["guarded", "devoured", "remembered", "betrayed", "summoned", "sealed away", "dreamed of"],
    t: ["Beneath {a} stones, {n} {v} {n2}.", "No one had {v} {n} since the {a} winter.", "They said {n} would return when {n2} was {v}.", "And so {n}, {a} and alone, {v} {n2}."],
  },
  mythology: {
    n: ["the first fisherman", "a god of ink", "the serpent of tides", "the mother of statues", "the blind sun", "a thousand-armed crane", "the river that speaks", "the sleeping mountain"],
    a: ["primordial", "black", "eternal", "twice-born", "forgotten", "jealous"],
    v: ["carved", "swallowed", "wed", "cursed", "unmade", "wept over"],
    t: ["In the beginning, {n} {v} {n2} out of {a} silence.", "When {n} {v} {n2}, the {a} waters rose.", "Every god remembers how {n} was {v}.", "{n} is {a}; that is why the people fear {n2}."],
  },
  history: {
    n: ["the Ministry of Tides", "a provincial magistrate", "the guild charter", "the third rebellion", "a merchant fleet", "the census of shadows", "the cliff-wall treaty", "an unnamed archivist"],
    a: ["disputed", "official", "suppressed", "lost", "revised", "burned"],
    v: ["ratified", "erased", "recorded", "taxed", "rebuilt", "abolished"],
    t: ["In the {a} year, {n} {v} {n2}.", "Records show {n} was {v}, though {n2} denied it.", "The {a} ledger notes that {n} {v} {n2}.", "Historians still argue whether {n} {v} {n2}."],
  },
  "detective fiction": {
    n: ["the missing man", "a black stain", "the locked room", "the widow's alibi", "a forged letter", "the fishmonger's knife", "an inspector in a mask", "the last tram"],
    a: ["wet", "unexplained", "careful", "contradictory", "crooked", "too-perfect"],
    v: ["concealed", "noticed", "planted", "overlooked", "confessed to", "followed"],
    t: ["Nobody {v} {n} until {n2} spoke.", "The {a} detail was this: {n} had {v} {n2}.", "{n} {v} {n2} — or wanted us to think so.", "It was always {a}, the way {n} {v} {n2}."],
  },
  philosophy: {
    n: ["the reader", "meaning", "the text", "a mask", "the self", "memory", "the interpreter", "truth"],
    a: ["contingent", "infinite", "unstable", "necessary", "hidden", "plural"],
    v: ["constitutes", "precedes", "dissolves", "authors", "contradicts", "reflects"],
    t: ["Perhaps {n} merely {v} {n2}.", "If {n} is {a}, then {n2} cannot be known.", "Every {a} reading {v} {n2}.", "We do not discover {n}; {n} {v} {n2}."],
  },
  science: {
    n: ["the tide-engine", "a pigment", "black water", "the lens", "a mineral vein", "the specimen", "luminous fungus", "the pressure chamber"],
    a: ["anomalous", "measured", "reactive", "inert", "self-replicating", "calcified"],
    v: ["absorbs", "petrifies", "reflects", "propagates through", "corrodes", "encodes"],
    t: ["Under examination, {n} {v} {n2}.", "The {a} sample suggests {n} {v} {n2}.", "Observe: {n} {v} {n2} at low tide.", "Our hypothesis: {n} is {a} and {v} {n2}."],
  },
  religion: {
    n: ["the faithful", "the stain-saint", "an unlit shrine", "the god beneath", "a pilgrim", "the seven offerings", "the silent priest", "the holy tunnel"],
    a: ["unworthy", "sanctified", "heretical", "devout", "unspoken", "secret"],
    v: ["worship", "abandon", "bless", "sacrifice to", "confess before", "await"],
    t: ["Blessed are those who {v} {n}.", "The {a} shall {v} {n2} in the last hour.", "{n} {v} {n2}, and the stone answered.", "Do not {v} {n}; it is {a}."],
  },
  poetry: {
    n: ["the heron", "fog", "a paper lantern", "black water", "my father's coat", "the stone face", "plum blossoms", "the empty boat"],
    a: ["cold", "drifting", "quiet", "dark", "broken", "pale"],
    v: ["forgets", "carries", "drowns", "whispers to", "becomes", "outlives"],
    t: ["{a} {n} / {v} {n2} / and I am gone.", "{n} {v} {n2} — {a}, so {a}.", "Under the {a} moon, {n} {v} {n2}.", "Who {v} {n}? Only {n2}."],
  },
  "travel writing": {
    n: ["the cliff stairs", "a harbour market", "the rooftop gardens", "the fog bridge", "a tea-house of masks", "the eastern road", "the salt flats", "the statue quarter"],
    a: ["crowded", "vertiginous", "quiet", "fragrant", "crumbling", "hidden"],
    v: ["leads to", "overlooks", "hides", "opens onto", "smells of", "ends at"],
    t: ["From the inn, {n} {v} {n2}.", "Travelers say {n} is {a} at dusk.", "I found that {n} {v} {n2}, as the guide had warned.", "Take care: {n} {v} {n2}."],
  },
  folklore: {
    n: ["the stone grandmother", "a fox in a magistrate's robe", "the drowned bell", "the tunnel child", "a fisherman's wife", "the ink-ghost", "the faceless lantern", "the tide-oni"],
    a: ["clever", "hungry", "sorrowful", "cunning", "patient", "wicked"],
    v: ["tricked", "married", "swallowed", "outwitted", "followed", "turned to stone"],
    t: ["Long ago, {n} {v} {n2}.", "Grandmothers warn that {n} {v} {n2}.", "If you meet {n}, never let {n2} be {v}.", "The {a} {n} {v} {n2} and laughed."],
  },
};

const TITLE_A = ["Book of", "Annals of", "Treatise on", "Songs of", "Chronicle of", "Notes on", "Testament of", "Gazetteer of", "Riddles of", "Commentary upon"];
const TITLE_B = ["Black Water", "the Ninth Gate", "Stone Voices", "Lost Fathers", "the Veins", "Salt and Ink", "Masks", "the Drowned God", "Fog", "the Cliff City", "Forgotten Names", "the Tide Ministry", "Herons", "the Hollow Moon"];
const AUTHORS = ["Ishaya Morn", "Kiro Venn", "Tamsin Okoro", "the Anonymous Monk", "Hel Varadi", "Sumi Arata", "Old Pell", "R. Calloway", "Nari Teshigawa", "an unknown hand", "Odile Fane", "Master Ubarai"];

export interface Book { id: number; title: string; author: string; genre: Genre; year: number }
export interface Passage { book: Book; page: number; paragraph: number; sentence: number; text: string; cite: string }

export function getBook(id: number): Book {
  const i = ((id % TOTAL_BOOKS) + TOTAL_BOOKS) % TOTAL_BOOKS;
  const genre = GENRES[Math.floor(i / BOOKS_PER_GENRE)] as Genre;
  const r = rng(i * 7919 + 13);
  return {
    id: i, genre,
    title: `${pick(r, TITLE_A)} ${pick(r, TITLE_B)}${r() > 0.6 ? `, Vol. ${1 + Math.floor(r() * 9)}` : ""}`,
    author: pick(r, AUTHORS),
    year: Math.floor(r() * 1400) + 200,
  };
}

export function getSentence(book: Book, page: number, paragraph: number, sentence: number): string {
  const b = BANK[book.genre];
  const r = rng(book.id * 1000003 + page * 9973 + paragraph * 101 + sentence);
  const n = pick(r, b.n);
  let n2 = pick(r, b.n);
  if (n2 === n) n2 = b.n[(b.n.indexOf(n) + 1) % b.n.length] as string;
  const s = pick(r, b.t).replace(/\{n\}/g, n).replace("{n2}", n2).replace(/\{a\}/g, () => pick(r, b.a)).replace(/\{v\}/g, () => pick(r, b.v));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function cite(p: Omit<Passage, "text" | "cite">) {
  return `${p.book.title} — ${p.book.author} · p.${p.page} ¶${p.paragraph} s.${p.sentence}`;
}

/** Book → Page → Paragraph → Sentence. */
export function drawPassage(seed: number, genre?: Genre): Passage {
  const r = rng(seed);
  const g = genre ?? pick(r, GENRES);
  const book = getBook(GENRES.indexOf(g) * BOOKS_PER_GENRE + Math.floor(r() * BOOKS_PER_GENRE));
  const page = 1 + Math.floor(r() * PAGES_PER_BOOK);
  const paragraph = 1 + Math.floor(r() * 6);
  const sentence = 1 + Math.floor(r() * 5);
  const base = { book, page, paragraph, sentence };
  return { ...base, text: getSentence(book, page, paragraph, sentence), cite: cite(base) };
}

export function drawPassages(count: number, seed = Date.now()): Passage[] {
  return Array.from({ length: count }, (_, i) => drawPassage(seed + i * 104729));
}
