// Residents pursue their own ends: assertiveness from argued wins, remembered changes of mind,
// and proactive openings. Pure and derived from the saved civic profile; nothing extra is required.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { CivicProfile } from './civic-learning';
import { hash } from './library';
import { personaOf } from './persona';

/** 0..1: how readily someone presses their own view, from wins, rewards and ruling record. */
export function assertiveness(p: CivicProfile | undefined): number {
  if (!p || p.exchanges < 1) return 0.35;
  const rate = p.wins / Math.max(1, p.exchanges), exposed = p.exposed / Math.max(1, p.exchanges);
  return Math.max(0.05, Math.min(0.95, 0.2 + rate * 0.7 - exposed * 2 + Math.min(0.15, p.reward / Math.max(1, p.exchanges) * 0.03)));
}

/** A greeting that leads with the resident's own agenda when they are assertive enough. */
export function agendaOpening(s: AmnesiacState, c: CharacterCard): string | undefined {
  const p = s.world?.civic?.profiles?.[c.id], a = assertiveness(p), per = personaOf(s, c);
  const r = (hash(`${c.id}:${s.world?.ticks ?? 0}:agenda`) >>> 0) % 100;
  if (r > a * 100) return undefined;
  const shift = p?.shifts?.at(-1), reading = p?.readings[(r >>> 0) % Math.max(1, p.readings.length)];
  const pool = [
    `I've been wanting ${per.want}. Perhaps you can help me with it.`,
    reading ? `Tell me plainly: do you hold that ${reading.claim}? I do, and I would hear the other side.` : '',
    shift ? `I changed my mind lately — I used to think ${shift.from}, but now ${shift.to}. What do you make of that?` : '',
  ].filter(Boolean);
  return pool[(r >>> 0) % pool.length];
}
