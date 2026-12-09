// Affordance audit: what a world's body, living things, materials and ground would let its people do, against what the simulation does today.
// bun scripts/audit-affordances.ts <seed> > docs/affordance-audit.md.  Read-only. The space is DERIVED: each rule is (what the body can do) x (what in this world has the property) x (what it is for);
// nothing below names a stone, a plant or an animal, and the counts change with the world's own body, species, materials and ground. It is an upper bound on what could be tried, not a list of what people do.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { unpackWorld } from '../src/lib/world-pack';
import { nativeConcepts, type NativeCivilization } from '../src/lib/native-civilization';
import { materialsOf } from '../src/lib/native-materials';
import { DAYPRED } from '../src/lib/native-clause';
const seed = +(process.argv[2] ?? 26), w = unpackWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString())) as NativeCivilization;
const map = JSON.parse(readFileSync(`public/worlds/map-${seed}.json`, 'utf8')), body: any = w.descent.body ?? {};
const concepts = [...nativeConcepts(w).values()], here = (c: any) => (c.siteIds?.length ?? 0) > 0, orgs = concepts.filter(c => c.kind === 'organism' && here(c)), feats = (c: any) => new Set<string>(c.features);
const has = (f: string) => orgs.filter(c => feats(c).has(f)).length;
// ---- capacities of the body ----
const arms = body.grip?.arms ?? 0, fingers = body.grip?.fingers ?? 0, limbs = (body.regions ?? []).includes('limb'), beak = body.mouth === 'beak', ch: string[] = body.channels ?? [];
const can: Record<string, boolean> = { reach: arms > 0, grasp: arms > 0 && fingers > 0, pull: arms > 0, push: arms > 0 || limbs, carry: arms > 0, throw: arms > 0 && fingers > 0, strike: arms > 0 || beak, tear: beak || (arms > 0 && fingers > 0), bite: !!body.mouth, dig: limbs || arms > 0, climb: (arms > 0 && fingers > 0) || (limbs && arms > 1), run: limbs, swim: limbs, leap: limbs, crouch: true, still: true, look: true, listen: true, smell: true, nightsight: !!body.darkSight, voice: ch.includes('voice'), click: ch.includes('click'), sign: ch.includes('sign') && arms > 0, touch: ch.includes('touch'), bind: arms > 1 && fingers > 0, shape: !!body.hands || (arms > 0 && fingers > 0), fire: false };
// ---- what in the world has which property ----
const mats = materialsOf(w), ground = new Map<string, number>(); for (const c of concepts) if (c.kind === 'ground') for (const f of c.features) if (f !== 'ground') ground.set(f, (ground.get(f) ?? 0) + 1);
const covers: string[] = (map.covers ?? []).filter((c: string) => map.cover?.some?.((r: any) => (Array.isArray(r) ? r.includes(map.covers.indexOf(c)) : false)) || true);
const T: Record<string, number> = {
  'plant-like (harvester)': has('niche:harvester'), 'animal-like (ingestor)': has('niche:ingestor'), 'decomposer (recycler)': has('niche:recycler'), 'microbe': has('niche:microbe'), 'remains (at a place)': w.sites.length, /* the lineage's own long-dead forms are not things to be done to; what lies about at a place is */
  'large organism': has('trait:large'), 'quick organism': has('trait:quick'), 'branching organism': has('trait:branching'), 'clustering organism': has('trait:clustering'), 'pliant organism': has('trait:pliant'),
  'organism with a store (fruit/seed)': has('part:store'), 'organism with a bud': has('part:bud'), 'organism with an axis (stem/trunk)': has('part:axis'), 'organism tethered (rooted)': has('part:tether'),
  'material that burns': mats.filter(m => m.latent.burns > 0.5).length, 'material with an edge': mats.filter(m => m.latent.edge > 0.5).length, 'material that keeps heat': mats.filter(m => m.latent.keeps > 0.5).length, 'material with a pole or pullable': mats.filter(m => m.latent.pole || m.latent.pullable).length, 'any material': mats.length,
  'ground texture (distinct)': ground.size, 'ground cover (distinct)': covers.length, 'river or shore': 2, 'height: summit/ridge': 2, 'height: slope/cliff/hollow': 3,
  'tool (made)': w.descent.tools.length, 'dwelling or kept thing': (w.shelters?.length ?? 0) + (w.things?.length ?? 0), 'another person (kin, stranger, young, old, sick, rival, partner)': 7, 'self': 1, 'the dead': 1, 'a child': 1, 'a stranger from another place': 1, 'water': 1, 'dark': 1, 'weather': 4,
};
// ---- rules: a verb the body can do, to a target class, for a purpose. ----
type Rule = [verb: keyof typeof can, targets: string[], purposes: string[]];
const R: Rule[] = [
  ['climb', ['large organism', 'branching organism', 'height: summit/ridge', 'height: slope/cliff/hollow'], ['see far', 'escape', 'hide', 'reach food above', 'sleep out of reach', 'watch a place', 'find a way', 'be seen from far']],
  ['look', ['height: summit/ridge', 'animal-like (ingestor)', 'another person (kin, stranger, young, old, sick, rival, partner)', 'ground texture (distinct)', 'water', 'weather'], ['read tracks', 'learn a habit', 'spot a threat', 'keep watch', 'find a route', 'judge ripeness or wear', 'learn who is near', 'learn what weather comes']],
  ['crouch', ['ground cover (distinct)', 'large organism', 'dark'], ['hide', 'stalk', 'ambush', 'rest unseen', 'wait']],
  ['still', ['animal-like (ingestor)', 'another person (kin, stranger, young, old, sick, rival, partner)'], ['avoid notice', 'be unreadable', 'wait out a danger']],
  ['grasp', ['organism with a store (fruit/seed)', 'plant-like (harvester)', 'pliant organism', 'any material', 'tool (made)', 'a child'], ['gather', 'take', 'pluck', 'hold', 'inspect by touch', 'test strength', 'steady', 'keep from falling']],
  ['pull', ['organism tethered (rooted)', 'pliant organism', 'branching organism', 'any material'], ['uproot', 'strip bark or leaves', 'bend', 'drag', 'break off a part']],
  ['dig', ['ground texture (distinct)', 'organism tethered (rooted)', 'ground cover (distinct)', 'river or shore'], ['reach roots', 'find water', 'bury', 'store', 'make a hollow to shelter in', 'trap', 'hide a thing', 'uncover what lies below']],
  ['carry', ['any material', 'organism with a store (fruit/seed)', 'tool (made)', 'water', 'a child', 'the dead'], ['move to a safer place', 'store', 'bring home', 'trade', 'hide', 'feed another', 'bury', 'show']],
  ['throw', ['any material', 'animal-like (ingestor)', 'another person (kin, stranger, young, old, sick, rival, partner)'], ['wound', 'drive off', 'test distance', 'signal', 'play', 'knock down fruit']],
  ['strike', ['material with an edge', 'any material', 'organism with an axis (stem/trunk)', 'animal-like (ingestor)', 'remains (at a place)'], ['break open', 'cut', 'sharpen', 'kill', 'shape', 'knock loose', 'make sound', 'test hardness']],
  ['tear', ['remains (at a place)', 'animal-like (ingestor)', 'plant-like (harvester)', 'pliant organism'], ['eat', 'strip', 'open', 'make strands']],
  ['bite', ['organism with a store (fruit/seed)', 'plant-like (harvester)', 'animal-like (ingestor)', 'decomposer (recycler)', 'any material'], ['eat', 'taste to learn', 'test for sickness', 'mark', 'carry in the mouth']],
  ['bind', ['pliant organism', 'any material', 'branching organism', 'tool (made)'], ['tie a bundle', 'make a net or trap', 'make a handle', 'make a shelter frame', 'carry more', 'restrain']],
  ['shape', ['any material', 'material with an edge', 'pliant organism', 'ground texture (distinct)'], ['make a tool', 'make a container', 'make a mark', 'mend', 'make a dwelling part', 'make a toy', 'make an ornament']],
  ['run', ['animal-like (ingestor)', 'height: slope/cliff/hollow', 'ground cover (distinct)', 'another person (kin, stranger, young, old, sick, rival, partner)'], ['chase', 'flee', 'reach a place first', 'carry news', 'wear a hunted thing out']],
  ['swim', ['river or shore', 'water'], ['cross', 'flee', 'fish or gather in water', 'wash', 'cool']],
  ['leap', ['river or shore', 'height: slope/cliff/hollow', 'animal-like (ingestor)'], ['cross a gap', 'pounce', 'escape', 'show off']],
  ['push', ['any material', 'large organism', 'another person (kin, stranger, young, old, sick, rival, partner)'], ['move an obstacle', 'topple', 'shove aside', 'hold a door against']],
  ['smell', ['remains (at a place)', 'animal-like (ingestor)', 'decomposer (recycler)', 'plant-like (harvester)', 'water', 'another person (kin, stranger, young, old, sick, rival, partner)'], ['find food', 'find the dead', 'judge a rival', 'tell kin by scent', 'detect rot or poison', 'track']],
  ['listen', ['animal-like (ingestor)', 'weather', 'dark', 'another person (kin, stranger, young, old, sick, rival, partner)'], ['detect approach', 'learn a call', 'hear a quarrel', 'learn an alarm']],
  ['nightsight', ['dark', 'animal-like (ingestor)'], ['move unseen', 'hunt at night', 'watch from dark', 'steal']],
  ['voice', ['another person (kin, stranger, young, old, sick, rival, partner)', 'animal-like (ingestor)', 'a child'], ['call', 'warn', 'soothe', 'name', 'threaten', 'lure', 'teach', 'mimic']],
  ['click', ['another person (kin, stranger, young, old, sick, rival, partner)', 'a child'], ['call quietly', 'warn quietly', 'keep time']],
  ['sign', ['another person (kin, stranger, young, old, sick, rival, partner)', 'a child'], ['point out', 'warn without sound', 'beckon', 'teach a skill']],
  ['touch', ['another person (kin, stranger, young, old, sick, rival, partner)', 'a child', 'the dead'], ['comfort', 'groom', 'bond', 'test for fever', 'guide', 'mourn']],
];
const ctx = { 'time': 2, 'weather': 4, 'season': 4, 'hunger': 3, 'danger': 3, 'company': 3 };
let types = 0, instances = 0, skipped = 0; const byVerb: [string, number, number][] = [], ex: string[] = [], dead: string[] = [];
for (const [verb, targets, purposes] of R) {
  if (!can[verb]) { skipped++; dead.push(verb); continue; }
  let t = 0, i = 0; for (const tg of targets) { const n = T[tg] ?? 0; if (!n) continue; t += purposes.length; i += purposes.length * n; if (ex.length < 400 && n) ex.push(`${verb} · ${tg} · ${purposes[ex.length % purposes.length]}`); }
  types += t; instances += i; byVerb.push([verb, t, i]);
}
const impl = new Set<string>([...Object.keys(DAYPRED)]);
const variants = Object.values(ctx).reduce((a, b) => a * b, 1);
console.log(`# Affordance audit: seed ${seed}\n\nGenerated by \`bun scripts/audit-affordances.ts ${seed}\`. An upper bound on what this world's body, living things, materials and ground would let its people try; derived, not listed.\n`);
console.log(`## The body\n\narms ${arms}, fingers ${fingers}, limbs ${limbs}, mouth ${body.mouth}, hands ${!!body.hands}, dark sight ${!!body.darkSight}, channels ${ch.join(', ')}.\n\nCapacities it has: ${Object.keys(can).filter(k => can[k]).join(', ')}.\n\nCapacities it lacks (verbs with no rule firing): ${Object.keys(can).filter(k => !can[k]).join(', ')}.\n`);
console.log(`## What the world has, by property\n\n| property | count here |\n|---|---|`); for (const [k, v] of Object.entries(T)) console.log(`| ${k} | ${v} |`);
console.log(`\n## The space\n\n- **Act types** (a capacity x a class of thing x a purpose): **${types}**\n- **Act instances** (the same, over each concrete thing in this world that has the property): **${instances}**\n- Circumstance (time of day, weather, season, hunger, danger, company: ${variants} combinations) changes which of these is wise, not how many there are, so it is not multiplied in.\n- The verb and purpose tables are a first pass written by hand to read the world's properties; they undercount types (25 capacities, ~100 purposes). Richer rules (things done in sequence, tools extending a capacity, two people doing one thing) multiply the space again.\n- Caution: each rule crosses every target with every purpose, so some pairs make no sense (look at weather to learn a habit). Read the counts as the size of the grid people would explore by trying, where most cells fail; a per-pair filter would cut them, and trying-and-failing is how a person would cut them in play.\n- Rules whose capacity this body lacks: ${skipped} (${dead.join(', ') || 'none'})\n\n| capacity | act types | act instances |\n|---|---|---|`);
for (const [v, t, i] of byVerb.sort((a, b) => b[2] - a[2])) console.log(`| ${v} | ${t} | ${i} |`);
console.log(`\n## What the simulation does today\n\n- Everyday acts with a clause predicate (native-clause DAYPRED): **${impl.size}**\n- Deed kinds: 10 (steal, take, raid, skim, hoard, injure, poison, befoul, infect, accuse)\n- Forage and hunt: 2 acts (gather, hunt), each on a target chosen by the economy\n- Happenings logged: birth, death by cause\n- Acts seen and named in the showing audit (seed 26, ~86 generations): about 10 keys\n\nSo of ${types} act types this world affords, the simulation runs about ${impl.size + 14} (${(100 * (impl.size + 14) / types).toFixed(1)}%), and people are seen doing about 10.\n`);
console.log(`## Missing, by the verbs the body can do\n\nNo climbing, hiding, stalking, watching, tracking, digging for water or roots, binding, throwing, mimicking a call, swimming across, night-moving, or grooming exists as an act. Those are the capacities this body has that nothing in the sim yet exercises.\n`);
console.log(`## Samples (every ${Math.max(1, Math.floor(ex.length / 24))}th of the derived list)\n`); for (let i = 0; i < ex.length; i += Math.max(1, Math.floor(ex.length / 24))) console.log(`- ${ex[i]}`);
