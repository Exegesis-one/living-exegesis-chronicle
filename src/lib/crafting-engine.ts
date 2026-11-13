// Property-driven crafting. Pure and deterministic: material properties are read from a concept's own
// recorded parts and this world's planetary fields (PAV), never a recipe table. The weights below are
// this engine's own posits, labelled as such, not measured material science.
import type { NativeCivilization, NativeConcept, NativePosit, NativeReceipt, NativeStory } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { coinWord } from './word-lineage';
import { hash } from './library';

export interface MaterialProps { rigidity: number; tensility: number; porosity: number; reactivity: number; resonance: number }
export type CraftRole = 'tool' | 'vessel' | 'counterform';
export interface CraftCandidate { role: CraftRole; materialIds: string[]; fit: number; props: MaterialProps; describe: string; why: string }
export interface CraftFailure { kind: 'slurry' | 'slag'; describe: string }
export interface NativeArtifact { id: string; role: CraftRole; materialIds: string[]; makerId: string; siteId: string; describe: string; tick: number }
const CRAFTABLE = new Set(['organism', 'remains', 'ground', 'tool']);
const c01 = (x: number) => Math.max(0, Math.min(1, x));

export function materialProps(w: NativeCivilization, c: NativeConcept): MaterialProps {
  const f = new Set(c.features), pav = w.descent.pav, j = (k: string) => (hash(`${w.descent.seed}:mat:${c.id}:${k}`) % 1000) / 1000 * 0.15;
  const has = (x: string) => f.has(x) ? 1 : 0;
  const mineral = pav.mineralPrecipitation === 'silica-heavy' ? 0.2 : pav.mineralPrecipitation === 'ferrous-alkaline' ? 0.15 : 0;
  const keeps = pav.dissipationRate === 'rapid-weathering' ? -0.15 : pav.dissipationRate === 'glass-static' ? 0.1 : 0.05;
  return {
    rigidity: c01(0.2 + 0.4 * has('part:axis') + 0.25 * has('remains') + 0.2 * has('ground:heavy') + mineral + keeps + j('r')),
    tensility: c01(0.15 + 0.5 * has('part:tether') + 0.2 * has('trait:pliant') + 0.15 * has('trait:branching') - 0.2 * has('ground') + j('t')),
    porosity: c01(0.2 + 0.4 * has('part:matrix') + 0.3 * has('ground:running') - 0.2 * has('part:envelope') + j('p')),
    reactivity: c01(0.1 + 0.3 * (pav.fluidMedium === 'ammoniacal' ? 1 : 0) + 0.25 * (pav.mineralPrecipitation === 'evaporite-brine' ? 1 : 0) + 0.2 * has('niche:microbe') + j('x')),
    resonance: c01(0.1 + 0.4 * has('part:aperture') + 0.25 * has('part:axis') * has('remains') + 0.2 * (pav.fluidDensity === 'thin-gaseous' ? 0 : 1) * has('part:envelope') + j('s')),
  };
}
const ROLE: Record<CraftRole, { score: (p: MaterialProps) => number; noun: string; why: string }> = {
  tool: { score: p => (p.rigidity + p.tensility) / 2 - p.porosity * 0.3, noun: 'bound working edge', why: 'stiff enough to bear a push and tethered so it holds together' },
  vessel: { score: p => (p.rigidity + (1 - p.porosity)) / 2 - p.reactivity * 0.3, noun: 'closed holder', why: 'tight enough to keep what is put in it' },
  counterform: { score: p => p.resonance * 0.7 + p.rigidity * 0.3, noun: 'sounding counterform', why: 'it rings, so it can be used to mark an occasion rather than do a task' },
};
/** Two or three materials in; up to three distinct candidates out (or a failure the people can still react to). */
export function combineMaterials(w: NativeCivilization, ids: string[]): { candidates: CraftCandidate[]; failure?: CraftFailure } {
  const concepts = nativeConcepts(w), mats = ids.map(id => concepts.get(id)).filter((c): c is NativeConcept => !!c && CRAFTABLE.has(c.kind));
  if (mats.length < 2) return { candidates: [] };
  const ps = mats.map(m => materialProps(w, m)), keys = Object.keys(ps[0]!) as (keyof MaterialProps)[];
  // Bond posit: the weakest link sets rigidity; the strongest tether carries tension; pores and reactivity add.
  const props: MaterialProps = {
    rigidity: Math.min(...ps.map(p => p.rigidity)) * 0.6 + Math.max(...ps.map(p => p.rigidity)) * 0.4,
    tensility: Math.max(...ps.map(p => p.tensility)),
    porosity: c01(ps.reduce((a, p) => a + p.porosity, 0) / ps.length * 1.1),
    reactivity: c01(ps.reduce((a, p) => a + p.reactivity, 0) / ps.length * (1 + 0.2 * (ps.length - 1))),
    resonance: ps.reduce((a, p) => a + p.resonance, 0) / ps.length,
  };
  void keys;
  const names = mats.map(m => m.describe.replace(/^the /, '')).join(' with ');
  const candidates = (Object.keys(ROLE) as CraftRole[]).map(role => ({ role, fit: ROLE[role].score(props) }))
    .filter(x => x.fit >= 0.3).sort((a, b) => b.fit - a.fit).slice(0, 3)
    .map(({ role, fit }) => ({ role, fit, props, materialIds: mats.map(m => m.id), describe: `a ${ROLE[role].noun} of ${names}`, why: ROLE[role].why }));
  if (candidates.length) return { candidates };
  return { candidates, failure: props.porosity > props.rigidity
    ? { kind: 'slurry', describe: `the ${names} would not set; it ran into an unstable slurry` }
    : { kind: 'slag', describe: `the ${names} fused but cracked into brittle slag` } };
}
/** The maker shows the artifact to everyone at their site. A daughter word is coined from its nearest
 * held relative; neighbours who already keep repeating practices hold it the other way, the rest test it. */
