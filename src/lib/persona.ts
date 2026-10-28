// A lasting person behind every reply: traits, wants, worries, a secret and a voice.
// Derived on demand from what the simulation already holds; nothing here is saved.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash } from './library';
import { capacitiesOf } from './niche';
import { mindOf, type Temperament } from './mind';
import { lifeOf, moodOf } from './livelihood';
import { ambitionOf, incidentsOf } from './upbringing';
import { grievance } from './dispute';
import { ledgerOf } from './events';

export type Humour = 'dry' | 'bawdy' | 'gentle' | 'none';
export interface Persona {
  temperament: Temperament; warmth: number; humour: Humour; pride: number; candour: number; touchy: number; curiosity: number;
  want: string; fear: string; sore: string; proud: string; secret: string;
  oath: string; pet: string; terse: boolean;
  /** Speech register from capacities: learned speakers qualify, blunt ones cut hedges. */
  register?: 'plain' | 'learned' | 'blunt';
}
const at = <T,>(xs: readonly T[], seed: string) => xs[(hash(seed) >>> 0) % xs.length]!;
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const cache = new WeakMap<AmnesiacState, Map<string, Persona>>();

const OATHS: Record<Temperament, string[]> = {
  irritable: ['Blood and ashes', 'Rot it', 'By the ditch'], wary: ['Mind', 'Well now', 'Hm'], warm: ['Bless you', 'Oh, love', 'Ah'],
  curious: ['Now there\'s a thing', 'Huh', 'Well I never'], patient: ['Easy', 'Well', 'In time'], stoic: ['So', 'Aye', 'Mm'],
};
const PETS = ['as my mother used to say', 'mark me', 'if you follow', 'and that\'s the long and short of it', 'for what it\'s worth', 'I tell you plain', 'more or less'];

export function personaOf(s: AmnesiacState, c: CharacterCard): Persona {
  const bucket = cache.get(s) ?? new Map<string, Persona>();
  const hit = bucket.get(c.id); if (hit) return hit;
  const k = capacitiesOf(c), m = mindOf(s, c), life = lifeOf(c), mood = moodOf(c), seed = c.id;
  const warmBase = { warm: 0.85, patient: 0.65, curious: 0.6, stoic: 0.4, wary: 0.3, irritable: 0.2 }[m.temperament];
  const humour: Humour = k.cunning >= 1 && k.scruple <= 0 ? 'bawdy' : k.cunning >= 1 ? 'dry' : warmBase > 0.6 ? 'gentle' : ((hash(`${seed}:hum`) >>> 0) % 3 ? 'dry' : 'none');
  const amb = ambitionOf(s, c);
  const g = grievance(c);
  const want = life.food <= 1 ? 'enough to eat through the winter'
    : g >= 3 ? 'to see the ones who wronged me answer for it'
    : (life.coins ?? 0) < 3 ? 'a little coin put by, so I am not at anyone\'s mercy'
    : amb ? amb.aim.replace(/[.]+$/, '') : at(['respect from the elders', 'a household of my own', 'to see further than this valley', 'to be the best ' + tradeOf(c) + ' in these parts'], `${seed}:want`);
  const fear = at(['a hard winter and an empty store', 'dying with nobody to remember me', 'the sickness that took the old ones', 'being cast out', 'the water rising again', 'my hands failing me'], `${seed}:fear`);
  const incident = incidentsOf(s, c)[0];
  const sore = g >= 2 ? 'the ones who ruled against me' : incident ? incident.text.replace(/[.]+$/, '') : 'my family';
  const proud = k.dexterity >= 1 ? `my hands — no one in these parts does the ${tradeOf(c)}'s work cleaner` : k.brawn >= 1 ? 'that I have never once been beaten in a fair fight' : k.cunning >= 1 ? 'that nobody here has ever got the better of me in a bargain' : `that I have kept my word, every time`;
  const crime = ledgerOf(s).find(e => e.kind === 'crime' && e.witnesses?.includes(c.id));
  const secret = crime ? `I know more than I said about ${crime.text.replace(/[.]+$/, '').replace(/^./, x => x.toLowerCase())}` : m.doubts[0] ? `I doubt ${m.doubts[0]}, though I would never say so at the hearth` : `I have thought of leaving, more than once`;
  const out: Persona = {
    temperament: m.temperament, warmth: clamp(warmBase + (c.bonds?.['player'] ?? 0) * 0.05), humour,
    pride: clamp(0.4 + k.brawn * 0.1 + k.dexterity * 0.1), candour: clamp(0.5 + k.scruple * 0.15 - k.cunning * 0.05),
    touchy: clamp((m.temperament === 'irritable' ? 0.7 : m.temperament === 'wary' ? 0.55 : 0.3) + (mood.temper === 'aggrieved' ? 0.2 : 0)),
    curiosity: clamp((m.temperament === 'curious' ? 0.75 : 0.35) + k.plasticity * 0.1 + k.cunning * 0.05),
    want, fear, sore, proud, secret,
    oath: at(OATHS[m.temperament], `${seed}:oath`), pet: at(PETS, `${seed}:pet`), terse: k.plasticity <= -1 || m.temperament === 'stoic',
    register: k.cunning + k.plasticity >= 2 ? 'learned' : k.brawn >= 1 && k.cunning <= 0 ? 'blunt' : 'plain',
  };
  bucket.set(c.id, out); cache.set(s, bucket);
  return out;
}

/** Their voice over a planned line: oaths and pet phrases sparingly, short speakers cut to the bone. */
export function voiced(p: Persona, text: string, seed: string, long = false): string {
  let t = text.trim();
  if (p.terse && !long) t = t.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
  const r = (hash(seed) >>> 0) % 10;
  // A register never removes uncertainty or qualifies a request as if it were a logical claim.
  if (p.register === 'learned' && r === 5 && !/\?/.test(t) && /^(It|That|This|The|We)\b/.test(t)) t = t.replace(/^([A-Z])/, (_, x) => `If I reason rightly, ${x.toLowerCase()}`);
  const vulnerable = /\b(thank you|thanks|sorry|forgive|i am afraid|i'm afraid|i do not know|i don't know)\b/i.test(t);
  if (r < 2 && !vulnerable) t = `${p.oath}. ${t}`;
  else if (r === 3 && !p.terse) t = t.replace(/[.!]$/, `, ${p.pet}.`);
  return t;
}
