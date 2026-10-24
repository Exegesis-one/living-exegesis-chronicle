// Visiting a resident: pure follow-up actions that change how they regard the player.
import type { AmnesiacState } from './amnesiac';
import { PLAYER_ID } from './dispute';

/** Helping with the day's work earns a little trust, and the resident remembers who helped. */
export function lendAHand(s: AmnesiacState, residentId: string): { state: AmnesiacState; reply: string } {
  const c = s.characters.find(x => x.id === residentId);
  if (!c) return { state: s, reply: '' };
  const name = [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'The neighbour';
  const trade = (c.entries.find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
  const tick = s.world?.ticks ?? 0, cite = c.entries[0]?.citation;
  const reply = `You work beside ${name} until the task is done. ${(c.bonds?.[PLAYER_ID] ?? 0) < 0 ? '“That does not undo the past,” they say, “but it helps.”' : '“Few strangers would bother,” they say.'}`;
  const characters = s.characters.map(x => x.id === c.id ? { ...x, bonds: { ...(x.bonds ?? {}), [PLAYER_ID]: (x.bonds?.[PLAYER_ID] ?? 0) + 1 },
    recollections: [...(x.recollections ?? []), { withId: PLAYER_ID, tick, cite: cite?.cite ?? '', stance: 'favoured' as const, text: `The stranger helped me with the ${trade}'s work.` }].slice(-6) } : x);
  return { state: { ...s, characters, journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading: `You help ${name}`, text: reply, citation: cite ? { ...cite, note: reply } : null, tick }] }, reply };
}
