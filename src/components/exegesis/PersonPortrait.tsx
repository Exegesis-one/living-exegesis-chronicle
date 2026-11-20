import { useMemo } from 'react';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import { lookAt, looksOf, type Appearance } from '@/lib/native-appearance';
import { bodyPlanOf } from '@/lib/native-bodyplan';
import { reproductiveMorphology } from '@/lib/reproductive-morphology';
import { woodblockPair } from '@/lib/person-woodblock';
import { PersonWoodblock } from './PersonWoodblock';
import { portraitState } from '@/lib/native-portrait-state';

/** An interpretation in planar carved blocks, never a rotating model or new history. */
export function PersonPortrait({ world, person, app, compact = false }: { world: NativeCivilization; person: NativePerson; app?: Appearance | undefined; compact?: boolean }) {
  const plan = useMemo(() => bodyPlanOf(world, person.ancestorId), [world, person.ancestorId]);
  const state = useMemo(() => portraitState(world, person), [world, person]);
  const inherited = useMemo(() => app ?? lookAt(person, looksOf(world).get(person.id), state.at), [app, world, person, state.at]);
  const pair = useMemo(() => { if (!plan) return null; const rm = reproductiveMorphology(world, person); return woodblockPair(plan, inherited, { display: rm?.display ?? 0, investment: rm?.investment ?? 0, ...(rm ? { organ: rm.organ, care: rm.care } : {}), aged: state.aged, ...(state.tool ? { tool: state.tool } : {}) }); }, [world, person, plan, inherited, state]);
  if (!pair) return <p className="native-subtitle">This world recorded no body for its people.</p>;
  return <figure className="person-portrait" aria-label={`Portrait of ${person.name}`} title={`${Math.round(state.age)} years${state.parents.length ? ` · Child of ${state.parents.map(p => p.name).join(' and ')}` : ''}${state.wounds.length ? ` · ${state.wounds.length} recorded harms; physical locations unknown` : ''}`}>
    <div className="person-portrait-pair">
      <PersonWoodblock plate={pair.body} label={`Full body of ${person.name}`} />
      {pair.face && <PersonWoodblock plate={pair.face} label={`Detailed face of ${person.name}`} />}
    </div>
    {!compact && <figcaption>{Math.round(state.age)} years{state.parents.length > 0 && ` · Child of ${state.parents.map(p => p.name).join(' and ')}`}</figcaption>}
  </figure>;
}
