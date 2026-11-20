import type { NativeCivilization, NativePerson } from './native-civilization';
import { LEARNING_PERIOD } from './native-power';
import { hash } from './library';

/** Read-time illustration inputs only. Founder age uses the exact senescence posit,
 * not a new birthday. The aggregate `scars` also contains inherited hardship: it
 * cannot establish a cut, its location, a missing part or a tattoo. */
export function portraitState(w: NativeCivilization, p: NativePerson, tick = w.ticks) {
  const at = Math.min(tick, w.ticks, p.diedAt ?? w.ticks);
  const birth = p.bornAt ?? -(LEARNING_PERIOD + hash(`${p.id}:age`) % (2 * LEARNING_PERIOD));
  const age = Math.max(0, (at - birth) * 15 / LEARNING_PERIOD);
  const wounds = (w.lifeEvents ?? []).filter(e => e.personId === p.id && e.kind === 'wound' && e.tick <= at);
  const tool = (w.works?.artifacts ?? []).filter(a => a.holder === p.id && a.tick <= at && a.worn < 1 && a.uses > 0)
    .sort((a, b) => b.uses - a.uses || a.id.localeCompare(b.id))[0];
  return { at, age, aged: Math.max(0, Math.min(1, (age - 40) / 45)),
    wounds, tool, parents: (p.parentIds ?? []).map(id => w.people.find(q => q.id === id)).filter(q => q !== undefined) };
}