// A running measure of what a settlement has accumulated, taken once a year (960 ticks) as the world runs and kept in `w.ratchet`: whether knowledge ratchets (each era adds more than the last, and per head) or plateaus.
// It changes nothing in the world; it only counts. Cumulative culture needs transmission to outrun loss, contact to carry it, and what is known to make knowing more cheaper (Henrich 2004; Powell, Shennan & Thomas 2009; Kline & Boyd 2010).
import type { NativeCivilization } from './native-civilization';
import { RULES } from './native-rules';
import { FRAMES } from './native-frames';
import { FELT } from './native-felt';
import { CARE } from './native-care';

export interface RatchetRow { t: number; pop: number; words: number; known: number; sitWords: number; innovations: number; fit: number; shapes: number; tales: number; maxGen: number; principles: number; readers: number; studied: number; rules: number; rulers: number; win: number; transfers: number; found: number; sought: number; taught: number; offered: number; frames: number; analogic: number; analogicWin: number; plainWin: number; texts: number; norms: number }
export const RATCHET = { EVERY: 960 };
let LAST = { tg: 0, of: 0, fd: 0, sk: 0, trials: 0, wins: 0, transfers: 0, an: 0, anw: 0, pl: 0, plw: 0 };
export function stepRatchet(w: NativeCivilization, tick: number) {
  if (tick === 0 || tick % RATCHET.EVERY) return; const live = w.people.filter(p => p.diedAt === undefined); if (!live.length) return;
  const inn = new Set<string>(), shapes = new Set<string>(); let rules = 0, rulers = 0, readers = 0, studied = 0, fit = 0, nf = 0, known = 0, tales = 0, maxGen = 0, principles = 0;
  for (const p of live) { known += Object.keys(p.known ?? {}).length; for (const t of p.tech ?? []) { inn.add(`${t.by}:${t.domain}`); fit += t.fit; nf++; } for (const t of p.tales ?? []) { shapes.add(t.shape); tales++; maxGen = Math.max(maxGen, t.gen); } principles += p.reasons?.principles?.length ?? 0; if (p.rules?.length) { rulers++; rules += p.rules.length; } if (p.study?.n) { readers++; studied += p.study.words; } }
  const S = RULES.STATS, dt = S.trials - LAST.trials, win = dt > 0 ? Math.round(1000 * (S.wins - LAST.wins) / dt) / 1000 : 0, tr = S.transfers - LAST.transfers; const F = FRAMES.STATS, an = F.analogic - LAST.an, anw = F.analogicWins - LAST.anw, pl = F.plain - LAST.pl, plw = F.plainWins - LAST.plw; const tg = CARE.STATS.taught - LAST.tg, of = CARE.STATS.offered - LAST.of, fd = FELT.STATS.found - LAST.fd, sk = FELT.STATS.sought - LAST.sk; let frames = 0; for (const p of live) frames += p.frames?.length ?? 0; LAST = { tg: CARE.STATS.taught, of: CARE.STATS.offered, fd: FELT.STATS.found, sk: FELT.STATS.sought, trials: S.trials, wins: S.wins, transfers: S.transfers, an: F.analogic, anw: F.analogicWins, pl: F.plain, plw: F.plainWins };
  (w.ratchet ??= []).push({ t: tick, pop: live.length, words: w.descent.lexicon.length, known: Math.round(100 * known / live.length) / 100, sitWords: Object.keys(w.sitWords ?? {}).length, innovations: inn.size, fit: nf ? Math.round(1000 * fit / nf) / 1000 : 0, shapes: shapes.size, tales, maxGen, principles, readers, studied, rules, rulers, win, transfers: tr, found: fd, sought: sk, taught: tg, offered: of, frames, analogic: an, plainWin: pl ? Math.round(1000 * plw / pl) / 1000 : 0, analogicWin: an ? Math.round(1000 * anw / an) / 1000 : 0, texts: w.codex?.length ?? 0, norms: w.mores?.norms.length ?? 0 });
}
