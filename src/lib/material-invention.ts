// Crisis-driven material invention. A resident invents only when something that really happened to them
// (their own life log) surprised them past their gene-network threshold τ; they then try up to their
// rollout budget of pairings from materials their world and ground actually afford, and keep the pairing
// that best answers that stress. Nothing is assigned by role. Pure, deterministic, derived, never saved.
import { hash, rng } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { LifeEvent } from './livelihood';
import { planetaryAffordanceOf } from './planetary-affordance';
import { residentRuntime } from './grn';

export type Stress = 'cold' | 'wound' | 'hunger' | 'flood' | 'burden' | 'threat';
const STRESS: [Stress, RegExp, number][] = [
  ['wound', /wound|hurt|cut|bled|blood|injur|struck|bitten|fell/i, 0.9],
  ['threat', /fight|attack|threat|rob|stole|thief|beast|wolf|predator|quarrel/i, 0.8],
  ['hunger', /hunger|hungry|starv|lean|famine|empty|short of food|no food/i, 0.75],
  ['cold', /cold|frost|snow|wind|storm|freez|rain|chill/i, 0.7],
  ['flood', /flood|water rose|drown|wet|mud|river/i, 0.7],
  ['burden', /carry|haul|load|heavy|harvest|gather|stores/i, 0.5],
];
/** What each stress asks of an object: the geometry that relieves it and where on the body it sits. */
const ANSWER: Record<Stress, { geometry: string; anchor: string; job: string; wants: string[] }> = {
  wound: { geometry: 'layered plate', anchor: 'torso', job: 'turns a blow', wants: ['rigid', 'binding'] },
  threat: { geometry: 'weighted point', anchor: 'hand', job: 'keeps danger at reach', wants: ['rigid', 'edge'] },
  hunger: { geometry: 'broad scoop', anchor: 'hand', job: 'digs out buried food', wants: ['rigid', 'fibre'] },
  cold: { geometry: 'wrapped sheet', anchor: 'shoulders', job: 'holds body heat', wants: ['sheet', 'fibre'] },
  flood: { geometry: 'sealed sole', anchor: 'feet', job: 'keeps the wet out', wants: ['sealant', 'sheet'] },
  burden: { geometry: 'woven sling', anchor: 'back', job: 'spreads a load', wants: ['fibre', 'binding'] },
};
type Quality = 'rigid' | 'edge' | 'fibre' | 'sheet' | 'binding' | 'sealant';
interface Mat { name: string; q: Quality[] }

/** Materials this world's planet and this resident's ground afford. */
export function materialsAt(s: AmnesiacState, c: CharacterCard): Mat[] {
  const pav = planetaryAffordanceOf(s), out: Mat[] = [];
  const mineral: Record<string, Mat[]> = {
    'silica-heavy': [{ name: 'glassy flake', q: ['edge', 'rigid'] }],
    'ferrous-alkaline': [{ name: 'red ironstone', q: ['rigid', 'edge'] }],
    'evaporite-brine': [{ name: 'salt-hardened crust', q: ['rigid', 'sealant'] }],
    'carbon-neutral': [{ name: 'charred root', q: ['rigid'] }],
  };
  const fluid: Record<string, Mat[]> = {
    'aqueous-rapid': [{ name: 'reed stalk', q: ['fibre', 'binding'] }, { name: 'river clay', q: ['sealant'] }],
    'viscous-hydrocarbon': [{ name: 'tar', q: ['sealant', 'binding'] }],
    'ammoniacal': [{ name: 'pale membrane', q: ['sheet'] }],
    'vapor-sparse': [{ name: 'dry husk', q: ['fibre'] }],
  };
  out.push(...(mineral[pav.mineralPrecipitation] ?? []), ...(fluid[pav.fluidMedium] ?? []));
  out.push({ name: 'hide', q: ['sheet', 'binding'] }, { name: 'bone', q: ['rigid', 'edge'] });
  const home = s.places.find(p => p.id === c.communityId) ?? s.places[0];
  const t = home?.terrain ?? '';
  if (/forest|wood/.test(t)) out.push({ name: 'bark', q: ['sheet', 'fibre'] }, { name: 'hardwood', q: ['rigid'] });
  if (/marsh|river|coast|sea|lake/.test(t)) out.push({ name: 'rush', q: ['fibre', 'binding'] });
  if (/mountain|hill|rock/.test(t)) out.push({ name: 'slate', q: ['rigid', 'edge'] });
  if (/plain|field|meadow/.test(t)) out.push({ name: 'grass twist', q: ['fibre', 'binding'] });
  return out;
}

export interface Invention { name: string; stress: Stress; materials: string[]; geometry: string; anchor: string; job: string; crisis: LifeEvent; surprise: number; tried: number }

/** Every invention this resident's own crises produced, oldest first (at most one per stress kind). */
export function inventionsOf(s: AmnesiacState, c: CharacterCard): Invention[] {
  const { rt } = residentRuntime(s, c), mats = materialsAt(s, c), seen = new Set<Stress>(), out: Invention[] = [];
  for (const e of [...(c.life?.log ?? [])].sort((a, b) => a.tick - b.tick)) {
    const hit = STRESS.find(([, re]) => re.test(e.text)); if (!hit) continue;
    const [stress, , base] = hit; if (seen.has(stress)) continue;
    const r = rng(hash(`${c.id}:invent:${e.tick}:${stress}`));
    const surprise = base + 0.5 * r();
    if (surprise <= rt.tau) continue; // not surprised enough to change anything
    const a = ANSWER[stress]; let best: { m: Mat[]; score: number } | null = null, tried = 0;
    for (let i = 0; i < rt.rollouts && mats.length; i++, tried++) {
      const m1 = mats[Math.floor(r() * mats.length)]!, m2 = mats[Math.floor(r() * mats.length)]!;
      const pair = m1 === m2 ? [m1] : [m1, m2];
      const score = a.wants.filter(w => pair.some(m => m.q.includes(w as Quality))).length + r() * 0.1;
      if (!best || score > best.score) best = { m: pair, score };
      if (best.score >= a.wants.length) break;
    }
    if (!best) continue;
    seen.add(stress);
    out.push({ name: `${best.m.map(m => m.name).join('-and-')} ${a.geometry}`, stress, materials: best.m.map(m => m.name), geometry: a.geometry, anchor: a.anchor, job: a.job, crisis: e, surprise, tried: tried + 1 });
  }
  return out;
}
