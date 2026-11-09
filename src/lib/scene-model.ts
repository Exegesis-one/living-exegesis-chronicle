// Model-theoretic grounding (after Tarski): an everyday question is a sentence whose truth is
// settled by the resident's present world model M — weather, what they are doing, who is beside
// them, what they hold and how they fare — never by walking dictionary links from its words.
// `sceneOf` builds M; `satisfy` interprets the sentence against it and returns a claim with the
// ground that makes it true or false, so the reply can always say *why*. Pure; nothing saved.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { activityOf, type Activity } from './pastime';
import { humidity, weatherAt, type Weather } from './hydrology';
import { ownedItems } from './inventory';
import { lifeOf, type Material } from './livelihood';

export interface Scene {
  weather: Weather; activity: Activity; settlement: string;
  /** Residents of the same community at the same spot this hour. */
  beside: string[];
  items: string[]; stores: Partial<Record<Material, number>>;
  food: number; morale: number; coins: number;
}
export interface Satisfaction { predicate: string; holds: boolean | undefined; claim: string; ground: string; polar: boolean }

const nameOf = (c?: CharacterCard) => c?.entries.find(e => e.field === 'Name')?.value ?? 'someone';
const SKY_WORD: Record<Weather['sky'], string> = { fair: 'the sky is fair', mist: 'there is mist in the low ground', drizzle: 'a thin drizzle is falling', rain: 'it is raining steadily', gale: 'a hard gale is blowing', frost: 'there is frost on the ground', snow: 'snow is falling' };

export function sceneOf(s: AmnesiacState, c: CharacterCard): Scene {
  const activity = activityOf(s, c);
  const g = s.world?.communities.find(x => x.id === c.communityId);
  const beside = s.characters.filter(x => x.id !== c.id && !x.diedAt && x.communityId && x.communityId === c.communityId && activityOf(s, x).place === activity.place).map(x => nameOf(x));
  const life = lifeOf(c);
  // This resident's own community sits on real ground, so its weather is drawn with that ground's
  // humidity — a marsh commons gets rain and drizzle more often than a dry upland one.
  const site = s.world?.infill.find(p => p.id === g?.siteId);
  const wet = site ? humidity(site, s.world!.infill, s.worldSeed ?? 0) : 0.5;
  return {
    weather: weatherAt(s.world?.ticks ?? 0, s.worldSeed ?? 0, wet), activity, settlement: g?.name ?? 'this place', beside,
    items: ownedItems(s, { kind: 'character', id: c.id }).map(i => i.name), stores: life.stores, food: life.food, morale: life.morale, coins: life.coins ?? 0,
  };
}

const norm = (t: string) => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z'\s?]/g, ' ').replace(/\s+/g, ' ').trim();
const POLAR = /^(is|are|was|do|does|did|have|has|can|could|will|would|am)\b/;

