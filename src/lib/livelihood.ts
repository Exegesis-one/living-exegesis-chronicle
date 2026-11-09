// Background livelihoods: drives, needs, gathering, crafting, sharing, barter and evolving tales.
// Pure and deterministic (seeded by tick and ids); no AI. All fields are optional so old saves load.
import { hash, motifs, type Motif } from './library';
import type { AmnesiacState, CharacterCard, Citation, JournalEntry } from './amnesiac';
import { nicheOf } from './niche';
import { DEFAULT_FOOD } from './materials-science';
import { resourcesAt } from './living-natural-history';
import { depletion } from './becoming';
import { adoptedReplicators, techniqueOutcome } from './replicators';
import { observanceAt, culturalAlignment } from './cultural-effects';
import { activeApparatusEffects } from './functional-niches';

export type Drive = 'provision' | 'mastery' | 'kinship' | 'autonomy' | 'reverence' | 'restitution';
export type Material = 'fish' | 'grain' | 'meat' | 'herbs' | 'timber' | 'stone' | 'clay' | 'fleece' | 'pelt' | 'goods';
export const FOODS: Material[] = ['fish', 'grain', 'meat', 'herbs'];
export interface LifeEvent { tick: number; kind: 'social' | 'environment' | 'craft' | 'barter' | 'tale'; text: string; withId?: string }
/** Saved per resident: what they hold, how they fare, and what has happened to them lately. */
/** A tale a person knows: who told it, whether they hold it true, and the part they take to heart. */
export interface StoryKnown { text: string; fromId?: string; tick: number; held: 'believes' | 'doubts' | 'in part'; tenet: string }
export interface Livelihood { drive: Drive; food: number; morale: number; stores: Partial<Record<Material, number>>; log: LifeEvent[]; tales?: string[]; stories?: StoryKnown[]; possessions?: string[]; coins?: number; inventorySeeded?: boolean; itemTick?: number; /** 0..100, read by mortality.ts; absent means the default (see vitalityOf there). */ vitality?: number }
export const MAX_STORIES = 6;
export const MAX_POSSESSIONS = 5;
/** What each trade's hands make from spare raw stuff; names a real possession instead of abstract goods. */
export const WARES: Record<Material, string[]> = {
  timber: ['an ash-handled mallet', 'a bentwood creel', 'a carved bowl'], stone: ['a whetstone', 'a quern stone', 'a marked boundary stone'],
  clay: ['a glazed jar', 'a lamp of fired clay', 'a set of loom weights'], fleece: ['a felted cloak', 'a hank of spun yarn', 'a woven blanket'],
  pelt: ['a tanned jerkin', 'a hide satchel', 'a pair of fur gloves'], fish: ['a smoked side of fish'], grain: ['a sack of meal'], meat: ['a cured ham'], herbs: ['a bundle of dried simples'], goods: ['a trade token'],
};
const DRIVE_MOTIF: Record<Drive, Motif[]> = { provision: ['power'], mastery: ['memory'], kinship: ['memory', 'water'], autonomy: ['power', 'water'], reverence: ['faith'], restitution: ['power', 'memory'] };
/** Whether a listener takes a tale to heart: their drive, their bond with the teller, and how hungry or bitter they are. */
export function judgeTale(tale: string, listener: CharacterCard, tellerId: string): StoryKnown['held'] {
  const fit = motifs(tale).filter(m => DRIVE_MOTIF[lifeOf(listener).drive].includes(m)).length;
  const trust = listener.bonds?.[tellerId] ?? 0;
  const score = fit * 2 + trust - (lifeOf(listener).morale < 2 ? 1 : 0);
  return score >= 2 ? 'believes' : score <= -1 ? 'doubts' : 'in part';
}
/** The part of a tale someone takes as true: the whole moral if they believe, only the event if they half-believe. */
export function tenetOf(tale: string, held: StoryKnown['held']): string {
  const [event, moral] = tale.split(/ — as [^,]+, /);
  return held === 'believes' ? (moral ? `${event!.trim()}, ${moral}` : event!.trim()) : held === 'in part' ? event!.trim() : `not that ${event!.trim().replace(/^./, m => m.toLowerCase())}`;
}
/** The tale a person most holds to, used as a reason in talk and councils. */
export const creedOf = (c: CharacterCard) => [...(lifeOf(c).stories ?? [])].reverse().find(x => x.held === 'believes') ?? lifeOf(c).stories?.find(x => x.held === 'in part');
/** A belief a community comes to hold once a theme has been told often enough. */
export interface Belief { text: string; motif: Motif; tick: number; citation?: Citation }

