// What a seed offers culture before any culture exists: the body its people have (hands, senses, a voice), the physical regime they live in (what holds a mark, how long), and the room they start with (founders, sites).
// Read off the founded world, no ticks needed; nothing is assigned. Each part is 0..1 against a stated saturation (engine posits), and the score is their product-mean so that a seed with no hands, no voice or no medium that lasts scores low whatever else it has.
import type { NativeCivilization } from './native-civilization';
import { bodyPlanOf } from './native-bodyplan';
import { mediaOf } from './native-books';
import { syllablesOf } from './articulation';

export interface Substrate { hands: number; senses: number; voice: number; media: number; room: number; score: number; fingers: number; arms: number; channels: string[]; syllables: number; mediaKinds: string[]; lasts: number; founders: number; sites: number; regime: string }
const sat = (x: number, k: number) => Math.min(1, x / k);
export function substrateOf(w: NativeCivilization): Substrate | undefined {
  const b = w.descent.body; if (!b) return;
  const plan = bodyPlanOf(w, b.ancestorId), fingers = plan?.fingers ?? 0, arms = plan?.arms ?? 0, channels = [...b.channels], syllables = syllablesOf(b.apparatus).length, media = mediaOf(w, true);
  const lasts = media.length ? Math.max(...media.map(m => m.lasts)) : 0, founders = w.people.filter(p => p.diedAt === undefined).length, sites = w.sites.length;
  const hands = sat(fingers * Math.max(1, arms), 12), senses = sat(channels.length, 3), voice = sat(syllables, 60), mediaS = media.length ? 0.5 * sat(media.length, 3) + 0.5 * sat(Math.log1p(lasts), Math.log1p(200)) : 0, room = 0.5 * sat(founders, 12) + 0.5 * sat(sites, 3);
  const parts = [hands, senses, voice, mediaS, room], score = parts.reduce((a, x) => a + x, 0) / parts.length * Math.min(...parts.map(x => 0.25 + 0.75 * x)) ** 0.5;
  return { hands, senses, voice, media: mediaS, room, score, fingers, arms, channels, syllables, mediaKinds: media.map(m => m.kind), lasts, founders, sites, regime: w.descent.pav.dissipationRate };
}
/** Pick n seeds for a set that is good and not all alike: best first, then each next one maximizing score plus its distance (in body, medium and regime) from those already taken. */
export function pickSet<T extends { seed: number; s: Substrate }>(xs: T[], n: number, spread = 0.5): T[] {
  const key = (s: Substrate) => [s.fingers / 5, s.arms / 4, s.channels.length / 3, s.syllables / 100, s.mediaKinds.length / 3, Math.log1p(s.lasts) / 7, s.regime === 'rapid-weathering' ? 0 : s.regime === 'glass-static' ? 1 : 0.5];
  const dist = (a: Substrate, b: Substrate) => Math.sqrt(key(a).reduce((t, x, i) => t + (x - key(b)[i]!) ** 2, 0));
  const out: T[] = [], rest = [...xs].sort((a, b) => b.s.score - a.s.score);
  while (out.length < n && rest.length) { let bi = 0, bv = -1; rest.forEach((x, i) => { const v = x.s.score + spread * (out.length ? Math.min(...out.map(o => dist(o.s, x.s))) : 0); if (v > bv) { bv = v; bi = i; } }); out.push(rest.splice(bi, 1)[0]!); }
  return out;
}
