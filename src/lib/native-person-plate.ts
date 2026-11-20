import type { NativeCivilization, NativePerson } from './native-civilization';
import { bodyPlanOf } from './native-bodyplan';
import { lookAt, looksOf, type Look } from './native-appearance';
import { reproductiveMorphology } from './reproductive-morphology';
import { portraitState } from './native-portrait-state';
import { plateOf } from './portrait-view';

/** Low-detail scene plate; shares the inspected portrait's exact causal inputs.
 * No stock human, inferred equipment or invented scars on alternate maps. */
export function personPlateOf(world: NativeCivilization, person: NativePerson, look?: Look, tick = world.ticks) {
  const plan = bodyPlanOf(world, person.ancestorId); if (!plan) return null;
  const state = portraitState(world, person, tick), rm = reproductiveMorphology(world, person);
  return plateOf(person.id, plan, lookAt(person, look ?? looksOf(world).get(person.id), state.at), {
    display: rm?.display ?? 0, investment: rm?.investment ?? 0,
    organ: rm?.organ, care: rm?.care, female: person.sex === 'female',
    aged: state.aged, ...(state.tool ? { tool: state.tool } : {}),
  });
}