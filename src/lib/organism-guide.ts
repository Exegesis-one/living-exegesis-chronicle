// A field-guide entry for any lineage in a world's tree: what it is, what it looks like, where it lives, how it lives and breeds, what it
// holds (smell, taste, poison, food), and the line it came down by. Everything is read from the tree (organism-phenotype.ts, the nodes'
// own traits, habitat, mating and genome events); nothing is written by hand for a species and nothing is saved. This is the objective
// account (what is so); what a person says of it is native-explain.ts, which is this filtered through what she noticed and got wrong.
import { phenotypes, phenotypeOf, STATES, type Phenotype, type Char, type PhenotypeWorld } from './organism-phenotype';
import type { EcologicalNode } from './descent-types';

type W = PhenotypeWorld & { descent: PhenotypeWorld['descent'] & { pav: { fluidMedium: string; fluidDensity: string; energyFlux: string; mineralPrecipitation: string } } };
const FLUID: Record<string, string> = { 'aqueous-rapid': 'water', 'viscous-hydrocarbon': 'thick oily liquid', ammoniacal: 'ammoniacal liquid', 'vapor-sparse': 'thin vapour' };
const MINERAL: Record<string, string> = { 'silica-heavy': 'glassy silica', 'ferrous-alkaline': 'iron', 'evaporite-brine': 'salt', 'carbon-neutral': 'woody carbon' };
const metres = (m: number) => m < 0.001 ? `${(m * 1000).toFixed(2)} mm` : m < 0.1 ? `${(m * 100).toFixed(1)} cm` : m < 1 ? `${(m * 100).toFixed(0)} cm` : `${m.toFixed(1)} m`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (a: string[]) => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const lvl = (x: number, lo: string, mid: string, hi: string) => x < 0.34 ? lo : x < 0.67 ? mid : hi;

const FORM: Record<string, string> = { film: 'a thin living film spread over a surface', mat: 'a low mat', creeping: 'a creeper lying along the ground', tufted: 'a tuft or clump', upright: 'a self-supporting upright plant', climbing: 'a climber that leans on what stands', drifting: 'a drifter carried by the medium', burrowing: 'a burrower in the ground or sediment', crawling: 'a crawler on surfaces', swimming: 'a swimmer', walking: 'a walker on limbs', flying: 'a flier' };
const SUPPORT: Record<string, string> = { soft: 'soft-bodied, held up by pressure of its own fluids', fibrous: 'held by tough fibre', mineralised: 'stiffened with mineral' };
const BRANCH: Record<string, string> = { single: 'a single unbranched axis', forked: 'repeatedly forking axes', whorled: 'branches set in rings', plumed: 'a feathery spread of fine branches', clustered: 'crowded short branches' };
const SURFACE: Record<string, string> = { smooth: 'smooth', ridged: 'ridged', scaled: 'scaled', furred: 'furred', crusted: 'crusted' };
const ORGAN_P: Record<string, string> = { sheets: 'broad flat sheets held to the light', threads: 'fine threads', lobes: 'fat lobes', spines: 'spines and needles' };
const ORGAN_A: Record<string, string> = { filter: 'a straining mouth that sieves what drifts past', jaws: 'jaws', probe: 'a probing, piercing mouth', beak: 'a hard beak' };
const DISPLAY: Record<string, string> = { none: 'no showy parts', knobs: 'knobs', spikes: 'spikes', plumes: 'plumes', clusters: 'showy clusters' };
const HEAD: Record<string, string> = { single: 'one to a stem', rowed: 'set in rows along a stem', tight: 'packed into one tight head', loose: 'in loose sprays' };
const SPREAD: Record<string, string> = { none: 'does not spread of itself', runners: 'spreads by runners along the ground', wind: 'sends seed on the wind', float: 'sends seed afloat', carried: 'sends seed on whatever passes (clinging)' };
const STORE: Record<string, string> = { none: '', root: 'a swollen store in its root', stem: 'a swollen store in its stem', seed: 'fat laid up in its seed' };
const FRUIT: Record<string, string> = { none: '', fleshy: 'soft, fleshy fruit', dry: 'dry fruit', pod: 'seed in pods' };
const ANCHOR: Record<string, string> = { none: '', taproot: 'a single deep taproot', fibrous: 'a spread of fibrous roots', holdfast: 'a holdfast gripping rock or sediment', buttress: 'buttresses that brace it against toppling' };
const SKELETON: Record<string, string> = { none: 'no skeleton', hydrostatic: 'a fluid-filled body that holds its shape by pressure', shell: 'an outer shell', jointed: 'a jointed outer skeleton', internal: 'an internal skeleton' };
const SYMMETRY: Record<string, string> = { none: 'no regular symmetry', radial: 'radial symmetry (the same all round)', bilateral: 'bilateral symmetry (a front, a back and two matching sides)' };
const DEFENCE: Record<string, [string, string]> = { none: ['has no particular defence', 'has no particular defence'], armour: ['is armoured', 'is armoured'], spines: ['is armed with spines', 'is armed with thorns'], venom: ['carries venom', 'is poisonous to eat or touch'], camouflage: ['hides by matching its surroundings', 'hides by matching its surroundings'], speed: ['escapes by speed', 'escapes by speed'] };
const REARING: Record<string, string> = { scatter: 'scatters its young or spores and gives them nothing more', eggs: 'lays eggs', brood: 'broods its young', live: 'bears its young alive and feeds them' };
const SOCIETY: Record<string, [string, string]> = { solitary: ['lives alone', 'grows alone'], pairs: ['lives in pairs', 'grows in pairs'], groups: ['lives in groups', 'grows in stands'], colony: ['lives in a colony', 'grows as a clone'] };
const DIET: Record<string, string> = { none: '', grazer: 'grazes on what grows', browser: 'browses on parts of living makers', hunter: 'hunts other animals', scavenger: 'feeds on what is dead', parasite: 'lives on or in another body', filterer: 'strains what drifts by' };
const ACTIVITY: Record<string, string> = { day: 'by day', night: 'by night', dusk: 'at dawn and dusk', any: 'at any hour' };
const CYCLE: Record<string, string> = { brief: 'a season or less', seasonal: 'about a year', 'many-year': 'many years', 'long-lived': 'longer than a person' };

