import type { NativeCivilization } from './native-civilization';
import { standsOf, folkOf, type Stand, type Folk } from './places-of';

/**
 * The part of a world that walking around needs, small enough to open at once (a few MB packed instead of tens). A copy, never an edit: the full world stays the record and
 * loads behind it. Nothing is deleted from history, only left out of this copy, and `lite` says so, so a screen that reads what is missing (a person's ledger, the ontology,
 * old episodes) waits for the full world instead of showing a gap.
 */
const HEAVY = ['ledger', 'firsts', 'stories', 'posits', 'mem', 'expect', 'known', 'tech'];
const KEEP_DEAD = ['id', 'siteId', 'ancestorId', 'originEpisodeId', 'name', 'nameParents', 'sex', 'home', 'agedTo', 'diedAt', 'cause', 'order'];
const OMIT = ['ontology', 'records', 'episodes', 'inscribed', 'lifeEvents', 'codex', 'practices', 'inputs', 'utterances', 'affinity'];

/** With `talk`, the living keep their whole record and the small world-level parts conversation reads (records, episodes, life events, codex, games, affinity) stay in: about 4 MB more, so people can be spoken to at once. The dead keep everything but the heavy parts of their record, and the descent keeps all but its lexicon; the ontology and the rest stay out. */
const TALK = ['records', 'episodes', 'lifeEvents', 'codex', 'practices', 'affinity'];
export function playWorld(w: NativeCivilization, opts: { talk?: boolean } = {}): NativeCivilization {
  const people = w.people.map(p => {
    const r = p as unknown as Record<string, unknown>, q: Record<string, unknown> = {};
    if (p.diedAt !== undefined && !opts.talk) { for (const k of KEEP_DEAD) if (r[k] !== undefined) q[k] = r[k]; return q; }
    for (const k in r) if (opts.talk ? !(p.diedAt !== undefined && HEAVY.includes(k)) : !HEAVY.includes(k)) q[k] = r[k];
    return q;
  });
  const out = { ...w, people, lite: true, ...(opts.talk ? { talkable: true } : {}) } as unknown as Record<string, unknown>;
  for (const k of OMIT) if (!(opts.talk && TALK.includes(k))) delete out[k];
  // The telling log is the history of how tales travelled; play needs only what each person holds now and the plots the settlement settled into.
  delete out['tellings'];
  // Walking renders actual organisms, not stock sprites. Keep the complete
  // phenotype ancestry plus the tools/origin it reads; the much larger cultural
  // lexicon, descent records and signals still belong only to the full world.
  const { lexicon: _lex, ...descentSmall } = w.descent as unknown as Record<string, unknown>;
  out['descent'] = opts.talk ? descentSmall : {
    seed: w.descent.seed, version: (w.descent as { version?: number }).version,
    pav: w.descent.pav, radiation: w.descent.radiation,
    origin: w.descent.origin, tools: w.descent.tools,
  };
  return out as unknown as NativeCivilization;
}

/** What the full-screen game opens from: the light world and the people and places already worked out from the full one (they need the lineage to draw, which the light world leaves out). */
export interface PlayPack { world: NativeCivilization; stands: Stand[]; folk: Folk[] }
export function playPack(w: NativeCivilization, map: Parameters<typeof folkOf>[1], opts: { talk?: boolean } = {}): PlayPack {
  const stands = standsOf(w, w.ticks);
  return { world: playWorld(w, opts), stands, folk: folkOf(w, map, stands, w.ticks) };
}
