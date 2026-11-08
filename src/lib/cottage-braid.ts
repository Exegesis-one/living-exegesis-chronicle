/**
 * The Cottage Experiment — one braid, one morning.
 * Pure, browser-safe. The braid is the hidden truth; the player only ever sees
 * anomalies (Scholar's own sensory words) and testimony. Strain = number of
 * independent mysteries the player is still carrying.
 */

export type Layer = 'substrate' | 'labor' | 'object' | 'institution' | 'kin' | 'concern' | 'utterance';

export interface BraidNode { id: string; layer: Layer; note: string; causes: string[] }

/** The single canonical braid, substrate → utterance. `causes` point downward. */
export const BRAID: readonly BraidNode[] = [
  { id: 'silt', layer: 'substrate', note: 'Heavy cohesive silt settles in the channels each autumn.', causes: [] },
  { id: 'clearance', layer: 'labor', note: 'Two-person mud clearance before the high water.', causes: ['silt'] },
  { id: 'dorken', layer: 'object', note: 'Dual-grip curved blade for lifting dense mud.', causes: ['clearance'] },
  { id: 'sections', layer: 'institution', note: 'The bank is split into five sections, one per household; the reeve tallies them.', causes: ['clearance', 'dorken'] },
  { id: 'brother', layer: 'kin', note: 'The elder\'s brother died on section four in a breach year.', causes: ['sections'] },
  { id: 'bran-late', layer: 'concern', note: 'Bran is late with the spare pin; section four is short.', causes: ['sections', 'brother'] },
  { id: 'opening', layer: 'utterance', note: '"The soup already tastes of ditch."', causes: ['bran-late'] },
];

/** Every node walks down to substrate and up to an utterance. */
export function validateBraid(nodes: readonly BraidNode[] = BRAID): { ok: boolean; broken: string[] } {
  const byId = new Map(nodes.map(n => [n.id, n]));
  const reachesSubstrate = (id: string, seen = new Set<string>()): boolean => {
    const n = byId.get(id); if (!n || seen.has(id)) return false; seen.add(id);
    return n.layer === 'substrate' || n.causes.some(c => reachesSubstrate(c, seen));
  };
  const reachesSpeech = (id: string, seen = new Set<string>()): boolean => {
    const n = byId.get(id); if (!n || seen.has(id)) return false; seen.add(id);
    return n.layer === 'utterance' || nodes.filter(m => m.causes.includes(id)).some(m => reachesSpeech(m.id, seen));
  };
  const broken = nodes.filter(n => !reachesSubstrate(n.id) || !reachesSpeech(n.id)).map(n => n.id);
  return { ok: broken.length === 0, broken };
}

/* ---------- Anomalies: what the Scholar notices (no nouns from the braid) ---------- */

export interface Anomaly {
  id: string;
  title: string;      // Scholar's own shorthand, never a native name
  seen: string;       // the sensory note
  /** hidden facets used to judge correspondences; never shown */
  facets: string[];
}

export const ANOMALIES: Record<string, Anomaly> = {
  blade: { id: 'blade', title: 'Two-handled blade by the door', seen: 'Curved iron, thirty inches. Two ash grips on opposite sides of the shank. Grey clay dried hard in the inner curve.', facets: ['mud', 'labor', 'section'] },
  repair: { id: 'repair', title: 'Brass wire round a split', seen: 'Near the socket, an old crack bound with brazed brass wire. Kept rather than replaced.', facets: ['labor', 'scarce'] },
  pegs: { id: 'pegs', title: 'Five pegs above the door', seen: 'Five notched willow pegs driven into the lintel. The fourth is newer, paler wood.', facets: ['five', 'section', 'fourth'] },
  soup: { id: 'soup', title: 'Soup that tastes of ditch', seen: 'The old woman says the meal tastes of ditch water.', facets: ['water', 'mud'] },
  pin: { id: 'pin', title: '“Bran” and a spare pin', seen: 'Someone called Bran is late from “the lower ditch” with “the spare pin”.', facets: ['labor', 'fourth', 'late'] },
  muster: { id: 'muster', title: 'Everyone on the bank by midday', seen: 'The younger woman expects everyone “on the bank” by midday.', facets: ['labor', 'water', 'deadline'] },
  post: { id: 'post', title: 'Oak post with five cuts', seen: 'A squared oak post by the path. Five horizontal cuts, newer knife scratches beside the fourth. Clay stains the lower half.', facets: ['five', 'section', 'fourth', 'mud'] },
  bank: { id: 'bank', title: 'An earthen bank taller than a man', seen: 'Beyond a silver ditch, a long embankment. Figures on the crest drive a pole into it and mark a board.', facets: ['water', 'mud', 'labor', 'section'] },
  rod: { id: 'rod', title: 'Rod with rings of mud', seen: 'Ash pole cut at intervals, some darkened with charcoal. Mud clings in rings, not streaks — pushed in, pulled out.', facets: ['mud', 'section', 'measure'] },
  fourth: { id: 'fourth', title: '“Short the fourth section”', seen: 'The man with the rod: “Bran back yet? Then we\'re short the fourth section.”', facets: ['section', 'fourth', 'late'] },
  boy: { id: 'boy', title: 'A boy running with an iron pin', seen: 'Knee-deep in mud below the bank, a boy carries a long iron pin. He slips twice.', facets: ['late', 'fourth', 'labor', 'mud'] },
  tablet: { id: 'tablet', title: 'A mark on the wax tablet', seen: 'The man scratches a line on his tablet beside the fourth of five ruled rows, then presses the boy\'s pin into the post\'s staple.', facets: ['section', 'fourth', 'five', 'measure'] },
};

