// Story shapes read off public-domain narratives, to be compared with the stories the engine makes. Nothing here is
// content for the world: it counts, in order, the four kinds of beat a fable is made of (harm, warning, wrong, deed)
// by plain keyword rules, so a shelf of books gives target shapes (how often harm is followed by a warning, a wrong,
// a deed) that the engine's own fables can be measured against (native-metanarrative.ts: fableArcs). The rules are
// crude on purpose and are listed here so anyone can read and change them. Deterministic; reads text, writes numbers.
import { hash, rng } from './library';
export type Beat = 'harm' | 'warning' | 'wrong' | 'deed' | 'quest' | 'return';
export const BEATS: Beat[] = ['harm', 'warning', 'wrong', 'deed', 'quest', 'return'];
export const RULES: Record<Beat, RegExp> = {
  harm: /^(wound|hurt|kill|slain|slew|die[sd]?|dying|dead|death|drown|starv|hunger|sick|pain|injur|perish|grief|mourn|danger|destroy|burn|storm|thirst|famine|plague|suffer|ruin|disaster|misfortune|peril|terror)/,
  warning: /^(beware|warn|lest|heed|careful|caution|forbid|forbad|forbidden|prohibit|admonish|take-care)$|^(warn|caution|admonish)/,
  wrong: /^(stole|steal|stolen|theft|thie[fv]|rob|betray|deceiv|cheat|treacher|treason|villain|wicked|cruel|tyrant|traitor|murder|usurp|false|lie[sd]|lying|trick|injustice|enem|reveng|vengeance|malice|envy|jealous)/,
  quest: /^(journey|quest|seek|sought|wander|travel|voyage|embark|set-out|depart|pilgrim|search|roam|errand)/,
  return: /^(return|homecoming|reunit|restor|reconcil|came-back|recover|mend|atone)/,
  deed: /^(save[sd]?|saving|rescu|defend|defeat|conquer|courage|vanquish|built|build|discover|deliver|reward|forgiv|repent|heal|cured|victor|triumph|heroic|valiant|brave)/,
};
/** The beats of one scene (a run of sentences): every kind that appears, strongest first. */
export function beatsOf(text: string): Beat[] {
  const n = Object.fromEntries(BEATS.map(b => [b, 0])) as Record<Beat, number>;
  for (const w of text.toLowerCase().match(/[a-z][a-z'-]*/g) ?? []) for (const b of BEATS) if (RULES[b].test(w)) { n[b]++; break; }
  return BEATS.filter(b => n[b] > 0).sort((a, b) => n[b] - n[a]);
}
export interface Shape { scenes: number; marked: number; has: Record<Beat, number>; cautionary: number; villain: number; full: number; lift: { cautionary: number; villain: number; full: number } }
/** Does the sequence of scenes (each a set of beats) hold harm, then (within `span` scenes) a warning; harm then a wrong; harm, a wrong, then a deed. */
export function arcsOf(sc: Set<Beat>[], span: number) {
  const after = (i: number, b: Beat) => { for (let j = i + 1; j < sc.length && j <= i + span; j++) if (sc[j]!.has(b)) return j; return -1; };
  let cautionary = 0, villain = 0, full = 0, quest = 0, homecoming = 0;
  sc.forEach((s, i) => { if (s.has('quest') && after(i, 'deed') >= 0) quest++; if (!s.has('harm')) return; if (after(i, 'return') >= 0) homecoming++; if (after(i, 'warning') >= 0) cautionary++; const wr = after(i, 'wrong'); if (wr >= 0) { villain++; if (after(wr, 'deed') >= 0) full++; } });
  return { cautionary, villain, full, quest, homecoming };
}
/** Cut a text into scenes of `size` sentences, note which beats each holds, count the arcs, and say how much more often they occur in the order the book has than in the same scenes shuffled (lift 1 = no more than chance). */
export function shapeOf(text: string, size = 30, span = 12, shuffles = 40): Shape {
  const sents = text.split(/(?<=[.!?])\s+/).filter(x => x.trim().length > 0), sc: Set<Beat>[] = [];
  for (let i = 0; i < sents.length; i += size) sc.push(new Set(beatsOf(sents.slice(i, i + size).join(' '))));
  const has = Object.fromEntries(BEATS.map(b => [b, 0])) as Record<Beat, number>; for (const x of sc) for (const b of x) has[b]++;
  const o = arcsOf(sc, span), r = rng(hash(`shapes:${sc.length}:${has.harm}:${has.wrong}`)), base = { cautionary: 0, villain: 0, full: 0 };
  for (let k = 0; k < shuffles; k++) { const a = [...sc]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } const t = arcsOf(a, span); base.cautionary += t.cautionary; base.villain += t.villain; base.full += t.full; }
  const lift = (x: number, y: number) => +(x / Math.max(0.5, y / shuffles)).toFixed(2);
  return { scenes: sc.length, marked: sc.filter(x => x.size).length, has: Object.fromEntries(BEATS.map(b => [b, +(has[b] / Math.max(1, sc.length)).toFixed(3)])) as Record<Beat, number>, ...o, lift: { cautionary: lift(o.cautionary, base.cautionary), villain: lift(o.villain, base.villain), full: lift(o.full, base.full) } };
}
