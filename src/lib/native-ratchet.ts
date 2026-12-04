// A running measure of what a settlement has accumulated, taken once a year (960 ticks) as the world runs and kept in `w.ratchet`: whether knowledge ratchets (each era adds more than the last, and per head) or plateaus.
// It changes nothing in the world; it only counts. Cumulative culture needs transmission to outrun loss, contact to carry it, and what is known to make knowing more cheaper (Henrich 2004; Powell, Shennan & Thomas 2009; Kline & Boyd 2010).
import type { NativeCivilization } from './native-civilization';

export interface RatchetRow { t: number; pop: number; words: number; known: number; sitWords: number; innovations: number; fit: number; shapes: number; tales: number; maxGen: number; principles: number; readers: number; studied: number; texts: number; norms: number }
export const RATCHET = { EVERY: 960 };
export function stepRatchet(w: NativeCivilization, tick: number) {
  if (tick === 0 || tick % RATCHET.EVERY) return; const live = w.people.filter(p => p.diedAt === undefined); if (!live.length) return;
  const inn = new Set<string>(), shapes = new Set<string>(); let readers = 0, studied = 0, fit = 0, nf = 0, known = 0, tales = 0, maxGen = 0, principles = 0;
  for (const p of live) { known += Object.keys(p.known ?? {}).length; for (const t of p.tech ?? []) { inn.add(`${t.by}:${t.domain}`); fit += t.fit; nf++; } for (const t of p.tales ?? []) { shapes.add(t.shape); tales++; maxGen = Math.max(maxGen, t.gen); } principles += p.reasons?.principles?.length ?? 0; if (p.study?.n) { readers++; studied += p.study.words; } }
  (w.ratchet ??= []).push({ t: tick, pop: live.length, words: w.descent.lexicon.length, known: Math.round(100 * known / live.length) / 100, sitWords: Object.keys(w.sitWords ?? {}).length, innovations: inn.size, fit: nf ? Math.round(1000 * fit / nf) / 1000 : 0, shapes: shapes.size, tales, maxGen, principles, readers, studied, texts: w.codex?.length ?? 0, norms: w.mores?.norms.length ?? 0 });
}
