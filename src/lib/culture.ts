// Cultures are path-dependent, not biome stamps. Each community's values drift from many causes —
// the ground tilts them only slightly; founders' capacities, the books they reason from, hunger,
// resentment, crimes and inventions push harder; and a seeded founding temper plus inertia mean two
// mountain villages can grow far apart. Pure and deterministic; saved as an optional field.
import { hash } from './library';
import type { AmnesiacState, CharacterCard, Community } from './amnesiac';
import { capacitiesOf, groundOf } from './niche';
import { heritageOf, type Heritage } from './corpus-reasoning';
import { adoptedReplicators } from './replicators';
import { composeDepths } from './depth-engine';

export type Value = 'order' | 'piety' | 'openness' | 'martial' | 'thrift' | 'revelry';
export type Culture = Partial<Record<Value, number>>;
export const VALUES: Value[] = ['order', 'piety', 'openness', 'martial', 'thrift', 'revelry'];
/** The ground's nudge is deliberately small (at most 0.3 per value). */
const GROUND_TILT: [RegExp, Culture][] = [
  [/mountain|crag|ridge|slope|scree/i, { martial: 0.3, thrift: 0.2 }], [/coast|shore|strand|sea|tide/i, { openness: 0.3 }],
  [/marsh|fen|bog|mire|reed/i, { openness: -0.2, piety: 0.2 }], [/plain|downs|steppe|meadow|pony/i, { revelry: 0.2, martial: 0.1 }],
  [/forest|wood|grove|copse/i, { piety: 0.2, openness: -0.1 }], [/ruin|barrow|cairn/i, { piety: 0.3 }],
];
const HERITAGE_TILT: Record<Heritage, Culture> = {
  preacher: { piety: 0.6, revelry: -0.3 }, leviathan: { martial: 0.6, openness: 0.3 }, contraries: { openness: 0.6, order: -0.4 },
  urn: { thrift: 0.5, piety: 0.3 }, melancholy: { revelry: -0.5, thrift: 0.3 }, refusal: { openness: -0.6, order: -0.2 },
};
const clamp = (n: number) => Math.max(-3, Math.min(3, Math.round(n * 100) / 100));
const INERTIA = 0.8;

