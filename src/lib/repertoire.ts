// Things a person can actually tell: tales, life episodes, opinions of real neighbours, news.
// Every item points back to simulated history; nothing is invented at reply time or saved.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash } from './library';
import { livingTales } from './etiology';
import { incidentsOf, neighbourhoodOf } from './upbringing';
import { lifeOf, moodOf } from './livelihood';
import { ledgerOf } from './events';
import { capacitiesOf } from './niche';
import { refugeForms } from './refugia-speech';

export interface Told { text: string; source: string; culturalNodeId?: string }
const nameOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'a neighbour' : 'a neighbour';
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const low = (t: string) => t.replace(/^./, x => x.toLowerCase()).replace(/[.]+$/, '');
const fresh = (xs: Told[], recent: string[], seed: string) => {
  const unused = xs.filter(x => !recent.some(r => r.includes(x.text.slice(0, 40))));
  const pool = unused.length ? unused : xs;
  return pool[(hash(seed) >>> 0) % Math.max(1, pool.length)];
};

export function storiesOf(s: AmnesiacState, c: CharacterCard): Told[] {
  const out: Told[] = [];
  for (const f of refugeForms(s, c).filter(f => f.medium !== 'workshop').slice(0, 2)) out.push({ text: f.body, source: 'kept form', culturalNodeId: f.id });
  const g = s.world?.communities.find(x => x.id === c.communityId);
  if (g) for (const t of livingTales(s, g)) {
    const doubt = t.rivals.find(r => r.byId === c.id);
    out.push({ text: doubt ? `They tell it like this: ${t.current} Me, I'm not so sure. ${doubt.text}` : `The old ones tell it so. ${t.current}`, source: 'genesis tale' });
  }
  for (const i of incidentsOf(s, c).slice(0, 3)) out.push({ text: `When I was ${i.age} — ${low(i.text)}. ${i.quirk ? `Ever since, ${low(i.quirk)}.` : ''}`.trim(), source: 'childhood' });
  for (const m of neighbourhoodOf(s, c).slice(0, 3)) {
    const e = m.episodes[0]; const o = s.characters.find(x => x.id === m.otherId);
    if (e && o) out.push({ text: `There was the year ${e.text.replace(/\{a\}|\bI\b/g, 'I')} ${e.text.includes(nameOf(o)) ? '' : ` — that was with ${nameOf(o)}`}. We've been ${m.tone === 'close' ? 'thick as thieves' : m.tone === 'bitter' ? 'at odds' : m.tone === 'wary' ? 'careful with each other' : 'easy together'} since.`, source: 'neighbour' });
  }
  for (const st of lifeOf(c).stories ?? []) out.push({ text: `${nameOf(s.characters.find(x => x.id === st.fromId))} told me how ${low(st.text)}. ${st.held === 'doubts' ? 'I don\'t believe a word of it.' : st.held === 'in part' ? 'Some of it may be true.' : 'I believe it.'}`, source: 'heard' });
  return out;
}
export function tellStory(s: AmnesiacState, c: CharacterCard, recent: string[], seed: string): Told | undefined {
  return fresh(storiesOf(s, c), recent, seed);
}

/** What they think of a named neighbour, from real meetings and bonds. */
export function opinionOf(s: AmnesiacState, c: CharacterCard, other: CharacterCard): string {
  const m = neighbourhoodOf(s, c).find(x => x.otherId === other.id), bond = c.bonds?.[other.id] ?? 0;
  const tone = m?.tone ?? (bond > 0 ? 'easy' : bond < 0 ? 'wary' : undefined);
  const ep = m?.episodes[0]?.text;
  const base = tone === 'close' ? `${nameOf(other)}? I'd trust them with my life.` : tone === 'bitter' ? `${nameOf(other)}. Don't get me started.`
    : tone === 'wary' ? `${nameOf(other)} — I keep an eye on that one.` : tone === 'easy' ? `${nameOf(other)}'s all right. A decent ${tradeOf(other)}.` : `I hardly know ${nameOf(other)}, to tell the truth.`;
  return ep ? `${base} ${ep.charAt(0).toUpperCase()}${ep.slice(1)}${/[.!?]$/.test(ep) ? '' : '.'}` : base;
}

export function newsOf(s: AmnesiacState, c: CharacterCard): Told | undefined {
  const e = [...ledgerOf(s)].reverse().find(x => x.settlementId === c.communityId && x.kind !== 'trade' && x.kind !== 'craft');
  return e ? { text: `You'll have heard — in year ${e.year}, ${low(e.text)}. People still talk about it.`, source: 'ledger' } : undefined;
}

export function workLife(s: AmnesiacState, c: CharacterCard): string {
  const mood = moodOf(c), k = capacitiesOf(c), t = tradeOf(c);
  const feel = mood.morale === 'distressed' || mood.morale === 'weary' ? `Hard. The ${t}'s work wears you down, and this season worse than most.` : `Good enough. There's a pleasure in the ${t}'s work when it goes right.`;
  return `${feel} ${k.dexterity >= 1 ? 'My hands know it better than my head does.' : k.cunning >= 1 ? 'Half of it is knowing who to sell to.' : 'You learn it by doing it wrong for years.'}`;
}
