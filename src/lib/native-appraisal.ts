// Appraisal (default off, `APPRAISE.on`): looking at what is open to her before she acts. Without it a person with a strong drive merely tries a little oftener; with it she weighs the few things she could do about
// a trouble (take a neighbour's better way, try another material, mend a form, or let it be) by what each is likely to gain, and the drive says what a gain is worth to her and what a loss costs.
//   gain      what she expects the move to better her way by: the neighbour's way over hers (copy), what her rules and frames favour over what she has (swap), how sure her rules are of a change (mend).
//   worth     achievement scales any gain (McClelland), power scales a gain that puts her ahead of those near her (rivalry), and what a gain is worth falls with the weeks it takes (impulsive people take what is near).
//   cost      fear of failing scales the cost of a miss (Atkinson: risk-taking as hope of success against fear of failure); a move she is unsure of costs more.
//   choice    softmax over the values, hotter in the impulsive (native-mind.ts `impulse`), so she mostly does the best-looking thing and sometimes another. Letting it be is always an option, worth nothing.
// Her appraisal is her own estimate, made from what she knows (rules, frames, what she has seen neighbours make), not the world's truth. Rates are this engine's posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { mindOf, impulse } from './native-mind';
import { CARE, concernOf } from './native-care';
import { hash } from './library';

export const APPRAISE = { on: false, TEMP: 0.12, HOT: 0.5, RIVAL: 1.0, FEAR: 0.5, PATIENCE: 0.5, STATS: { copy: 0, swap: 0, mend: 0, teach: 0, rest: 0 } as Record<string, number> };
export type Mode = 'copy' | 'swap' | 'mend' | 'teach' | 'rest';
export interface Open { fit: number; copyGain: number; copyP: number; swapGain: number; swapP: number; mendGain: number; mendP: number; rival: number; teachGain?: number }
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:appraise:${k.join(':')}`) % 100000) / 100000;
/** What she does about the trouble before her, and how keen she is to do anything: `drive` is the best value found (0 when nothing looks worth the doing). */
export function appraise(w: NativeCivilization, p: NativePerson, o: Open, key: string, tick: number): { mode: Mode; drive: number } {
  const M = mindOf(w, p), ach = 0.5 + M.drive.ach, pow = 1 + APPRAISE.RIVAL * M.drive.pow * o.rival, fear = APPRAISE.FEAR * (M.drive.fa + 0.5 * M.drive.fr), imp = impulse(p, M);
  // the further off a payoff, the less the impulsive count it (copying pays at once; a new material or a mended form pays when it has been tried and settled)
  const late = 1 - APPRAISE.PATIENCE * imp, val = (gain: number, pr: number, delay: number) => Math.max(0, gain) * pr * ach * pow * delay - fear * (1 - pr) * 0.08;
  const v: Record<Mode, number> = { copy: val(o.copyGain, o.copyP, 1), swap: val(o.swapGain, o.swapP, late), mend: val(o.mendGain, o.mendP, late), teach: CARE.on ? val((o.teachGain ?? 0) * CARE.TEACH * concernOf(w, p) * 1.5, 0.8, 1) : 0, rest: 0 };
  const T = APPRAISE.TEMP + APPRAISE.HOT * imp * 0.3, modes = ['copy', 'swap', 'mend', 'teach', 'rest'] as Mode[], e = modes.map(m => Math.exp(v[m] / T)), z = e.reduce((a, b) => a + b, 0); let r = u(w, p.id, key, tick) * z, pick: Mode = 'rest';
  for (let i = 0; i < modes.length; i++) { r -= e[i]!; if (r <= 0) { pick = modes[i]!; break; } }
  APPRAISE.STATS[pick] = (APPRAISE.STATS[pick] ?? 0) + 1; return { mode: pick, drive: Math.max(v.copy, v.swap, v.mend, v.teach) };
}