/** Interpret one sentence in the scene. Undefined when no predicate of the model is named. */
export function satisfy(scene: Scene, text: string): Satisfaction | undefined {
  const t = norm(text), polar = POLAR.test(t), w = scene.weather, sky = SKY_WORD[w.sky];
  const wet = ['rain', 'drizzle', 'snow'].includes(w.sky);
  const out = (predicate: string, holds: boolean | undefined, claim: string, ground: string): Satisfaction => ({ predicate, holds, claim, ground, polar });
  if (/\b(rain(ing|y)?|wet|pour(ing)?|drizzl\w*)\b/.test(t)) return out('raining', wet && w.sky !== 'snow', wet && w.sky !== 'snow' ? 'it is wet today' : 'it is dry enough', sky);
  if (/\bsnow(ing|y)?\b/.test(t)) return out('snowing', w.sky === 'snow', w.sky === 'snow' ? 'there is snow' : 'there is no snow', w.sky === 'snow' ? `it is ${w.season} and ${sky}` : `it is ${w.season} and ${sky}`);
  if (/\b(cold|freezing|chilly|frost\w*)\b/.test(t)) return out('cold', w.temperature < 0.35, w.temperature < 0.35 ? 'it is cold' : 'it is not so cold', `it is ${w.season} and ${sky}`);
  if (/\b(hot|warm|sunny|sun out|nice day|fine day|good weather|weather)\b/.test(t)) return out('fair', w.sky === 'fair' && w.temperature >= 0.45, w.sky === 'fair' ? (w.temperature >= 0.6 ? 'it is a warm day' : 'it is a fair day') : 'it is not much of a day', `${sky}, with the wind from the ${w.windName}`);
  if (/\b(windy|wind|gale|breez\w*|blowing)\b/.test(t)) return out('windy', w.strength > 0.55, w.strength > 0.55 ? 'the wind is strong' : 'the wind is light', `it comes from the ${w.windName}`);
  if (/\b(busy|working|at work)\b/.test(t) || /^what are you (doing|up to)\b/.test(t)) return out('working', scene.activity.working, scene.activity.working ? 'I am working' : 'I am not at work just now', scene.activity.doing.includes(scene.activity.place) ? `I am ${scene.activity.doing}` : `I am ${scene.activity.doing} by ${scene.activity.place}`);
  if (/\b(hungry|starving|eaten|fed)\b/.test(t)) return out('hungry', scene.food <= 1, scene.food <= 1 ? 'I am hungry' : 'I have eaten well enough', scene.food <= 1 ? 'my store is nearly empty' : `I have ${scene.food > 3 ? 'plenty' : 'enough'} put by`);
  if (/\b(tired|weary|happy|sad|alright|all right|okay|ok)\b/.test(t) && /\byou\b/.test(t)) return out('well', scene.morale >= 3, scene.morale >= 3 ? 'I am well enough' : 'I am worn down', scene.morale >= 3 ? 'the days have gone tolerably' : 'the days have been hard on me');
  if (/\b(alone|anyone (else )?(here|with you|around)|who(?:'s| is) (here|with you|around)|by yourself)\b/.test(t)) {
    const n = scene.beside.length, list = scene.beside.slice(0, 3).join(' and ');
    const asksCompany = /\b(anyone|who)\b/.test(t);
    return out(asksCompany ? 'company' : 'alone', asksCompany ? n > 0 : n === 0, n ? `I am not alone` : 'I am alone here', n ? `${list} ${n === 1 ? 'is' : 'are'} by ${scene.activity.place} with me` : `no one else is by ${scene.activity.place} this hour`);
  }
  if (/^where (are we|is this|am i)\b|\bwhat place is this\b/.test(t)) return out('place', true, `we are in ${scene.settlement}`, `I am by ${scene.activity.place}`);
  if (/\bmoney|coins?\b/.test(t) && /\b(have|got|any)\b/.test(t)) return out('coins', scene.coins > 0, scene.coins > 0 ? `I have ${scene.coins} coin${scene.coins === 1 ? '' : 's'}` : 'I have no coin', scene.coins > 0 ? 'I keep them close' : 'what I earn goes into food');
  const own = t.match(/\b(?:do you have|have you got|have you any|got any|do you own|do you carry)\s+(?:a |an |any |some |the )?([a-z]+)/)?.[1];
  if (own) {
    const stem = own.replace(/s$/, '');
    const item = scene.items.find(n => n.toLowerCase().includes(stem));
    const mat = (Object.keys(scene.stores) as Material[]).find(k => k.startsWith(stem) && (scene.stores[k] ?? 0) > 0);
    if (item) return out('has', true, `I have ${item}`, 'it is among my things');
    if (mat) return out('has', true, `I have some ${mat}`, `there is ${scene.stores[mat]} measure${scene.stores[mat] === 1 ? '' : 's'} in my store`);
    return out('has', false, `I have no ${own}`, scene.items.length ? `what I own is ${scene.items.slice(0, 2).join(' and ')}` : 'I own very little');
  }
  return undefined;
}

/** Polar questions are answered by truth value first, then the ground. */
export const verdict = (x: Satisfaction) => !x.polar || x.holds === undefined ? '' : x.holds ? 'Yes. ' : 'No. ';
