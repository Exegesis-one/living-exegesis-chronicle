// Emergent pragmatics: during the world's prehistory, neighbours practise speaking to one another.
// Each person starts with a register suited to their capacities; every practice exchange succeeds or
// fails according to the listener's temperament, and people with willingness to change copy the
// register of a visibly more successful neighbour. Communities therefore converge on their own ways
// of asking, which the player must learn. Pure, deterministic and derived on demand; nothing is saved.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash } from './library';
import { lifeOf } from './livelihood';
import type { Temperament } from './mind';
import { capacitiesOf } from './niche';

export const REGISTERS = ['plain', 'courteous', 'bargaining', 'reasoned', 'pious', 'storied', 'blunt'] as const;
export type Register = (typeof REGISTERS)[number];
const TEMPERS: Temperament[] = ['patient', 'irritable', 'wary', 'warm', 'curious', 'stoic'];

/** How well each temperament receives each register (-2..2). */
export const RECEPTION: Record<Temperament, Record<Register, number>> = {
  patient:   { plain: 1, courteous: 1, bargaining: 0, reasoned: 2, pious: 1, storied: 1, blunt: -1 },
  irritable: { plain: 2, courteous: -1, bargaining: 1, reasoned: -1, pious: -1, storied: -2, blunt: 1 },
  wary:      { plain: 1, courteous: 0, bargaining: 2, reasoned: 1, pious: 0, storied: -1, blunt: -2 },
  warm:      { plain: 0, courteous: 2, bargaining: -1, reasoned: 0, pious: 1, storied: 2, blunt: -2 },
  curious:   { plain: -1, courteous: 0, bargaining: 0, reasoned: 1, pious: 0, storied: 2, blunt: 0 },
  stoic:     { plain: 2, courteous: -1, bargaining: 1, reasoned: 1, pious: 1, storied: -1, blunt: 0 },
};

export const temperOf = (c: CharacterCard): Temperament => {
  const h = hash(c.id + ':mind');
  return lifeOf(c).morale < 2 && h % 2 ? 'irritable' : TEMPERS[Math.abs(h) % TEMPERS.length] ?? 'patient';
};

function innate(c: CharacterCard): Register {
  const cap = capacitiesOf(c);
  if (cap.scruple >= 2) return 'pious';
  if (cap.cunning >= 2) return 'reasoned';
  if (cap.brawn >= 2) return 'blunt';
  if (cap.cunning <= -1 && cap.scruple <= -1) return 'bargaining';
  if (cap.plasticity >= 2) return 'storied';
  return REGISTERS[(hash(c.id + ':register') >>> 0) % REGISTERS.length]!;
}

export interface Speaker { id: string; register: Register; innate: Register; teacherId?: string; successes: number; tries: number }
export interface Pragmatics { speakers: Record<string, Speaker>; norm: Register; exemplarId?: string; rounds: number }

export const PRACTICE_ROUNDS = 8;
const cache = new Map<string, Pragmatics>();

