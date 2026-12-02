// Inner life, witnessed contacts and warnings (engine posits throughout). Every draw is a hash of the world seed, tick and person,
// never the main random stream, so adding this changes no earlier choice. Nothing here is assigned: each event needs a recorded
// cause (a story held, a wound suffered, a partner met), and every effect is small.
//   recall     alone, a person goes back over a story they hold. What is rehearsed is kept; what is not may be rebuilt wrongly
//              (its reason lost, or its form's units transposed). A story that loses its reason is what invents a folk cause later.
//   anticipate alone, a person expects their last partner to go as the last contact went (hope or dread: a small shift of mood).
//   brood      alone, a person who carries a scar goes back over the wound, the more so the less secure they are.
//   witness    a third person at the site sees a contact and forms a belief about the one who acted or failed.
//   warn       someone recently wounded tells their partner, who attends more closely afterwards.
// The lens: eight facets of how a person takes the world in, read from genes, upbringing and their own record.
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { express, lean } from './native-temperament';
import { attachOf } from './native-psyche';
import { noteLife } from './native-power';
import { hash } from './library';
import { anticipationOf } from './native-expect';

export const INNER_BASE = 0.03, INNER_SPAN = 0.12, DRIFT = 0.12, WITNESS_CHANCE = 0.05, WITNESS_MAX = 2, WARN_WINDOW = 300, WARN_CHANCE = 0.1, WARN_MIN_SEVERITY = 0.3;
const u = (w: NativeCivilization, tag: string) => (hash(`${w.descent.seed}:inner:${tag}`) % 100000) / 100000;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

export const LENS_FACETS = ['acuity', 'retention', 'dexterity', 'openness', 'security', 'credulity', 'skepticism', 'reflexivity', 'anticipation'] as const;
export type LensFacet = typeof LENS_FACETS[number];
/** How this person takes the world in. Genetic sensitivities (acuity, retention, dexterity, openness), early disposition (security), epistemology (credulity: how much of what they hold was only heard; skepticism: how often they have found others keep things another way; reflexivity: how much they turn on themselves and their own past). */
export function lensOf(w: NativeCivilization, p: NativePerson): Record<LensFacet, number> {
  const heard = p.stories.filter(s => s.kind === 'received'), posits = p.posits ?? [];
  const rehearsed = Object.values(p.rehearsed ?? {}).reduce((a, b) => a + b, 0);
  const out: Record<LensFacet, number> = {
    acuity: express(w, p, 'sensing'), retention: express(w, p, 'memory'), dexterity: express(w, p, 'manipulation'), openness: express(w, p, 'flexibility'),
    security: clamp(attachOf(p) + 0.02 * Math.min(5, p.canon?.song ?? 0)),
    // Credulity: of what they were only told, how much they took along with its reason. Skepticism: of what they believe about others, how much is that others keep things another way. Reflexivity: how much of their belief is about themselves, and how much they have gone back over.
    credulity: clamp((heard.length ? heard.filter(s => s.explanationHeld).length / heard.length : 0.5) + 0.04 * Math.min(6, p.canon?.myth ?? 0) - 0.03 * Math.min(6, p.canon?.disputes ?? 0)),
    skepticism: clamp(5 * posits.filter(x => x.aboutId !== p.id && x.state === 'kept-other-way').length / (posits.filter(x => x.aboutId !== p.id).length || 1) + 0.04 * Math.min(6, p.canon?.disputes ?? 0)),
    anticipation: anticipationOf(p),
    reflexivity: clamp(0.5 * clamp(4 * posits.filter(x => x.aboutId === p.id).length / (posits.length || 1)) + 0.5 * clamp(rehearsed / 150) + 0.04 * Math.min(6, p.canon?.manual ?? 0)),
    };
  // what her reactions have left on the lens (native-film.ts): the same world is taken in differently by those it has marked differently
  if (p.film || p.core) for (const k of LENS_FACETS) { const f = (p.film?.[k] ?? 0) + (p.core?.[k] ?? 0); if (f) out[k] = clamp(out[k] + f); }
  return out;
}

const lastWound = (w: NativeCivilization, p: NativePerson, within = 100000) => {
  const ev = w.lifeEvents ?? [];
  for (let i = ev.length - 1; i >= 0 && i >= ev.length - 600; i--) { const l = ev[i]!; if (w.ticks - l.tick > within) break; if (l.kind === 'wound' && l.personId === p.id) return l; }
  return undefined;
};

