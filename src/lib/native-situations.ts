// Words for situations (default off, `SIT.on`). A people have words for what they meet (a plant, a stretch of ground) and, once they have lived the same kinds of trouble often enough, for the troubles: what it is to be
// turned on by a neighbour, to be found out, to lose someone near, to watch another rise, and for the ways of bearing them (turning from it to what eases, putting it into work, taking it out on the weaker, going over it
// until it is done). A kind of situation is read from the records of what they have actually lived (reactions: cause and the relation of the one who moved her; the ways she bore it; schemes and how they ended; those she cannot
// bear to see or are comforted by). When someone has lived a kind SIT.MIN times and no word for it exists among those she lives with, she coins one (word-lineage: begun from the word of the nearest kind of situation, so
// "turned on by a neighbour" and "turned on by kin" are cousins); those at her place who have lived it learn it from her; children are taught it with the rest (native-nurture.ts). The words live apart from the words for things
// (`w.sitWords`, `p.sitWords`) so nothing that reads what people know of the world is touched. Scholarship (from memory): Wierzbicka (emotion words as culture's own cuts), Barrett (constructed emotion: concepts
// are made to fit the situations a people meet), Kirby (words as they are passed down), Lakoff & Johnson.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { coinWord, type LexiconContext, type Lexeme } from './word-lineage';
import { hash } from './library';

export const SIT = { on: false, EVERY: 60, MIN: 3, COIN: 0.25, LEARN: 0.35 };
export interface SitWord { key: string; form: string[]; by: string; t: number; lexeme: Lexeme }
export const relOf = (a: NativePerson | undefined, b: NativePerson | undefined) => !a || !b ? 'none' : a.parentIds?.includes(b.id) || b.parentIds?.includes(a.id) ? 'kin' : a.home !== undefined && a.home === b.home ? 'housemate' : a.siteId === b.siteId ? 'neighbour' : 'far';
export const featuresOf = (key: string) => key.split('|').flatMap(x => { const [k, v] = x.split('='); return [`${k}:${v}`]; });
export const keyOf = (...parts: [string, string][]) => parts.map(([k, v]) => `${k}=${v}`).join('|');
/** What she has lived since last read: kinds of situation, from reactions, the ways she bore them, schemes and what she cannot bear to see. */
function lived(w: NativeCivilization, p: NativePerson, by: Map<string, NativePerson>, since: number): string[] {
  const out: string[] = []; for (const r of w.reactions ?? []) { if (r.who !== p.id || r.t <= since) continue; out.push(keyOf(['felt', r.cause], ['by', relOf(p, by.get(r.ref ?? ''))])); out.push(keyOf(['bore', r.channel], ['felt', r.cause])); }
  for (const s of w.schemes ?? []) if ((s.by === p.id || s.vs === p.id) && (s.end ?? s.t0) > since) out.push(keyOf(['scheme', s.kind], ['stage', s.stage], ['mine', s.by === p.id ? 'yes' : 'no']));
  for (const [id, k] of Object.entries(p.knots ?? {})) if (id.startsWith('who:') && Math.abs(k.v) > 0.18) out.push(keyOf(['cannot', k.v < 0 ? 'bear' : 'part'], ['with', relOf(p, by.get(id.slice(4)))]));
  return out;
}
export function stepSituations(w: NativeCivilization, tick: number) {
  if (!SIT.on || tick % SIT.EVERY) return; const d = w.descent; if (!d.body || !d.signals) return; const ctx: LexiconContext = { worldSeed: d.seed, body: d.body, channels: d.body.channels, dense: d.pav.fluidDensity !== 'thin-gaseous', base: d.signals.best };
  const lex = (w.sitWords ??= {}), by = new Map(w.people.map(p => [p.id, p])), live = w.people.filter(p => p.diedAt === undefined), since = w.sitAt ?? 0; w.sitAt = tick;
  const bySite = new Map<string, NativePerson[]>(); for (const p of live) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const p of live) { const L = (p.lived ??= {}); for (const k of lived(w, p, by, since)) L[k] = (L[k] ?? 0) + 1; const mine = (p.sitWords ??= {}), aff = w.affinity ?? {};
    for (const [k, n] of Object.entries(L)) { if (n < SIT.MIN || mine[k]) continue; const word = lex[k];
      if (word) { const teachers = (bySite.get(p.siteId) ?? []).filter(q => q.id !== p.id && q.sitWords?.[k]); const best = teachers.sort((a, b) => (aff[`${p.id}>${b.id}`] ?? 0) - (aff[`${p.id}>${a.id}`] ?? 0))[0]; if (best && (hash(`${d.seed}:sl:${p.id}:${k}:${tick}`) % 1000) / 1000 < SIT.LEARN * (0.4 + Math.max(0, aff[`${p.id}>${best.id}`] ?? 0))) mine[k] = { form: [...word.form], from: best.id }; continue; }
      if ((hash(`${d.seed}:sc:${p.id}:${k}:${tick}`) % 1000) / 1000 >= SIT.COIN) continue; const existing = [...d.lexicon, ...Object.values(lex).map(x => x.lexeme)], lx = coinWord(ctx, { id: `sit:${k}`, features: featuresOf(k), frequency: 0.3 }, existing, 20, 'derive');
      lex[k] = { key: k, form: lx.form.units, by: p.id, t: tick, lexeme: lx }; mine[k] = { form: [...lx.form.units] }; } }
}
