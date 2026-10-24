// Background livelihoods: drives, needs, gathering, crafting, sharing, barter and evolving tales.
// Pure and deterministic (seeded by tick and ids); no AI. All fields are optional so old saves load.
import { hash, motifs, type Motif } from './library';
import type { AmnesiacState, CharacterCard, Citation, JournalEntry } from './amnesiac';

export type Drive = 'provision' | 'mastery' | 'kinship' | 'autonomy' | 'reverence' | 'restitution';
export type Material = 'fish' | 'grain' | 'meat' | 'herbs' | 'timber' | 'stone' | 'clay' | 'fleece' | 'pelt' | 'goods';
export const FOODS: Material[] = ['fish', 'grain', 'meat', 'herbs'];
export interface LifeEvent { tick: number; kind: 'social' | 'environment' | 'craft' | 'barter' | 'tale'; text: string; withId?: string }
/** Saved per resident: what they hold, how they fare, and what has happened to them lately. */
export interface Livelihood { drive: Drive; food: number; morale: number; stores: Partial<Record<Material, number>>; log: LifeEvent[]; tales?: string[] }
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
const tradeOf = (c: CharacterCard) => (c.entries.find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();

/** The drive comes from the person's own formative reading, so it never changes between reloads. */
export function driveOf(c: CharacterCard): Drive {
  if (c.life?.drive) return c.life.drive;
  const text = `${c.memory?.text ?? ''} ${c.entries.find(e => e.field === 'Name')?.citation.text ?? ''}`;
  return DRIVE_CUES.find(([, re]) => re.test(text))?.[0] ?? (['mastery', 'provision', 'kinship', 'autonomy', 'reverence', 'restitution'] as Drive[])[hash(c.id) % 6]!;
}
export const lifeOf = (c: CharacterCard): Livelihood => c.life ?? { drive: driveOf(c), food: 3, morale: 3, stores: {}, log: [] };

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
  const out: Material[] = [];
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
const logOn = (l: Livelihood, e: LifeEvent): Livelihood => ({ ...l, log: [...l.log, e].slice(-MAX_LIFE_LOG) });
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
  const residents = s.characters.filter(c => c.communityId && world.communities.some(g => g.residents.includes(c.id)));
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
    const site = world.infill.find(p => p.id === community?.siteId);
    const terrain = site?.terrain ?? 'open';
    const seed = hash(`${id}:${tick}:life`);
    // Gather by trade and ground; a craftsperson with spare raw stuff makes goods.
    const yields = gatherFor(tradeOf(c), terrain, site?.fauna);
    const got = yields[seed % yields.length]!;
    const amount = 1 + (seed % 2);
    l = { ...l, stores: add(l.stores, got, amount) };
    const raw = (Object.keys(l.stores) as Material[]).find(m => !FOODS.includes(m) && m !== 'goods' && (l.stores[m] ?? 0) >= 3);
    if (raw && seed % 3 === 0) { l = logOn({ ...l, stores: add(add(l.stores, raw, -3), 'goods', 1), morale: Math.min(6, l.morale + (l.drive === 'mastery' ? 2 : 1)) }, { tick, kind: 'craft', text: `Worked ${raw} into goods for trade` }); }
    // Eat from stores, else go hungry.
    const food = FOODS.find(f => (l.stores[f] ?? 0) > 0);
    l = food ? { ...l, stores: add(l.stores, food, -1), food: Math.min(8, l.food + 1) } : { ...l, food: Math.max(0, l.food - 1), morale: Math.max(0, l.morale - 1) };
    if (food && got === food && amount === 2 && site?.fauna && got === 'meat') l = logOn(l, { tick, kind: 'environment', text: `Hunted ${site.fauna.toLowerCase()} near ${site.name}` });
    // The ground itself acts on them now and then.
    if (seed % 5 === 0) {
      const options = ENVIRONMENT[groundOf(terrain)]!;
      const [text, by] = options[(seed >>> 3) % options.length]!;
      l = logOn({ ...l, morale: Math.max(0, Math.min(6, l.morale + by)) }, { tick, kind: 'environment', text: `${text[0]!.toUpperCase()}${text.slice(1)}${site ? ` at ${site.name}` : ''}` });
    }
    c = { ...c, life: l };
    // A neighbour of the same community: share, barter or refuse.
    const neighbours = (community?.residents ?? []).filter(n => n !== id && chars.has(n));
    const other = neighbours.length ? chars.get(neighbours[seed % neighbours.length]!)! : undefined;
    if (other) {
      let o = other; let ol = lifeOf(o);
      const need = l.food <= 2 || foodIn(l.stores) === 0;
      const theirFood = FOODS.find(f => (ol.stores[f] ?? 0) >= 2);
      if (need && theirFood && (o.bonds?.[id] ?? 0) >= 1) {
        ol = logOn({ ...ol, stores: add(ol.stores, theirFood, -1) }, { tick, kind: 'social', withId: id, text: `Shared ${theirFood} with ${nameOf(c)}, who was short` });
        l = logOn({ ...l, stores: add(l.stores, theirFood, 1), morale: Math.min(6, l.morale + 1) }, { tick, kind: 'social', withId: o.id, text: `${nameOf(o)} shared ${theirFood} when my stores ran low` });
        c = bond({ ...c, life: l }, o.id, 1); o = bond({ ...o, life: ol }, id, 1);
      } else if (theirFood) {
        const offer = (Object.keys(l.stores) as Material[]).find(m => m !== theirFood && (l.stores[m] ?? 0) >= 1);
        if (offer) {
          ol = logOn({ ...ol, stores: add(add(ol.stores, theirFood, -1), offer, 1) }, { tick, kind: 'barter', withId: id, text: `Traded ${theirFood} to ${nameOf(c)} for ${offer}` });
          l = logOn({ ...l, stores: add(add(l.stores, offer, -1), theirFood, 1) }, { tick, kind: 'barter', withId: o.id, text: `Bartered ${offer} for ${nameOf(o)}’s ${theirFood}` });
          c = { ...c, life: l }; o = { ...o, life: ol };
        } else if (need) {
          l = logOn({ ...l, morale: Math.max(0, l.morale - 1) }, { tick, kind: 'social', withId: o.id, text: `${nameOf(o)} would not part with ${theirFood} though I was hungry` });
          c = bond({ ...c, life: l }, o.id, -1); o = { ...o, life: ol };
        }
      }
      // Tales pass between them and bend toward the teller's trade.
      const told = l.tales?.at(-1) ?? c.memory?.text;
      if (told && seed % 2 === 0) {
        const tale = retellTale(told, c);
        if (!(ol.tales ?? []).includes(tale)) {
          ol = logOn({ ...lifeOf(o), tales: [...(lifeOf(o).tales ?? []), tale].slice(-4) }, { tick, kind: 'tale', withId: id, text: `Heard ${nameOf(c)} tell how ${tale.replace(/^./, m => m.toLowerCase())}` });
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