/** Facets strong enough to count as a shared pattern between two anomalies. */
const STRONG = new Set(['five', 'fourth', 'section', 'late', 'measure', 'scarce', 'deadline']);

export function correspondence(a: string, b: string): string[] {
  const A = ANOMALIES[a], B = ANOMALIES[b]; if (!A || !B) return [];
  const shared = A.facets.filter(f => B.facets.includes(f));
  // weak facets (mud, water, labor) only correspond in pairs
  const strong = shared.filter(f => STRONG.has(f));
  return strong.length ? strong : shared.length >= 2 ? shared : [];
}

const FACET_WORDS: Record<string, string> = {
  five: 'the same count of five', fourth: 'something singled out as the fourth', section: 'a divided, assigned length',
  late: 'lateness, someone owed', measure: 'measuring and marking', scarce: 'something too costly to replace',
  deadline: 'a fixed hour', mud: 'the same grey clay', water: 'the ditch water', labor: 'heavy shared work',
};
export const describeFacets = (fs: string[]) => fs.map(f => FACET_WORDS[f] ?? f).join('; ');

/* ---------- Workbench state ---------- */

export interface Link { a: string; b: string; shared: string[]; support: number }
export interface Workbench { seen: string[]; links: Link[]; reliefs: { at: number; from: number; to: number; why: string }[] }

export const emptyBench = (): Workbench => ({ seen: [], links: [], reliefs: [] });

/** Independent mysteries = connected components over noticed anomalies. */
export function strain(w: Workbench): number {
  const parent = new Map(w.seen.map(s => [s, s]));
  const find = (x: string): string => { const p = parent.get(x)!; return p === x ? x : find(p); };
  for (const l of w.links) if (parent.has(l.a) && parent.has(l.b)) parent.set(find(l.a), find(l.b));
  return new Set(w.seen.map(find)).size;
}

export function notice(w: Workbench, id: string): Workbench {
  return w.seen.includes(id) ? w : { ...w, seen: [...w.seen, id] };
}

export type LinkResult = { bench: Workbench; outcome: 'linked' | 'no-pattern' | 'already' };

export function link(w: Workbench, a: string, b: string, step: number): LinkResult {
  if (a === b) return { bench: w, outcome: 'already' };
  if (w.links.some(l => (l.a === a && l.b === b) || (l.a === b && l.b === a))) return { bench: w, outcome: 'already' };
  const shared = correspondence(a, b);
  if (!shared.length) return { bench: w, outcome: 'no-pattern' };
  const before = clusters(w);
  const sizeOf = (x: string) => before.find(g => g.includes(x))?.length ?? 1;
  const merging = before.find(g => g.includes(a)) !== before.find(g => g.includes(b));
  // evidence already in hand that bears on this pattern counts as support
  const support = w.seen.filter(s => CORROBORATORS.includes(s) && ANOMALIES[s]!.facets.some(f => shared.includes(f))).length;
  const next: Workbench = { ...w, links: [...w.links, { a, b, shared, support }] };
  const relief = merging && sizeOf(a) >= 2 && sizeOf(b) >= 2
    ? [...w.reliefs, { at: step, from: before.length, to: before.length - 1, why: `${ANOMALIES[a]!.title} ↔ ${ANOMALIES[b]!.title}` }]
    : w.reliefs;
  return { bench: { ...next, reliefs: relief }, outcome: 'linked' };
}

/** Later observations that can corroborate a pattern. */
const CORROBORATORS = ['fourth', 'boy', 'tablet'];

/** Corroborating observations add support to links sharing their facets. */
export function corroborate(w: Workbench, id: string): Workbench {
  const facets = ANOMALIES[id]?.facets.filter(f => STRONG.has(f)) ?? [];
  return { ...w, links: w.links.map(l => l.shared.some(f => facets.includes(f)) ? { ...l, support: l.support + 1 } : l) };
}

export type StrandStatus = 'anomaly' | 'correspondence' | 'hypothesis' | 'contested' | 'closed';

/** Status of a cluster of linked anomalies. Never reveals the braid. */
export function clusterStatus(w: Workbench, members: string[]): StrandStatus {
  if (members.length === 1) return 'anomaly';
  const ls = w.links.filter(l => members.includes(l.a));
  const support = ls.reduce((s, l) => s + l.support, 0);
  if (members.length === 2) return support ? 'hypothesis' : 'correspondence';
  if (members.includes('pegs') && !members.includes('tablet')) return support ? 'contested' : 'hypothesis';
  return support >= 3 && members.length >= 5 ? 'closed' : 'hypothesis';
}

export function clusters(w: Workbench): string[][] {
  const groups = new Map<string, string[]>();
  const parent = new Map(w.seen.map(s => [s, s]));
  const find = (x: string): string => { const p = parent.get(x)!; return p === x ? x : find(p); };
  for (const l of w.links) if (parent.has(l.a) && parent.has(l.b)) parent.set(find(l.a), find(l.b));
  for (const s of w.seen) { const r = find(s); groups.set(r, [...(groups.get(r) ?? []), s]); }
  return [...groups.values()].sort((x, y) => y.length - x.length);
}
