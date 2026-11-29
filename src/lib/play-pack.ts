import type { NativeCivilization } from './native-civilization';

/**
 * The part of a world that walking around needs, small enough to open at once (a few MB packed instead of tens). A copy, never an edit: the full world stays the record and
 * loads behind it. Nothing is deleted from history, only left out of this copy, and `lite` says so, so a screen that reads what is missing (a person's ledger, the ontology,
 * old episodes) waits for the full world instead of showing a gap.
 */
const HEAVY = ['ledger', 'firsts', 'stories', 'posits', 'mem', 'expect', 'known', 'tech'];
const KEEP_DEAD = ['id', 'siteId', 'ancestorId', 'originEpisodeId', 'name', 'nameParents', 'sex', 'home', 'agedTo', 'diedAt', 'cause', 'order'];
const OMIT = ['ontology', 'records', 'episodes', 'inscribed', 'lifeEvents', 'codex', 'practices', 'inputs', 'utterances', 'affinity'];

export function playWorld(w: NativeCivilization): NativeCivilization {
  const people = w.people.map(p => {
    const r = p as unknown as Record<string, unknown>, q: Record<string, unknown> = {};
    if (p.diedAt !== undefined) { for (const k of KEEP_DEAD) if (r[k] !== undefined) q[k] = r[k]; return q; }
    for (const k in r) if (!HEAVY.includes(k)) q[k] = r[k];
    return q;
  });
  const out = { ...w, people, lite: true } as unknown as Record<string, unknown>;
  for (const k of OMIT) delete out[k];
  out.descent = { seed: w.descent.seed, version: (w.descent as { version?: number }).version };
  return out as unknown as NativeCivilization;
}
