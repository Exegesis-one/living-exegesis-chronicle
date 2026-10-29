// Ambition questions ("What would it take for you to become a basketmaker?") are answered from
// what actually stands between this resident and the aim: coin, a master, materials, or nothing.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { capacitiesOf } from './niche';

const occ = (c: CharacterCard) => c.entries.find(e => e.field === 'Occupation')?.value ?? 'labourer';
const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'a neighbour';
const AIM = /\bwhat (?:would|will|does|did) it take (?:for (?:you|u) )?to (?:become|be|turn) (?:an? |the )?([a-z][a-z' -]{2,30}?)[?.!]*$/i;

export function ambitionAim(asked: string): string | undefined {
  return asked.trim().match(AIM)?.[1]?.trim().toLowerCase();
}

/** Barriers in order of material immediacy; the first is the answer (least explanation). */
export function ambitionBarriers(s: AmnesiacState, c: CharacterCard, aim: string): string[] {
  const stem = aim.slice(0, 4);
  const g = s.world?.communities.find(x => x.id === c.communityId);
  const place = g?.name ?? 'here';
  const own = occ(c).toLowerCase();
  if (own.includes(stem)) return [`I already am one, near enough. What it takes now is keeping at it.`];
  const k = capacitiesOf(c), food = c.life?.food ?? 3, poor = food < 3 || (g?.resentment ?? 0) >= 4;
  const master = s.characters.find(x => x.id !== c.id && x.communityId === c.communityId && occ(x).toLowerCase().includes(stem));
  const workshop = (s.world?.buildings ?? []).some(b => b.communityId === c.communityId && `${b.use ?? ''} ${b.kind} ${b.name}`.toLowerCase().includes(stem));
  const out: string[] = [];
  if (poor) out.push(`Coin, first. A master wants paying or a season's free labour, and my household can't spare either while I'm still ${own === 'labourer' ? 'labouring' : `working as a ${own}`}.`);
  if (!master) out.push(`Someone to learn from. There's no ${aim} at ${place} to take me on, so I'd have to leave to find one.`);
  else if ((k.dexterity ?? 0) < 0) out.push(`Steadier hands than mine. ${nameOf(master)} does that work, and I've watched — my fingers don't keep up.`);
  if (!workshop && master) out.push(`A place to work. ${nameOf(master)} manages, but there's no shop to spare a bench.`);
  out.push(`Asking ${master ? nameOf(master) : 'around'}, mostly, and being let to stop the work I'm already bound to.`);
  return out;
}