export interface Entry { id: string; niche: EcologicalNode['niche']; kind: 'plant' | 'animal' | 'other'; summary: string; sections: { title: string; text: string }[]; line: { generation: number; id: string; gained: string }[]; living: boolean }
/** The chain of ancestors from the first cell to this lineage (oldest first). */
export function ancestry(w: PhenotypeWorld, id: string): EcologicalNode[] {
  const by = new Map(w.descent.radiation.nodes.map(n => [n.id, n])), out: EcologicalNode[] = []; let n = by.get(id), guard = 0;
  while (n && guard++ < 1000) { out.push(n); n = by.get(n.parents[0] ?? ''); }
  return out.reverse();
}
const WORD: Partial<Record<Char, (st: string) => string>> = { form: st => FORM[st]!, support: st => SUPPORT[st]!, symmetry: st => SYMMETRY[st]!, skeleton: st => SKELETON[st]!, organ: st => ORGAN_P[st] ?? ORGAN_A[st] ?? st, cycle: st => `lives ${CYCLE[st]}`, defence: st => DEFENCE[st]![0], society: st => SOCIETY[st]![0], diet: st => DIET[st]! };
const KEY: Char[] = ['form', 'support', 'skeleton', 'symmetry', 'organ', 'diet', 'defence', 'society', 'cycle'];
export function entryOf(w: W, id: string): Entry | undefined {
  const ph = phenotypeOf(w, id), n = w.descent.radiation.nodes.find(x => x.id === id); if (!ph || !n) return undefined;
  const maker = n.niche === 'harvester', animal = n.niche === 'ingestor', kind: Entry['kind'] = maker ? 'plant' : animal ? 'animal' : 'other', s = ph.s, pav = w.descent.pav;
  const sec: Entry['sections'] = [], add = (title: string, ...parts: (string | false | undefined)[]) => { const t = parts.filter(Boolean).join(' '); if (t) sec.push({ title, text: t }); };
  const hab = n.habitat ?? 0, fluid = FLUID[pav.fluidMedium] ?? 'its liquid';
  add('Form', `${cap(FORM[s.form]!)}, ${metres(ph.length)} long, ${s.support === 'mineralised' && maker ? `stiffened with ${MINERAL[pav.mineralPrecipitation] ?? 'mineral'}` : SUPPORT[s.support]}, with a ${SURFACE[s.surface]} surface${maker && s.support !== 'mineralised' ? ` laid with ${MINERAL[pav.mineralPrecipitation] ?? 'mineral'}` : ''}.`,
    maker ? `It has ${BRANCH[s.branching]}; its working parts are ${ORGAN_P[s.organ]}.` : `${cap(SYMMETRY[s.symmetry]!)}; ${SKELETON[s.skeleton]}.`,
    animal && `It feeds with ${ORGAN_A[s.organ]}${ph.eyes ? `, sees with ${ph.eyes} eye${ph.eyes === 1 ? '' : 's'}` : ', has no eyes'}${ph.limbs ? ` and moves on ${ph.limbs} limbs` : ''}.`,
    s.display !== 'none' && `It shows ${DISPLAY[s.display]}.`,
    maker ? `Its blooms are ${HEAD[s.head]}.` : undefined,
    maker && ANCHOR[s.anchor] && `It is anchored by ${ANCHOR[s.anchor]}.`);
  add('Where it lives', `${hab < 0.2 ? `In the open ${fluid}` : hab < 0.5 ? `In the shallows and wet margins of ${fluid}` : hab < 0.8 ? `On the shore and damp ground` : 'On dry ground'}, ${animal ? 'active' : 'in light'} ${maker ? 'by day' : ACTIVITY[s.activity]}.`,
    animal && `${cap(SOCIETY[s.society]![0])}${DIET[s.diet] ? `; it ${DIET[s.diet]}` : ''}.`, maker && `It ${SOCIETY[s.society]![1]}.`, `It ${DEFENCE[s.defence]![maker ? 1 : 0]}.`);
  add('Life and breeding', `It lives ${CYCLE[s.cycle]}.`, `It ${REARING[s.rearing]}${n.mating ? `; mating: ${n.mating.mode} by way of ${n.mating.channel}` : ''}.`, maker && `${cap(SPREAD[s.spread]!)}.`,
    (maker || s.fruit !== 'none') && `${maker ? 'Its fruit or young can be taken' : 'It can be hunted'} for about ${Math.max(1, Math.round(ph.window * 52))} weeks of the year.`,
    maker && [STORE[s.store], FRUIT[s.fruit]].filter(Boolean).length ? `It bears ${list([STORE[s.store], FRUIT[s.fruit]].filter(Boolean) as string[])}.` : undefined);
  const c = ph.chem; add('What it is made of', c && `Smell: ${s.scent === 'none' ? 'none to speak of' : s.scent}. Colour: ${ph.palette[STATES.hue.indexOf(s.hue as 'a')]}.`,
    c && `Taste: ${c.bitter > 0.65 ? 'strongly bitter' : c.bitter > 0.45 ? 'bitter' : c.sweet > 0.55 ? 'sweet' : 'bland'}${c.sweet > 0.55 && c.bitter > 0.45 ? ' under the bitter' : ''}. Food value: ${lvl(c.nutrient, 'little', 'fair', 'high')}.`,
    c && (c.toxic > 0.46 ? `It holds poison (${lvl(c.toxic - 0.3, 'mild', 'real', 'deadly')}; ${c.toxType === 'labile' ? 'lost to heat' : c.toxType === 'soluble' ? 'washes out in water' : c.toxType === 'surface' ? 'sits on the surface and can be scraped off' : 'stable: cooking and washing do not remove it'}).` : 'It holds no poison worth the name.'),
    c && `It makes ${c.compounds} of this world's compounds.`);
  // The line it came down by: each time a body-plan character changed.
  const chain = ancestry(w, id), by = new Map(w.descent.radiation.nodes.map(x => [x.id, x])), line: Entry['line'] = [], all = phenotypes(w);
  chain.forEach((a, i) => { const p = all.get(a.id); if (!p || !i) return; const g = p.novel.filter(ch => KEY.includes(ch) && WORD[ch]).map(ch => `${ch}: ${WORD[ch]!(p.s[ch])}`); if (g.length) line.push({ generation: a.generation, id: a.id, gained: g.join('; ') }); });
  const near = w.descent.radiation.nodes.filter(x => x.parents[0] === n.parents[0] && x.id !== id && x.population > 0 && x.extinctAt === undefined && x.niche === n.niche);
  const nodeAt = by.get(n.parents[0] ?? ''), ev = n.event;
  add('Its place in the tree', `Generation ${n.generation}${nodeAt ? `, descended from ${nodeAt.id} (generation ${nodeAt.generation})` : ''}; ${chain.length} lineages stand between it and the first cell.`,
    ev && `It began as ${ev.kind === 'duplicate' ? `a duplication of a ${ev.family} gene` : ev.kind === 'loss' ? `a loss of a ${ev.family} gene` : ev.kind === 'transfer' ? `a ${ev.family} gene taken from another lineage` : ev.kind === 'capture' ? `a captured ${ev.family} gene` : `a change in a ${ev.family} gene`}.`,
    n.exchange ? 'Its kind exchange genes.' : 'Its kind do not exchange genes.', ph.novel.length ? `From its parent it differs in ${list(ph.novel.map(ch => `${ch} (${s[ch]})`))}.` : 'It does not differ from its parent in any body-plan character.',
    near.length ? `Living sisters: ${near.length} (${near.slice(0, 3).map(x => x.id).join(', ')}${near.length > 3 ? '…' : ''}).` : 'It has no living sister lineage.');
  const living = n.population > 0 && n.extinctAt === undefined;
  const summary = `${animal ? `${cap(DIET[s.diet] || 'animal')}` : cap(FORM[s.form]!)}, ${metres(ph.length)}; ${s.scent === 'none' ? 'unscented' : `${s.scent}-smelling`}${c && c.toxic > 0.46 ? ', poisonous' : ''}${animal ? `, ${SKELETON[s.skeleton]}` : ''}`;
  return { id, niche: n.niche, kind, summary, sections: sec, line, living };
}
export type { Phenotype };