export function injectArtifact(w: NativeCivilization, makerId: string, cand: CraftCandidate): NativeCivilization {
  const maker = w.people.find(p => p.id === makerId), d = w.descent;
  if (!maker || !d.body || !d.signals) return w;
  const id = `artifact:${(w.artifacts?.length ?? 0)}:${cand.role}`;
  const concepts = nativeConcepts(w);
  const features = [...new Set(cand.materialIds.flatMap(m => concepts.get(m)?.features ?? [])), `craft:${cand.role}`, 'tool'];
  const ctx = { worldSeed: d.seed, body: d.body, channels: d.body.channels, dense: d.pav.fluidDensity !== 'thin-gaseous', base: d.signals.best };
  const word = coinWord(ctx, { id, features, frequency: 0.3 }, d.lexicon, 24);
  const tick = w.ticks, form = word.form.units;
  const art: NativeArtifact = { id, role: cand.role, materialIds: cand.materialIds, makerId, siteId: maker.siteId, describe: cand.describe, tick };
  const episodes: NativeReceipt[] = [], peopleNext = w.people.map(p => ({ ...p, known: { ...p.known }, stories: [...p.stories], posits: [...(p.posits ?? [])] }));
  const practiceId = `practice:${id}`;
  for (const p of peopleNext.filter(p => p.siteId === maker.siteId)) {
    const isMaker = p.id === makerId, eid = `ep:craft:${id}:${p.id}`;
    const traditional = !isMaker && cand.role !== 'counterform' && w.practices.filter(g => p.games.includes(g.id) && g.criterion === 'repetition').length > w.practices.filter(g => p.games.includes(g.id) && g.criterion === 'outcome').length;
    episodes.push({ id: eid, tick, actor: makerId, listener: p.id, referent: id, gameId: practiceId, parentIds: [id, ...cand.materialIds], form, received: form, success: !traditional, effort: 1, response: traditional ? 'repair' : 'coordinate', outcome: traditional ? 0 : 1 });
    p.known[id] = { form, receiptId: eid };
    const story: NativeStory = { id: `story:${eid}`, episodeId: eid, fromId: makerId, parentIds: [eid], kind: 'witnessed', retainedForm: form, explanationHeld: !traditional, referent: id };
    p.stories.push(story);
    if (!p.games.includes(practiceId)) p.games = [...p.games, practiceId];
    if (!isMaker) p.posits.push({ id: `posit:${eid}`, aboutId: makerId, state: traditional ? 'kept-other-way' : 'came-to-trust', episodeId: eid, grounds: [eid] } satisfies NativePosit);
  }
  const ok = episodes.filter(e => e.success).length;
  return { ...w, people: peopleNext, episodes: [...w.episodes, ...episodes], artifacts: [...(w.artifacts ?? []), art],
    descent: { ...d, lexicon: [...d.lexicon, word] },
    practices: [...w.practices, { id: practiceId, referent: id, parentIds: [id], sequence: form, criterion: cand.role === 'counterform' ? 'repetition' : 'outcome', usages: episodes.map(e => e.id), successes: ok }],
    records: [...w.records, { id, parents: [...cand.materialIds, word.parent], step: tick, domain: 'tool', process: `crafted ${cand.role}`, parts: ['tether'], values: { fit: cand.fit, ...cand.props }, reason: `Shaped by the player's chosen intent; ${cand.why}.` }],
  };
}