export const LIVELIHOOD_STEPS = 2;
export const RESIDENTS_PER_STEP = 4;
export const MAX_LIFE_LOG = 8;
export const BELIEF_THRESHOLD = 3;
export const DRIVE_LABEL: Record<Drive, string> = {
  provision: 'to keep the stores full before the lean season', mastery: 'to perfect the work of their hands',
  kinship: 'to keep their own fed and safe', autonomy: 'to answer to no reeve or toll',
  reverence: 'to keep the old stories and sacred ground', restitution: 'to have back what was taken from them',
};
const DRIVE_CUES: [Drive, RegExp][] = [
  ['provision', /bread|food|hunger|famine|harvest|grain|eat|feast|store/i], ['kinship', /mother|father|child|brother|sister|friend|love|home/i],
  ['autonomy', /free|wander|alone|wild|escape|liberty|far/i], ['reverence', /god|pray|holy|spirit|saint|grave|ghost|church/i],
  ['restitution', /lost|stole|wrong|revenge|debt|ruin|curse/i], ['mastery', /work|art|skill|labour|build|craft|make/i],
];
const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'A neighbour';
const tradeOf = (c: CharacterCard) => (c.entries.filter(e => e.field === 'Occupation').at(-1)?.value ?? 'neighbour').toLowerCase();

/** The drive comes from the person's own formative reading, so it never changes between reloads. */
export function driveOf(c: CharacterCard): Drive {
  if (c.life?.drive) return c.life.drive;
  const text = `${c.memory?.text ?? ''} ${c.entries.find(e => e.field === 'Name')?.citation.text ?? ''}`;
  return DRIVE_CUES.find(([, re]) => re.test(text))?.[0] ?? (['mastery', 'provision', 'kinship', 'autonomy', 'reverence', 'restitution'] as Drive[])[hash(c.id) % 6]!;
}
export const lifeOf = (c: CharacterCard): Livelihood => c.life ?? { drive: driveOf(c), food: DEFAULT_FOOD, morale: 3, stores: {}, log: [] };

export interface Mood { sustenance: 'abundant' | 'satisfied' | 'straitened' | 'famished'; morale: 'resolute' | 'content' | 'weary' | 'distressed'; temper: 'composed' | 'wary' | 'aggrieved' | 'desperate' }
export function moodOf(c: CharacterCard): Mood {
  const l = lifeOf(c);
  const grudge = -Object.values(c.bonds ?? {}).filter(v => v < 0).reduce((a, b) => a + b, 0);
  return {
    sustenance: l.food >= 6 ? 'abundant' : l.food >= 3 ? 'satisfied' : l.food >= 1 ? 'straitened' : 'famished',
    morale: l.morale >= 5 ? 'resolute' : l.morale >= 3 ? 'content' : l.morale >= 1 ? 'weary' : 'distressed',
    temper: l.food <= 0 ? 'desperate' : grudge >= 3 ? 'aggrieved' : grudge >= 1 || l.morale < 2 ? 'wary' : 'composed',
  };
}

/** What a trade gathers, adjusted by the ground under the settlement and the animals that live there. */
export function gatherFor(trade: string, terrain: string, fauna?: string): Material[] {
  const t = trade.toLowerCase();
  const out: Material[] = [...(nicheOf(t)?.gathers ?? [])];
  if (out.length) return out;
  if (/net|fish|harbour|sail/.test(t)) out.push('fish');
  if (/wood|carpent|charcoal/.test(t)) out.push('timber');
  if (/mason|stone/.test(t)) out.push('stone');
  if (/clay|potter|well/.test(t)) out.push('clay');
  if (/herd|weaver/.test(t)) out.push('fleece');
  if (/hunt|tanner/.test(t)) out.push('pelt', 'meat');
  if (/forag|garden|heal/.test(t)) out.push('herbs');
  if (/baker|miller|provision/.test(t)) out.push('grain');
  if (/coast|water|marsh|stream|river/.test(terrain) && !out.includes('fish')) out.push('fish');
  if (/wood|forest/.test(terrain) && !out.length) out.push('timber');
  if (fauna && !out.includes('meat') && /deer|hare|boar|grouse|duck|pigeon|goat/i.test(fauna)) out.push('meat');
  return out.length ? out : ['grain'];
}