/** One solitary moment, if this person has one now. */
export function innerLife(w: NativeCivilization, p: NativePerson, index: ReadonlyMap<string, NativeReceipt>) {
  if (p.diedAt !== undefined || !p.stories.length) return;
  const L = lensOf(w, p);
  if (u(w, `${w.ticks}:${p.id}`) >= INNER_BASE + INNER_SPAN * L.retention) return;
  const wound = (p.scars ?? 0) > 0.02 ? lastWound(w, p) : undefined;
  const wBrood = wound ? (p.scars ?? 0) * 8 * (1 - L.security) : 0, wAnt = 0.5, wRecall = 1 + L.reflexivity;
  const pick = u(w, `${w.ticks}:${p.id}:kind`) * (wBrood + wAnt + wRecall);
  if (pick < wBrood && wound) { p.mood = clamp((p.mood ?? 0) - 0.02 * (1 - L.security), -1, 1); noteLife(w, 'brood', p, p.scars ?? 0, undefined, wound.id); return; }
  if (pick < wBrood + wAnt) {
    const eps = w.episodes; let last: NativeReceipt | undefined;
    for (let i = eps.length - 1; i >= 0 && i >= eps.length - 400; i--) { const e = eps[i]!; if (e.actor === p.id || e.listener === p.id) { last = e; break; } }
    if (last) { p.mood = clamp((p.mood ?? 0) + (last.success ? 0.01 : -0.01), -1, 1); noteLife(w, 'anticipate', p, last.success ? 1 : -1, last.actor === p.id ? last.listener : last.actor, last.id); }
    return;
  }
  // Recall: of a few stories that come to mind, the most salient (rehearsed before, a failure, or only heard) is gone over.
  const rh = p.rehearsed ?? (p.rehearsed = {});
  let best: { s: typeof p.stories[number]; score: number } | undefined;
  for (let k = 0; k < 6; k++) {
    const s = p.stories[Math.floor(u(w, `${w.ticks}:${p.id}:c${k}`) * p.stories.length)]; if (!s) continue;
    const e = index.get(s.episodeId), score = 1 + 0.5 * (rh[s.id] ?? 0) + (e && !e.success ? 1.5 * (1 - L.security) + 0.5 : 0) + (s.kind === 'received' ? 0.3 * L.credulity : 0) + u(w, `${w.ticks}:${p.id}:t${k}`);
    if (!best || score > best.score) best = { s, score };
  }
  if (!best) return;
  const s = best.s, n = rh[s.id] ?? 0; rh[s.id] = n + 1;
  // Reconstruction: protected by a good memory and by rehearsal.
  const drift = DRIFT * (1 - L.retention) / (1 + n);
  if (u(w, `${w.ticks}:${p.id}:drift`) < drift) {
    // Stories are shared with the earlier world state, so a rebuilt one replaces the old rather than editing it.
    const at = p.stories.indexOf(s);
    if (s.explanationHeld) p.stories[at] = { ...s, explanationHeld: false };
    else if (s.retainedForm.length > 1) { const i = Math.floor(u(w, `${w.ticks}:${p.id}:swap`) * (s.retainedForm.length - 1)); const f = [...s.retainedForm]; [f[i], f[i + 1]] = [f[i + 1]!, f[i]!]; p.stories[at] = { ...s, retainedForm: f }; }
  }
  noteLife(w, 'recall', p, n + 1, undefined, s.id);
}

/** Who else at the site saw this contact (recorded on the contact, so the beliefs they formed can be regenerated from it). */
export function pickWitnesses(w: NativeCivilization, e: NativeReceipt, alive: readonly NativePerson[], siteId: string): string[] {
  const out: string[] = [];
  for (const q of alive) {
    if (q.id === e.actor || q.id === e.listener || q.siteId !== siteId) continue;
    if (u(w, `${e.id}:witness:${q.id}`) < WITNESS_CHANCE) out.push(q.id);
    if (out.length >= WITNESS_MAX) break;
  }
  return out;
}

/** A person wounded lately warns the partner they are with; the partner attends more closely after. */
export function warn(w: NativeCivilization, from: NativePerson, to: NativePerson, e: NativeReceipt) {
  const wound = (from.scars ?? 0) > 0 ? lastWound(w, from, WARN_WINDOW) : undefined;
  if (!wound || wound.value < WARN_MIN_SEVERITY || u(w, `${e.id}:warn`) >= WARN_CHANCE) return;
  lean(w, to, 'sensing', 0.01 * wound.value);
  noteLife(w, 'warn', from, wound.value, to.id, e.id);
}
