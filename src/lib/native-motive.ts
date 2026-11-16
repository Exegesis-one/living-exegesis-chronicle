// Why a person tells: a telling is a move in a game, and which game she is playing depends on what she needs. A
// hungry teller tells to be given food; one who is lonely or low in spirits tells to be warmed to; one who has won few
// disputes tells to be heard. Each game has a win that is read off the state we already keep: food that was given
// (the hearer's store, hers), affinity that rose, a reading that carried and counted as a win. What she tells (the
// kind of text, a curated one or not) is learned from which tellings won for that need, the way the argument
// repertoire learns which move works; her young copy nothing of this, they come to it from what works for them.
// Rates are bounded engine hypotheses. The gift is the first way a story can feed someone.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lensOf } from './native-inner';
import { HUNGRY_BELOW } from './native-power';
import { attachOf } from './native-psyche';
import { bump } from './native-codex';
import { note } from './native-log';
import type { Game } from './native-argument';

export const NEEDS = ['food', 'bond', 'standing'] as const;
export type Need = typeof NEEDS[number];
/** Urgency below which she tells for no reason but the telling; tell more often as the need grows; the most a hearer will give; the least that is worth asking for. */
export const NEED_AT = 0.15, NEED_BOOST = 2, GIFT_MAX = 0.08, BOND_GAIN = 0.04, ASK_SURPLUS = 0.05;
export const flags = { need: true };

const rate = (g?: Game) => ((g?.ok ?? 0) + 1) / ((g?.n ?? 0) + 2);
export const tellingOf = (p: NativePerson) => (p.telling ??= {});
const aff = (w: NativeCivilization, from: string, to: string) => w.affinity?.[`${from}>${to}`] ?? 0;
const c01 = (x: number) => Math.max(0, Math.min(1, x));

/** Her most pressing unmet need, if any is pressing: hunger from her store, loneliness from low security and mood, and standing from how few disputes she has won against the others where she lives. */
export function needOf(w: NativeCivilization, p: NativePerson): { need: Need; u: number } | undefined {
  const here = w.people.filter(c => c.diedAt === undefined && c.siteId === p.siteId), mean = here.reduce((a, c) => a + (c.canon?.wins ?? 0), 0) / Math.max(1, here.length);
  const u: Record<Need, number> = {
    food: (p.store ?? 1) < HUNGRY_BELOW ? c01((HUNGRY_BELOW - (p.store ?? 1)) / HUNGRY_BELOW) : 0,
    bond: c01(2 * Math.max(0, 0.5 - attachOf(p)) + 0.5 * Math.max(0, -(p.mood ?? 0))),
    standing: c01((mean - (p.canon?.wins ?? 0)) / (mean + 2)),
  };
  const best = NEEDS.reduce((m, n) => u[n] > u[m] ? n : m, 'food' as Need);
  return u[best] >= NEED_AT ? { need: best, u: u[best] } : undefined;
}
/** The game's key for a text: her need and what she told, and whether it was the settlement's curated telling. */
export const gameKey = (need: Need, kind: string, curated: boolean) => `${need}:${kind}${curated ? '+c' : ''}`;
/** How much more or less she tells this text for this need, from what has won for her before. */
export const lean = (p: NativePerson, key: string) => 0.5 + rate(p.telling?.[key]);

/** The addressed hearer's answer to a telling made for a need. Returns whether it won. */
export function respond(w: NativeCivilization, a: NativePerson, b: NativePerson, need: Need, lines: number, key: string, r: () => number): boolean {
  const lb = lensOf(w, b), q = 0.5 + 0.5 * Math.min(1, lines / 10), warm = Math.max(0, aff(w, b.id, a.id)); let won = false;
  if (need === 'food') {
    const surplus = (b.store ?? 0) - HUNGRY_BELOW;
    if (surplus > ASK_SURPLUS && r() < (0.15 + 0.5 * warm + 0.3 * lb.credulity) * (1 - 0.5 * lb.skepticism) * q) {
      const give = Math.min(surplus, GIFT_MAX); a.store = (a.store ?? 0) + give; b.store = (b.store ?? 0) - give; won = true;
      (w.affinity ??= {})[`${b.id}>${a.id}`] = aff(w, b.id, a.id) + 0.05;
      w.records.push({ id: `gift:${w.ticks}:${a.id}:${b.id}`, parents: [a.id, b.id], step: w.ticks, domain: 'usage', process: 'food given to a teller who was hungry',
        parts: ['template', 'tether'], values: { given: give }, reason: 'A hungry person told a story to someone with more than they needed, and was given some.' });
    } else if (lb.skepticism > 0.5 && surplus > ASK_SURPLUS) bump(w, b, 'disputes', 0.25); // a sceptic wonders what she wants
  } else if (need === 'bond') {
    if (r() < (0.3 + 0.4 * lb.openness) * q) { won = true; const f = (k: string, d: number) => { (w.affinity ??= {})[k] = (w.affinity[k] ?? 0) + d; }; f(`${b.id}>${a.id}`, BOND_GAIN); f(`${a.id}>${b.id}`, BOND_GAIN); a.mood = Math.min(1, (a.mood ?? 0) + 0.05); }
  } else if (r() < (0.2 + 0.3 * lb.credulity - 0.3 * lb.skepticism) * q) { won = true; bump(w, a, 'wins', 1); }
  const g = (tellingOf(a)[key] ??= { n: 0, ok: 0 }); g.n++; if (won) g.ok++; note(w, 't', a.id, key, won ? 1 : 0);
  return won;
}