/** Simulate the community's practice rounds. Deterministic in the residents' ids and readings. */
export function pragmaticsOf(s: AmnesiacState, communityId: string): Pragmatics | undefined {
  const g = s.world?.communities.find(x => x.id === communityId);
  if (!g) return undefined;
  const people = g.residents.map(id => s.characters.find(c => c.id === id)).filter((c): c is CharacterCard => !!c && c.diedAt === undefined);
  const key = `${communityId}|${people.map(p => p.id).join(',')}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const tempers = people.map(temperOf), plastic = people.map(p => capacitiesOf(p).plasticity);
  const sp: Speaker[] = people.map(p => { const r = innate(p); return { id: p.id, register: r, innate: r, successes: 0, tries: 0 }; });
  const n = sp.length;
  for (let round = 0; n > 1 && round < PRACTICE_ROUNDS; round++) {
    const won: boolean[] = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1 + (hash(`${key}:${round}:${i}`) >>> 0) % (n - 1)) % n;
      const noise = ((hash(`${key}:noise:${round}:${i}`) >>> 0) % 3) - 1;
      const ok = RECEPTION[tempers[j]!][sp[i]!.register] + noise > 0;
      sp[i]!.tries++; if (ok) sp[i]!.successes++;
      won.push(ok);
    }
    // Imitation: failures watch a nearby success and may adopt that register.
    for (let i = 0; i < n; i++) {
      if (won[i]) continue;
      const rate = (x: Speaker) => x.successes / Math.max(1, x.tries);
      const seen = [1, 2, 3].map(d => sp[(i + d * (round + 1)) % n]!).filter(x => x.id !== sp[i]!.id);
      const best = seen.sort((a, b) => rate(b) - rate(a))[0];
      const willing = plastic[i]! + ((hash(`${key}:adopt:${round}:${i}`) >>> 0) % 4) >= 2;
      if (best && rate(best) > rate(sp[i]!) && best.register !== sp[i]!.register && willing) {
        sp[i]!.register = best.register; sp[i]!.teacherId = best.id;
      }
    }
  }
  const counts = new Map<Register, number>();
  for (const x of sp) counts.set(x.register, (counts.get(x.register) ?? 0) + 1);
  const norm = [...counts].sort((a, b) => b[1] - a[1] || REGISTERS.indexOf(a[0]) - REGISTERS.indexOf(b[0]))[0]?.[0] ?? 'plain';
  const exemplar = sp.filter(x => x.tries).sort((a, b) => b.successes - a.successes || a.id.localeCompare(b.id))[0];
  const out: Pragmatics = { speakers: Object.fromEntries(sp.map(x => [x.id, x])), norm, ...(exemplar ? { exemplarId: exemplar.id } : {}), rounds: PRACTICE_ROUNDS };
  cache.set(key, out);
  return out;
}

const CUES: [Register, RegExp][] = [
  ['pious', /\b(god|gods|bless|blessed|pray|holy|heaven|providence|sacred)\b/],
  ['bargaining', /\b(in return|trade|pay|coin|price|deal|exchange|what do you want|share of|reward)\b/],
  ['courteous', /\b(please|kindly|if you would|would you be so|pardon|sorry|thank you|friend|good (sir|madam|neighbour))\b/],
  ['reasoned', /\b(because|therefore|since|so that|it follows|the reason|consider|for this reason)\b/],
  ['storied', /\b(once|tale|story|legend|long ago|i dreamed|like the)\b/],
  ['blunt', /^(give|tell|come|do|help|join|move|listen|now)\b|!\s*$|\b(now|at once)\b/],
];
/** The register the player's own words fall into; plain when nothing marks it. */
export function registerOf(text: string): Register {
  const t = text.toLowerCase().replace(/[’‘]/g, "'").trim();
  return CUES.find(([, re]) => re.test(t))?.[0] ?? 'plain';
}

export interface Reception { register: Register; delta: number; remark?: string }
const REMARK: Partial<Record<Register, [string, string]>> = {
  courteous: ['You ask nicely, at least.', 'Spare me the bowing and scraping.'],
  bargaining: ['Now you are talking terms. That I understand.', 'Everything is a price with you.'],
  reasoned: ['That is a reason, and I can weigh a reason.', 'You argue like a clerk.'],
  pious: ['You speak like someone who fears heaven. Good.', 'Leave the heavens out of this.'],
  storied: ['Ha — you talk like the old tellers. Go on.', 'I have no time for tales.'],
  blunt: ['Straight out. Fine.', 'Mind how you order me about.'],
  plain: ['Plainly said.', 'Is that all you have to say?'],
};

/** How this listener receives the way the player phrased a line: by temperament, and by local habit. */
export function receive(s: AmnesiacState, c: CharacterCard, text: string): Reception {
  const register = registerOf(text);
  const p = c.communityId ? pragmaticsOf(s, c.communityId) : undefined;
  const score = RECEPTION[temperOf(c)][register] + (p?.norm === register ? 1 : 0) + (p?.speakers[c.id]?.register === register ? 1 : 0);
  const delta = score >= 2 ? 1 : score <= -1 ? -1 : 0;
  const pair = REMARK[register];
  return { register, delta, ...(delta && pair ? { remark: delta > 0 ? pair[0] : pair[1] } : {}) };
}
