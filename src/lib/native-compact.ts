// Compaction of the dead (default off, `COMPACT.on`). Profile of a 119-alive world (seed 26, CONTACTS=8 N0=6): of 304 people only 102 were alive, and three per-person fields (posits, ledger, stories) held 180 of the 201 MB of
// people data, most of it the dead's. Whoever has been dead for GRACE ticks keeps who they were (id, name, kin, birth and death, skills, the factions and bonds others hold of them) but not the long ledgers of what they
// witnessed, believed and told; those are folded into counts. The living still hold their own readings of her. A run with this on should come out the same as one with it off (nothing living reads the dead's ledgers);
// if it does not, something does, and that is worth knowing.
import type { NativeCivilization } from './native-civilization';
export const COMPACT = { on: false, EVERY: 64, GRACE: 400 };
export const CSTATS = { people: 0, posits: 0, stories: 0, ledger: 0 };
export function compactDead(w: NativeCivilization) {
  if (!COMPACT.on || w.ticks % COMPACT.EVERY) return;
  for (const p of w.people) { if (p.diedAt === undefined || p.folded || w.ticks - p.diedAt < COMPACT.GRACE) continue;
    const q = p as unknown as Record<string, unknown>; p.folded = { posits: p.posits?.length ?? 0, stories: p.stories?.length ?? 0, ledger: Array.isArray(q.ledger) ? q.ledger.length : q.ledger && typeof q.ledger === 'object' ? Object.keys(q.ledger as object).length : 0 };
    CSTATS.people++; CSTATS.posits += p.folded.posits; CSTATS.stories += p.folded.stories; CSTATS.ledger += p.folded.ledger;
    q.posits = []; q.ledger = {}; q.stories = []; q.known = {}; q.expect = {}; delete q.mem; delete q.reasons; }
}
