// Ordinary lived experience: when a recognised everyday object has no belief attached,
// a resident answers from what they own, their trade, their ground and their household.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { FOODS, lifeOf } from './livelihood';
import { normalise, knownConcepts, type Category } from './ontology';
import { dictionaryEntry } from './dictionary';
import { familyLine } from './kinship';

const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'a neighbour';
const occupationOf = (c: CharacterCard) => c.entries.find(e => e.field === 'Occupation')?.value ?? 'labourer';
const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export const seasonOf = (s: AmnesiacState) => SEASONS[Math.floor((s.world?.ticks ?? 0) / 60) % 4]!;
const wears = (w: string) => ['worn thin at the elbows', 'patched twice over', 'still good', 'stiff with salt and smoke', 'mended by my own hand'][hash(w) % 5]!;
const CIVIC = new Set(['mayor', 'constable', 'reeve', 'alderman', 'burgess', 'magistrate', 'provost', 'sheriff', 'councillor', 'councilor', 'arbiter', 'beadle', 'warden', 'overseer', 'headman', 'governor', 'bailiff', 'judge', 'elder']);
const article = (w: string) => /^[aeiou]/.test(w) ? 'an' : 'a';

/** Answer a recognised concept from ordinary life. Always returns at least one line — never "I don't understand". */
export function commonAnswer(s: AmnesiacState, c: CharacterCard, word: string, category: Category, asked: string): string[] {
  const life = lifeOf(c), job = occupationOf(c).toLowerCase();
  const community = s.world?.communities.find(g => g.id === c.communityId);
  const site = s.world?.infill.find(p => p.id === community?.siteId);
  const terrain = site?.terrain as string | undefined;
  const known = knownConcepts(job, terrain);
  const familiar = known.includes(word);
  const items = (s.items ?? []).filter(i => i.owner.kind === 'character' && i.owner.id === c.id);
  const matches = items.filter(i => (`${i.name} ${i.description}`.toLowerCase().match(/[a-z]+/g) ?? []).some(w => normalise(w) === word));
  const gloss = dictionaryEntry(word)?.gloss;
  const asksHave = /\b(have|got|own|carry|any|spare)\b/.test(asked);
  const place = community?.name ?? 'here';
  const remembered = [...life.log].reverse().find(e => new RegExp(`\\b${word}`, 'i').test(e.text));
  const memoryLine = remembered ? ` I remember when ${remembered.text.replace(/^./, x => x.toLowerCase()).replace(/[.]$/, '')}.` : '';
  switch (category) {
    case 'clothing': {
      const worn = matches[0];
      const own = worn ? `${worn.name.replace(/^./, x => x.toUpperCase())} — ${wears(worn.id)}.` : `No ${word} among the garments I can account for. ${gloss ? `I know the word: ${gloss}` : 'We wear what lasts here.'}`;
      return [asksHave ? own + memoryLine : `A ${word}? ${own}${memoryLine}`];
    }
    case 'food': {
      const food = FOODS.find(f => (life.stores[f] ?? 0) > 0);
      return [food ? `${word === food ? 'Some' : `No ${word} to speak of, but I have ${food}`} — ${life.stores[food]} measure${life.stores[food] === 1 ? '' : 's'} in my store.${memoryLine}` : `${word.replace(/^./, x => x.toUpperCase())}? I'd be glad of any. My store is bare this ${seasonOf(s)}.`];
    }
    case 'weather': return [`It's ${seasonOf(s)} at ${place}. ${terrain === 'coast' ? 'The wind comes off the water and the salt gets into everything.' : terrain === 'hill' || terrain === 'mountain' ? 'Up here the weather turns twice before noon.' : terrain === 'marsh' ? 'The fog sits low most mornings.' : 'We watch the sky and plan the work around it.'}${memoryLine}`];
    case 'animals': {
      const fauna = site?.fauna;
      return [fauna && new RegExp(word, 'i').test(fauna) ? `Plenty — ${fauna} live just past ${place}.` : familiar ? `I know the ${word} well enough; a ${job} can't avoid them.${memoryLine}` : `We don't see many ${word === 'sheep' || word === 'fish' ? word : word + 's'} around ${place}.${fauna ? ` ${fauna.replace(/^./, x => x.toUpperCase())}, more like.` : ''}`];
    }
    case 'trees': return [familiar ? `${word.replace(/^./, x => x.toUpperCase())} is good wood — we cut it for handles and beams.` : `Not much ${word} near ${place}. We make do with what grows on our ground.`];
    case 'buildings': {
      const built = (s.world?.buildings ?? []).filter(b => b.communityId === c.communityId);
      const match = built.find(b => new RegExp(word, 'i').test(`${b.use ?? ''} ${b.name}`));
      return [match ? `There's ${match.name} — the ${match.use ?? match.kind}. ${match.completedTick !== undefined ? 'It stands finished.' : 'Still being raised.'}` : built.length ? `No ${word} here yet. We have ${built.slice(0, 3).map(b => b.use ?? b.kind).join(', ')}.` : `No ${word} at ${place}; we've barely roofs over our heads.`];
    }
    case 'occupations': {
      const who = s.characters.find(x => x.id !== c.id && x.communityId === c.communityId && new RegExp(word.slice(0, 4), 'i').test(occupationOf(x)));
      const civic = CIVIC.has(word);
      return [who ? `${nameOf(who)} ${civic ? 'holds that office here' : 'does that work here'}.` : job.includes(word.slice(0, 4)) ? `That's my own trade.` : civic ? `No ${word} at ${place}. ${gloss ? `I know the word — ${gloss.replace(/^./, x => x.toLowerCase())} ` : ''}Here quarrels go before the eldest heads and the council.` : `No ${word} at ${place}. People do for themselves.`];
    }
    case 'tools': {
      const tool = matches[0];
      return [tool ? `I keep ${tool.name}. ${wears(tool.id).replace(/^./, x => x.toUpperCase())}, but it does the job.` : `I've no ${word} in my belongings. ${familiar ? `A ${job} has use for ${article(word)} ${word}.` : gloss ? `I know the word: ${gloss}` : `A ${job} has little call for one.`}${memoryLine}`];
    }
    case 'family': {
      const surname = nameOf(c).split(/\s+/).at(-1) ?? '';
      const kin = s.characters.filter(x => x.id !== c.id && surname.length > 2 && nameOf(x).endsWith(surname));
      return [`${familyLine(s, c)}${kin.length ? ` ${kin.slice(0, 2).map(nameOf).join(' and ')} share my name.` : ''}`];
    }
    case 'geography': return [familiar ? `The ${word}? It's part of every day here at ${place}.${memoryLine}` : `There's no ${word} near ${place} that I know of. ${terrain ? `This is ${terrain} country.` : ''}`];
  }
}