const add = (st: Livelihood['stores'], m: Material, n: number) => ({ ...st, [m]: Math.max(0, (st[m] ?? 0) + n) });
const foodIn = (st: Livelihood['stores']) => FOODS.reduce((n, f) => n + (st[f] ?? 0), 0);
const logOn = (l: Livelihood, e: LifeEvent, retention = 0): Livelihood => ({ ...l, log: [...l.log, e].slice(-(MAX_LIFE_LOG + Math.min(4, Math.floor(retention)))) });
const bond = (c: CharacterCard, id: string, by: number): CharacterCard => ({ ...c, bonds: { ...(c.bonds ?? {}), [id]: Math.max(-5, Math.min(5, (c.bonds?.[id] ?? 0) + by)) } });

const ENVIRONMENT: Record<string, [string, number][]> = {
  high: [['was caught by a gale on the heights and came down chilled', -1], ['found a seam of good stone where the slope had slipped', 1]],
  water: [['watched the water rise over the lower path and lost a morning’s work', -1], ['saw herons return to the reeds, which they took for a good sign', 1]],
  wood: [['lost their way among the trees until dusk', -1], ['found a windfall that would season well', 1]],
  open: [['saw frost take the early shoots', -1], ['had a clear dry day and worked it to the end', 1]],
};
const groundOf = (terrain: string) => /hill|mount|crag|ridge|height|slope/.test(terrain) ? 'high' : /coast|water|marsh|stream|river|lake/.test(terrain) ? 'water' : /wood|forest/.test(terrain) ? 'wood' : 'open';

/** As tales pass from mouth to mouth each teller bends them toward their own trade. */
export function retellTale(tale: string, teller: CharacterCard): string {
  const base = tale.replace(/ — as .*$/, '');
  const flourishes = ['and nothing was the same after', 'and the old ones say it was a warning', 'and some swear it will come again', 'and that is why we keep the custom'];
  return `${base} — as the ${tradeOf(teller)} tells it, ${flourishes[hash(`${teller.id}:${base}`) % flourishes.length]}`;
}
const BELIEFS: Record<Motif, string[]> = {
  water: ['the water keeps what it takes, and must be asked before it is fished', 'no net should be cast on the day of a drowning'],
  memory: ['what is not told aloud is lost, so every hearth owes the past a story', 'the old accounts must be kept, even where they shame us'],
  power: ['no one should hold the common store alone', 'a ruling not spoken before neighbours does not bind'],
  faith: ['the dead are listening, and the boundary stones are theirs', 'a bargain struck before the shrine cannot be broken'],
};

