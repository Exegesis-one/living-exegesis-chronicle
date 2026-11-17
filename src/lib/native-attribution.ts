// Cause attribution: nobody is told why she was hurt. When harm comes she picks a cause from what was near it: the
// thing that really did it, if it is the kind of thing a person can see (a beast, a cold wind, her own thirst, and far
// less a foul spring); the place she was in; or someone she had lately been with, the more readily the more she holds
// against them. The pick is hers whether or not it is right. What she believes is what she expects (so she guards
// against it), what she tells (her fables name her cause), and, when the cause she names is a person, a grudge. A
// belief that fails (she took care against it and was hurt anyway) weakens. The true cause is kept on the event only
// so that the engine can be measured against it. Rates are bounded engine hypotheses; the draws come from their own stream.
import { hash, rng } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lensOf } from './native-inner';
import { noteLife } from './native-power';
import { occasion, guardOf, FIRM } from './native-expect';
import { slight, grudgeOf } from './native-grievance';
import { juvenile } from './native-grammar';

export const flags = { attribute: true };
/** How plainly each real cause shows itself to the one it hurts; children read it less well; the weight of blaming the place; of blaming someone near (before her grudge); the grudge she holds on the one she blames; how far a failed guard is held against the belief. */
export const OBSERVABLE: Record<string, number> = { exposure: 0.7, 'the hunt': 0.9, thirst: 0.9, 'foul water': 0.12 };
export const CHILD_READS = 0.6, PLACE_W = 0.1, NEAR_W = 0.08, BLAME = 0.1, RECENT = 200;
const GUARDED = 0.1;

/** What she takes the cause to be: the true one, `place:<site>` or `person:<id>`. */
export function attribute(w: NativeCivilization, p: NativePerson, truth: string): string {
  if (!flags.attribute) return truth;
  const r = rng(hash(`${w.descent.seed}:attr:${w.ticks}:${p.id}:${truth}`)), L = lensOf(w, p), eps = w.episodes;
  let near: string | undefined;
  for (let i = eps.length - 1; i >= 0 && i >= eps.length - 400 && !near; i--) { const e = eps[i]!; if (w.ticks - e.tick > RECENT) break; const o = e.actor === p.id ? e.listener : e.listener === p.id ? e.actor : undefined; if (o && w.people.some(x => x.id === o && x.diedAt === undefined && x.siteId === p.siteId)) near = o; }
  const wTrue = (OBSERVABLE[truth] ?? (truth.startsWith('life:') ? 0.9 : truth.startsWith('food:') ? 0.35 : 0.3)) * (juvenile(p, w.ticks) ? CHILD_READS : 1), wPlace = PLACE_W + 0.3 * L.openness, wNear = near ? NEAR_W + 1.2 * grudgeOf(p, near) + 0.4 * Math.max(0, -(w.affinity?.[`${p.id}>${near}`] ?? 0)) : 0;
  let x = r() * (wTrue + wPlace + wNear); if ((x -= wTrue) < 0) return truth; if ((x -= wPlace) < 0) return `place:${p.siteId}`; return `person:${near}`;
}

/** Someone is harmed by `truth`. She names a cause; the event records both; she comes to expect harm from what she named, holds a grudge against a person she blamed, and a guard that failed her loses its hold. */
export function harmed(w: NativeCivilization, p: NativePerson, value: number, truth: string) {
  const said = attribute(w, p, truth);
  // She had been careful of something else, and was hurt anyway.
  if (said !== truth) for (const k of Object.keys(p.expect ?? {})) { if (!k.endsWith('>harm')) continue; const c = k.slice(0, -5); if (c !== said && c !== truth && (p.expect![k]!.s >= FIRM) && guardOf(p, c) >= GUARDED) { occasion(w, p, c, 'harm', false); break; } }
  noteLife(w, 'wound', p, value, undefined, `cause:${truth}`, said);
  occasion(w, p, said, 'harm', true);
  if (said.startsWith('person:')) slight(w, p, said.slice(7), BLAME * value, `wound:${w.ticks}:${p.id}`);
}

export interface AttributionReport { harms: number; right: number; blamedPlace: number; blamedPerson: number; byCause: Record<string, { n: number; right: number }>; children: { n: number; right: number }; adults: { n: number; right: number }; fableLines: number; fableRight: number }
export function attributionReport(w: NativeCivilization): AttributionReport {
  const out: AttributionReport = { harms: 0, right: 0, blamedPlace: 0, blamedPerson: 0, byCause: {}, children: { n: 0, right: 0 }, adults: { n: 0, right: 0 }, fableLines: 0, fableRight: 0 }, by = new Map(w.people.map(p => [p.id, p]));
  const truth = new Map<string, string>();
  for (const e of w.lifeEvents ?? []) {
    if (e.kind !== 'wound' || !e.ref?.startsWith('cause:') || !e.said) continue; const t = e.ref.slice(6), ok = e.said === t; truth.set(e.id, t);
    out.harms++; if (ok) out.right++; else if (e.said.startsWith('place:')) out.blamedPlace++; else out.blamedPerson++;
    const c = (out.byCause[t] ??= { n: 0, right: 0 }); c.n++; if (ok) c.right++;
    const p = by.get(e.personId), g = p && juvenile(p, e.tick) ? out.children : out.adults; g.n++; if (ok) g.right++;
  }
  for (const t of w.codex ?? []) if (t.kind === 'fable') for (const l of t.lines) if (l.fb?.k === 'harm' && truth.has(l.contactId)) { out.fableLines++; if (l.fb.cause === truth.get(l.contactId)) out.fableRight++; }
  return out;
}