/** The founding temper: large, seeded, never derived from the ground alone. */
function foundingTemper(g: Community): Culture {
  return Object.fromEntries(VALUES.map(v => [v, (((hash(`${g.id}#${g.siteId}#temper#${v}`) >>> 0) % 31) - 15) / 10])) as Culture;
}
/** The pressures acting now; the saved culture moves a fifth of the way toward them each cycle. */
export function culturalPressure(s: AmnesiacState, g: Community): Culture {
  const out: Record<Value, number> = { order: 0, piety: 0, openness: 0, martial: 0, thrift: 0, revelry: 0 };
  const add = (c: Culture, w = 1) => { for (const v of VALUES) out[v] += (c[v] ?? 0) * w; };
  const ground = groundOf(s, g);
  for (const [re, tilt] of GROUND_TILT) if (re.test(ground)) add(tilt);
  add(foundingTemper(g));
  const people = g.residents.map(id => s.characters.find(c => c.id === id)).filter((c): c is CharacterCard => !!c);
  const n = Math.max(1, people.length);
  for (const c of people) {
    const k = capacitiesOf(c);
    add({ order: k.scruple * 0.3, piety: k.scruple * 0.2, openness: k.plasticity * 0.4, martial: k.brawn * 0.3, thrift: k.cunning * 0.2 }, 1 / n);
    add(HERITAGE_TILT[heritageOf(c).id], 1 / n);
    // Culture is a lagging projection of transmitted practices, not their container of truth.
    const held = adoptedReplicators(s, c);
    for (const r of held) {
      const weight = (c.cultural?.positions[r.id]?.adoption ?? 0) * (0.5 + r.salience) * 3 / (n * Math.max(1, held.filter(x => x.domain === r.domain).length));
      if (r.domain === 'technique') add({ thrift: r.payload.shortcut * 0.4, openness: Math.min(1, r.generation * 0.1) }, weight);
      else if (r.domain === 'precedent') add({ order: r.payload.force === 'obligation' ? 0.6 : -0.2, openness: r.payload.scope === 'strangers' ? 0.3 : 0 }, weight);
      else if (r.domain === 'etiology') add({ piety: r.payload.cause === 'ancestral' ? 0.6 : r.payload.cause === 'unknown' ? -0.2 : 0.2 }, weight);
      else if (r.domain === 'ritual') add({ order: r.payload.participation === 'neighbours' ? 0.4 : -0.2, piety: r.payload.frequency === 'daily' ? 0.4 : 0.1, revelry: r.payload.participation === 'neighbours' ? 0.2 : 0 }, weight);
      else if (r.domain === 'architecture') add({ thrift: r.payload.adaptation === 'original' ? 0 : 0.4, order: r.payload.communal ? 0.3 : -0.1 }, weight);
      else if (r.domain === 'lexicon') add({ openness: -Math.min(0.4, r.payload.drift * 0.05) }, weight);
      else if (r.domain === 'style') add({ revelry: r.payload.elaboration * 0.4, thrift: -r.payload.elaboration * 0.3 }, weight);
      else if (r.domain === 'doctrine') add({ piety: r.payload.confidence * 0.6, order: r.payload.warrant === 'contractual' || r.payload.warrant === 'lineage' ? 0.3 : 0, openness: r.payload.warrant === 'purifying' ? -0.3 : 0 }, weight);
    }
  }
  const resentment = g.resentment ?? 0;
  add({ martial: resentment * 0.15, order: -resentment * 0.1 });
  const hungry = people.filter(c => (c.life?.food ?? 3) <= 1).length / n;
  add({ thrift: hungry, revelry: -hungry, piety: hungry * 0.5 });
  const coins = people.reduce((t, c) => t + (c.life?.coins ?? 0), 0) / n;
  add({ revelry: Math.min(1, coins / 6), thrift: -Math.min(0.5, coins / 12) });
  const events = (s.world?.events ?? []).filter(e => e.settlementId === g.id);
  const crimes = events.filter(e => e.kind === 'crime').length;
  add({ order: Math.min(1.5, crimes * 0.25) });   // repeated wrongs breed a taste for law
  add({ openness: Math.min(1, (g.techs?.length ?? 0) * 0.2) });
  if (g.creed) add(g.creed.kind === 'ascetics' ? { revelry: -1, piety: 0.5 } : g.creed.kind === 'raiders' ? { martial: 1 } : g.creed.kind === 'levellers' ? { order: -0.5, thrift: 0.5 } : { openness: -1 });
  const depth = composeDepths(g.atomic?.history);
  if (depth.firstCauseDepth >= 1) add({ piety: Math.min(1, depth.firstCauseDepth / 6), thrift: (g.atomic?.signals.find(v => v.id === 'material_stress')?.value ?? 0) * 0.4, order: depth.type === 'cascading' ? 0.4 : 0 });
  return out;
}
export function evolveCulture(s: AmnesiacState, g: Community): Culture {
  const now = g.culture ?? foundingTemper(g);
  const p = culturalPressure(s, g);
  return Object.fromEntries(VALUES.map(v => [v, clamp((now[v] ?? 0) * INERTIA + (p[v] ?? 0) * (1 - INERTIA))])) as Culture;
}
/** A custom appears the first time a value runs strong or weak; each has its own wording. */
export const CUSTOMS: Record<Value, [string, string]> = {
  order: ['Every quarrel must be brought before the elders; private vengeance is punished.', 'No one may sit in judgement on another; each settles their own scores.'],
  piety: ['Nothing is begun before the house is blessed, and every harvest is first offered.', 'They mock omens openly and work through holy days.'],
  openness: ['A stranger who brings a new skill is fed for a season without question.', 'Strangers are met at the boundary and walked out again by dusk.'],
  martial: ['Every youth must take a blow without flinching before they count as grown.', 'Weapons are left outside the boundary stone; to bear one inside is a disgrace.'],
  thrift: ['A third of every store is sealed against the lean year and never opened lightly.', 'They spend what they have the day they have it, and think the hoarder sick.'],
  revelry: ['Every bargain is closed with a wager, and every wager with a song.', 'Drink, dice and dancing are forbidden; leisure is spent in silence.'],
};
export function emergingCustoms(culture: Culture, held: string[]): string[] {
  return VALUES.flatMap(v => { const n = culture[v] ?? 0; const t = n >= 1.4 ? CUSTOMS[v][0] : n <= -1.4 ? CUSTOMS[v][1] : undefined; return t && !held.includes(t) ? [t] : []; });
}
/** How two communities differ, for tests and talk: the sum of absolute value gaps. */
export const cultureDistance = (a: Culture, b: Culture) => VALUES.reduce((t, v) => t + Math.abs((a[v] ?? 0) - (b[v] ?? 0)), 0);
export function describeCulture(c?: Culture): string {
  if (!c) return 'their ways are not yet settled';
  const ranked = VALUES.map(v => [v, c[v] ?? 0] as const).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2);
  const word: Record<Value, [string, string]> = { order: ['lawful', 'lawless'], piety: ['devout', 'irreverent'], openness: ['welcoming', 'closed'], martial: ['warlike', 'peaceable'], thrift: ['frugal', 'spendthrift'], revelry: ['festive', 'austere'] };
  return ranked.map(([v, n]) => word[v][n >= 0 ? 0 : 1]).join(' and ');
}
