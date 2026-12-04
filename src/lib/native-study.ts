// Study (default off, `STUDY.on`): going to the texts a settlement holds, to learn what she lacks. A person at a site where texts are kept takes the one that would teach her most: the words in it that she does not hold
// (the form is had from whoever living holds it, the author first: a text names the thing and the people keep the word), and for a lore text the practice it tells of. Each session pays her, and what it pays is the mechanism, not a flat reward:
//  - REWARD is what she learned, divided by how used she has become to it (TOLERANCE rises with every session and fades slowly), so the same gain pays less to one who studies much, and she looks for more.
//  - WANTING grows with reward (incentive sensitisation: the wanting is made larger by the paying, not only the liking; Berridge & Robinson), so the more she is paid the more she goes, and it fades only slowly unfed.
//  - CRAVING: a person with a large appetite who has not studied for a while grows restless (her load rises) and a session eases it, which is why one who has gone far keeps going.
//  - POWER: what she learns feeds the power and achievement drives, and the learned are the ones others take their troubles to (pickAdvisor in native-counsel.ts), so knowing pays in standing as well as in feeling.
// The drive reward (POWER) is off by default: with it on the population fell by a third (fewer births), the standing reward through advice (learnedOf) is enough. Her starting appetite is her own: the achievement drive and her openness. Rates are this engine's posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { holds, learnSkill, type AccessKind } from './native-ecology';
import { lensOf } from './native-inner';
import { rewardPower, MIND } from './native-mind';
import { adopt } from './native-rules';
import { hash } from './library';

export const STUDY = { on: false, EVERY: 30, WORDS: 3, BASE: 0.03, SENS: 0.14, TOL: 0.05, TOLFADE: 0.995, WANTFADE: 0.998, CRAVE: 0.012, RELIEF: 0.04, AGE: 1, SHELF: 40, POWER: 0 };
/** What her study has made of her: appetite, tolerance, when last, how many sessions, how many words had from texts. */
export interface Study { app: number; tol: number; last: number; n: number; words: number }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:study:${k.join(':')}`) % 100000) / 100000;
/** How learned she is held to be, from what she has taken from texts: the more, the more others go to her. */
export const learnedOf = (p: NativePerson) => (STUDY.on && p.study ? c01(p.study.words / 60) : 0);

export function stepStudy(w: NativeCivilization, tick: number) {
  if (!STUDY.on || tick % STUDY.EVERY) return; const codex = w.codex ?? []; if (!codex.length) return;
  const bySite = new Map<string, typeof codex>(); for (const t of codex) if (t.siteId) (bySite.get(t.siteId) ?? bySite.set(t.siteId, []).get(t.siteId)!).push(t);
  const holders = new Map<string, NativePerson[]>(); for (const p of w.people) if (p.diedAt === undefined) for (const r of Object.keys(p.known ?? {})) (holders.get(r) ?? holders.set(r, []).get(r)!).push(p);
  for (const p of w.people) { if (p.diedAt !== undefined) continue; const mind = p.mind;
    const s = (p.study ??= { app: c01(0.08 + 0.2 * (mind?.drive.ach ?? 0.4) + 0.12 * lensOf(w, p).openness), tol: 0, last: tick, n: 0, words: 0 });
    s.tol *= STUDY.TOLFADE; s.app *= STUDY.WANTFADE; const crave = s.app > 0.35 ? Math.min(1, (tick - s.last) / 900) * s.app : 0; if (crave > 0 && p.load !== undefined) p.load = Math.min(1, p.load + STUDY.CRAVE * crave);
    const shelf = (bySite.get(p.siteId) ?? []).slice(-STUDY.SHELF); if (!shelf.length) continue;
    // the text that would teach her most: the words in it she does not hold that someone does, and a practice she lacks that the place allows
    let best: { t: (typeof shelf)[number]; need: string[]; skill?: AccessKind; gain: number } | undefined;
    for (const t of shelf) { const refs = new Set<string>(); for (const l of t.lines) { refs.add(l.agent); refs.add(l.patient); } const need = [...refs].filter(r => !p.known?.[r] && (holders.get(r)?.length ?? 0) > 0);
      const skill = t.skill && !holds(p, t.skill) && w.eco?.sites[p.siteId]?.access.some(a => a.kind === t.skill) ? t.skill : undefined, gain = Math.min(STUDY.WORDS, need.length) + (skill ? 2 : 0); if (gain > 0 && (!best || gain > best.gain)) best = { t, need, ...(skill ? { skill } : {}), gain }; }
    if (!best) continue;
    if (u(w, 'go', p.id, tick) >= STUDY.BASE + 0.6 * s.app * Math.min(1, best.gain / 3) * (1 + crave)) continue;
    let words = 0; const order = [...best.need].sort((a, b) => (hash(`${p.id}:${a}:${tick}`) % 997) - (hash(`${p.id}:${b}:${tick}`) % 997));
    for (const ref of order.slice(0, STUDY.WORDS)) { const src = (holders.get(ref) ?? []).find(q => q.id === best!.t.author) ?? holders.get(ref)![0]!, k = src.known[ref]; if (!k) continue; (p.known ??= {})[ref] = { form: [...k.form], receiptId: k.receiptId, heard: true, from: best.t.id }; words++; }
    const skill = best.skill && learnSkill(w, p, best.skill, 'told', best.t.author) ? 1 : 0, g = words / STUDY.WORDS + skill; if (g <= 0) continue;
    { const au = w.people.find(q => q.id === best!.t.author && q.diedAt === undefined); if (au && au.id !== p.id && (best.t.kind === 'manual' || best.t.kind === 'lore')) adopt(w, p, au, 0.6, tick); }
    const reward = g / (0.4 + s.tol);
    s.app = c01(s.app + STUDY.SENS * reward * (1 - s.app)); s.tol = c01(s.tol + STUDY.TOL * g); s.last = tick; s.n++; s.words += words + 3 * skill;
    if (p.load !== undefined) p.load *= 1 - STUDY.RELIEF * (1 + crave);
    if (mind && MIND.on && STUDY.POWER > 0) { rewardPower(p, mind, 0.4 * reward * STUDY.POWER); mind.drive.ach = c01(mind.drive.ach + 0.3 * MIND.LEARN * Math.min(1.5, reward) * STUDY.POWER); }
  }
}
