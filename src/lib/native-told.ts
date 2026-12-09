// What she has already told whom (default off, `TOLD.on`). A speaker keeps, for each listener (a person, or the player), what she has told them and how it landed.
// She does not tell the same listener the same thing twice. A telling that was not understood may be tried again, a little later, up to RETRY times (people who are
// not understood are quick to clarify); one that was understood, doubted or believed is not told again until a long time has passed (AGAIN). When she has nothing untold
// for this listener she does not repeat herself: with probability DRIFT she remarks on the listener (that they have just spoken) and otherwise her attention has moved
// on to something else of hers (an ordinary act she did, orthogonal to what she told). Nothing is invented; every line stands on her record. Rates are posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
export const TOLD = { on: false, RETRY: 2, GAP: 40, AGAIN: 9600, DRIFT: 0.5, STATS: { repeats: 0, retries: 0, drifted: 0, remarked: 0, silent: 0 } };
export type ToldRow = { t: number; n: number; got: number };
/** Whether she may tell this listener this thing now. */
export function mayTell(p: NativePerson, listener: string, key: string, tick: number): boolean {
  const row = p.told?.[listener]?.[key]; if (!row) return true;
  if (row.got < 0.5 && row.n <= TOLD.RETRY && tick - row.t >= TOLD.GAP) return true; // not understood: she tries again, a little later
  return tick - row.t >= TOLD.AGAIN;
}
/** Record that she told this listener this thing, and how much of it landed (0..1). */
export function noteTold(p: NativePerson, listener: string, key: string, tick: number, got: number) {
  const m = ((p.told ??= {})[listener] ??= {}), row = m[key]; if (row) { TOLD.STATS.repeats++; if (row.got < 0.5) TOLD.STATS.retries++; }
  m[key] = { t: tick, n: (row?.n ?? 0) + 1, got: Math.max(got, row ? row.got : 0) };
  m['*'] = { t: tick, n: (m['*']?.n ?? 0) + 1, got }; // the last time she spoke to this one at all
}
/** How long since she last spoke to this listener (any subject), or Infinity if never. */
export const sinceSpoke = (p: NativePerson, listener: string, tick: number) => { const r = p.told?.[listener]?.['*']; return r ? tick - r.t : Infinity; };
