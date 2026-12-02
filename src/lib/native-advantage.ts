// Everyone wants to do better than the one next door (default off, `ADV.on`). Each person has an EDGE: where she stands among those at her place, read from what she holds (`wealthOf`).
// Those lower down try harder; the one just above is her rival. Copying a way is a chance to better it: she copies to exceed, keeping the changes that answer the place better than the model did.
// A dwelling can also SHOW: ornament raises a house in the eyes of the neighbours, costs warmth and work, and only those who can afford it can raise it. A rival's display pulls hers up (the ratchet);
// copied display is a style, named for whoever began it, and copied poorly it becomes another. Those asked for a way may keep it back from a rival, or give it wrong. Every move is a row.
// Rates are this engine's posits, bounded. Scholarship (from memory): Veblen (conspicuous consumption), Zahavi (costly signalling), Henrich (prestige-biased learning), Bourdieu (distinction).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { wealthOf } from './native-property';

export const ADV = { on: false, EXCEED: 0.35, SHOW: 0.03, SHOWCOST: 0.12, COMFORT: 0.45, MAXSHOW: 0.8, WITHHOLD: 0.4, MISLEAD: 0.3, KEEP: 3000 };
export type MoveKind = 'display' | 'exceed' | 'withheld' | 'misled' | 'betrayed' | 'prospered' | 'exposed' | 'secretlost';
export interface Move { t: number; site: string; who: string; kind: MoveKind; /** the rival, or the one it was done to */ vs?: string; domain?: string; name?: string; /** how far (display level, or fit gained) */ level?: number }
export interface Standing { /** 0 (lowest) .. 1 (highest) among those at her place */ rank: number; /** how hard she presses to rise: 0.25 .. 1 */ want: number; /** the one just above her (or, at the top, just below) */ rival?: string }
export function noteMove(w: NativeCivilization, m: Move) { if (!ADV.on) return; const a = (w.advantage ??= []); a.push(m); if (a.length > ADV.KEEP) a.splice(0, a.length - ADV.KEEP); }
/** Standing of each person among those at the same place, from what they hold. */
export function standings(w: NativeCivilization, bySite: Map<string, NativePerson[]>): Map<string, Standing> {
  const out = new Map<string, Standing>();
  for (const ps of bySite.values()) { const s = ps.map(p => [p, wealthOf(w, p)] as const).sort((a, b) => a[1] - b[1] || a[0].id.localeCompare(b[0].id)), n = s.length;
    s.forEach(([p], i) => { const rank = n > 1 ? i / (n - 1) : 0.5, r = s[i + 1]?.[0] ?? s[i - 1]?.[0]; out.set(p.id, { rank, want: 0.25 + 0.75 * (1 - rank), ...(r ? { rival: r.id } : {}) }); }); }
  return out;
}
export const movesOf = (w: NativeCivilization, id: string) => (w.advantage ?? []).filter(m => m.who === id || m.vs === id);