/** One background step of livelihood: a rotating handful of residents gather, eat, craft, trade and tell tales. */
export function growLivelihoods(s: AmnesiacState): AmnesiacState {
  const world = s.world;
  if (!world || world.ticks % LIVELIHOOD_STEPS !== 0) return s;
  const residentIds = new Set(world.communities.flatMap(g => g.residents));
  const residents = s.characters.filter(c => c.communityId && residentIds.has(c.id));
  if (!residents.length) return s;
  const start = (world.ticks / LIVELIHOOD_STEPS) * RESIDENTS_PER_STEP;
  const turn = Array.from({ length: Math.min(RESIDENTS_PER_STEP, residents.length) }, (_, i) => residents[(start + i) % residents.length]!.id);
  const chars = new Map(s.characters.map(c => [c.id, c]));
  const journal: JournalEntry[] = [];
  let communities = world.communities;
  const tick = world.ticks;
  for (const id of turn) {
    let c = chars.get(id)!;
    let l = lifeOf(c);
    const community = communities.find(g => g.id === c.communityId);
    const apparatus = community ? activeApparatusEffects(s, community) : undefined;
    const retention = apparatus?.retention ?? 0;
    const remember = (life: Livelihood, event: LifeEvent, extra = retention) => logOn(life, event, extra);
    const site = world.infill.find(p => p.id === community?.siteId);
    const terrain = site?.terrain ?? 'open';
    const seed = hash(`${id}:${tick}:life`);
    const observance = observanceAt(s, c, tick);
    // Gather by trade and ground; a craftsperson with spare raw stuff makes goods.
    const yields = gatherFor(tradeOf(c), terrain, site?.fauna);
    const got = yields[seed % yields.length]!;
    // A settlement's own inventions make its people's work go further.
    const source = site ? resourcesAt(s, site).find(r => r.value === nicheOf(tradeOf(c))?.resource) : undefined;
    // The land answers what is taken from it: a worked-out source yields less and wears the spirit.
    const spent = source ? depletion(s, community?.id, source.name) : 0;
    const legacyBoost = (community?.techs ?? []).some(t => !t.apparatus && (t.material === got || t.gathers === got)) ? 1 : 0;
    const apparatusBoost = (seed % 1000) / 1000 < (apparatus?.resourceYield ?? 0) ? 1 : 0;
    const amount = Math.max(0, 1 + (seed % 2) + legacyBoost + apparatusBoost - (observance?.workCost ?? 0) - (spent >= 1 ? 1 : 0));
    l = { ...l, stores: add(l.stores, got, amount) };
    if (source && spent >= 1) l = remember({ ...l, morale: Math.max(0, l.morale - 1) }, { tick, kind: 'environment', text: `The ${source.name} near home is worked out; went farther for less` });
    else if (source) l = remember(l, { tick, kind: 'environment', text: `Gathered ${source.value} from ${source.name} through ${tradeOf(c)}'s work` });
    const raw = (Object.keys(l.stores) as Material[]).find(m => !FOODS.includes(m) && m !== 'goods' && (l.stores[m] ?? 0) >= 3);
    if (raw && seed % 3 === 0) {
      const method = adoptedReplicators(s, c).find(n => n.domain === 'technique' && n.payload.trade === tradeOf(c));
      const original = techniqueOutcome(method, seed);
      const outcome = { ...original, cost: Math.max(1, original.cost - ((seed % 1000) / 1000 < (apparatus?.stockSaving ?? 0) ? 1 : 0)) };
      const ware = WARES[raw][seed % WARES[raw].length] ?? 'worked goods';
      l = remember({ ...l, stores: add(add(l.stores, raw, -outcome.cost), 'goods', outcome.goods), morale: Math.max(0, Math.min(6, l.morale + (outcome.goods ? l.drive === 'mastery' ? 2 : 1 : -1))) }, { tick, kind: 'craft', text: outcome.goods ? `Worked ${raw} into ${ware}${outcome.cost < original.cost ? ' using the maintained apparatus' : outcome.cost < 3 ? ' using a stock-saving shortcut' : ''}` : `The shortened ${tradeOf(c)} method spoiled a batch of ${raw}` }, retention);
      if (outcome.goods) l = { ...l, possessions: [...(l.possessions ?? []), ware].slice(-MAX_POSSESSIONS) };
    }
    // Eat from stores, else go hungry.
    const food = FOODS.find(f => (l.stores[f] ?? 0) > 0);
    l = food ? { ...l, stores: add(l.stores, food, -1), food: Math.min(8, l.food + 1) } : { ...l, food: Math.max(0, l.food - 1), morale: Math.max(0, l.morale - 1) };
    if (food && got === food && amount === 2 && site?.fauna && got === 'meat') l = remember(l, { tick, kind: 'environment', text: `Hunted ${site.fauna.toLowerCase()} near ${site.name}` });
    // The ground itself acts on them now and then.
    if (seed % 5 === 0) {
      const options = ENVIRONMENT[groundOf(terrain)]!;
      const [text, by] = options[(seed >>> 3) % options.length]!;
      l = remember({ ...l, morale: Math.max(0, Math.min(6, l.morale + by)) }, { tick, kind: 'environment', text: `${text[0]!.toUpperCase()}${text.slice(1)}${site ? ` at ${site.name}` : ''}` });
    }
    c = { ...c, life: l };
    if (observance) {
      const binding = observance.node.payload.binding;
      l = remember({ ...l, morale: Math.min(6, l.morale + observance.morale) }, { tick, kind: 'social', ...(observance.partnerId ? { withId: observance.partnerId } : {}), text: `Kept the ${observance.node.payload.participation} observance${binding ? ` joined to a received ${binding.domain}` : ''}${observance.workCost ? ' before gathering, leaving less time for work' : ''}` });
      c = { ...c, life: l };
      if (observance.partnerId) c = bond(c, observance.partnerId, 0.25);
    }
    // A neighbour of the same community: share, barter or refuse.
    const reached = site && (apparatus?.tradeReach ?? 0) > 0 ? communities.filter(g => g.id !== community?.id && world.infill.some(p => p.id === g.siteId && Math.hypot(p.x - site.x, p.y - site.y) <= 12 + (apparatus?.tradeReach ?? 0))).flatMap(g => g.residents) : [];
    const neighbours = [...new Set([...(community?.residents ?? []), ...reached])].filter(n => n !== id && chars.has(n));
    const other = neighbours.length ? chars.get(neighbours[seed % neighbours.length]!)! : undefined;
    if (other) {
      let o = other; let ol = lifeOf(o);
      const alignment = culturalAlignment(s, c, o);
      if (alignment !== 0) c = bond(c, o.id, alignment * (0.3 + (apparatus?.coordination ?? 0) * 0.2));
      const need = l.food <= 2 || foodIn(l.stores) === 0;
      const theirFood = FOODS.find(f => (ol.stores[f] ?? 0) >= 2);
      if (need && theirFood && (o.bonds?.[id] ?? 0) >= 1) {
        ol = remember({ ...ol, stores: add(ol.stores, theirFood, -1) }, { tick, kind: 'social', withId: id, text: `Shared ${theirFood} with ${nameOf(c)}, who was short` });
        l = remember({ ...l, stores: add(l.stores, theirFood, 1), morale: Math.min(6, l.morale + 1) }, { tick, kind: 'social', withId: o.id, text: `${nameOf(o)} shared ${theirFood} when my stores ran low` });
        c = bond({ ...c, life: l }, o.id, 1); o = bond({ ...o, life: ol }, id, 1);
      } else if (theirFood) {
        const offer = (Object.keys(l.stores) as Material[]).find(m => m !== theirFood && (l.stores[m] ?? 0) >= 1);
        if (offer) {
          ol = remember({ ...ol, stores: add(add(ol.stores, theirFood, -1), offer, 1) }, { tick, kind: 'barter', withId: id, text: `Traded ${theirFood} to ${nameOf(c)} for ${offer}` });
          l = remember({ ...l, stores: add(add(l.stores, offer, -1), theirFood, 1) }, { tick, kind: 'barter', withId: o.id, text: `Bartered ${offer} for ${nameOf(o)}’s ${theirFood}` });
          c = { ...c, life: l }; o = { ...o, life: ol };
        } else if (need) {
          l = remember({ ...l, morale: Math.max(0, l.morale - 1) }, { tick, kind: 'social', withId: o.id, text: `${nameOf(o)} would not part with ${theirFood} though I was hungry` });
          c = bond({ ...c, life: l }, o.id, -1); o = { ...o, life: ol };
        }
      }
      // Tales pass between them and bend toward the teller's trade.
      const told = l.tales?.at(-1) ?? c.memory?.text;
      if (told && seed % 2 === 0) {
        const tale = retellTale(told, c);
        if (!(ol.tales ?? []).includes(tale)) {
          const held = judgeTale(tale, o, id);
          const known: StoryKnown = { text: tale, fromId: id, tick, held, tenet: tenetOf(tale, held) };
          const ob = lifeOf(o);
          ol = remember({ ...ob, tales: [...(ob.tales ?? []), tale].slice(-4), stories: [...(ob.stories ?? []), known].slice(-MAX_STORIES) }, { tick, kind: 'tale', withId: id, text: `Heard ${nameOf(c)} tell how ${tale.replace(/^./, m => m.toLowerCase())}${held === 'doubts' ? ', and did not believe it' : held === 'in part' ? ', and believed some of it' : ''}` });
          o = { ...o, life: ol };
          // When a theme is told enough times in one community it becomes something they believe.
          const motif = motifs(told)[0];
          const g = communities.find(x => x.id === community?.id);
          if (motif && g && !(g.beliefs ?? []).some(b => b.motif === motif)) {
            const tellers = (g.residents.map(r => chars.get(r)).filter(Boolean) as CharacterCard[]).filter(r => (r.id === o.id ? ol : lifeOf(r)).tales?.some(t => motifs(t).includes(motif))).length;
            if (tellers >= BELIEF_THRESHOLD - 1) {
              const pool = BELIEFS[motif];
              const belief: Belief = { text: pool[hash(`${g.id}:${motif}`) % pool.length]!, motif, tick, ...(c.memory ? { citation: c.memory.citation } : {}) };
              communities = communities.map(x => x.id === g.id ? { ...x, beliefs: [...(x.beliefs ?? []), belief] } : x);
              journal.push({ chapter: s.chapter, phase: s.phase, heading: `A belief settles in ${g.name}`, text: `After many tellings, people in ${g.name} now hold that ${belief.text}.`, citation: belief.citation ?? null, tick });
            }
          }
        }
      }
      chars.set(o.id, o);
    }
    chars.set(id, c);
  }
  return { ...s, characters: s.characters.map(c => chars.get(c.id) ?? c), world: { ...world, communities }, journal: [...s.journal, ...journal] };
}
