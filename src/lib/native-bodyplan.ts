// The body this world's people have, read off their own descent rather than assumed: bodyParts() (body-parts.ts) already accounts for every part of a lineage from its traits and genes and
// says which ancestor first had it. This turns that ledger, with the world's recorded body (mouth, how it senses in the dark, how the young are reared) and the planetary affordance vector,
// into a plan a model can be built from: how many sections of trunk, how many limbs and how many joints in each, arms and the fingers on them, eyes, the mouth, the extra organs (grafts)
// that genes beyond a family's canonical slots left on some other part, and the colour range the world's mineral chemistry allows.
// Nothing here is a species table: a world whose lineage never grew a part never gets it. Posits (stated): the hue ranges per mineral regime, and the host-to-shape mapping for grafts.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { bodyParts } from './body-parts';
import { hash } from './library';
import { phenotypeOf, growPhenotype, genesOf, type Phenotype } from './organism-phenotype';
import { LOCI } from './native-temperament';

export type GraftHost = 'limb' | 'trunk' | 'eye' | 'mouth' | 'arm' | 'head' | 'other';
export interface Graft { id: string; host: GraftHost; index: number; w: number; arose: string; originGen: number }
export interface BodyPlan {
  nodeId: string; trunk: number; head: boolean; limbs: number; joints: number; arms: number; fingers: number; eyes: number; mouth: string; grafts: Graft[];
  ornaments: number; stores: number; buds: number; size: number; mobility: number; sensing: number; manipulation: number; cohesion: number; ingestion: number;
  darkSight: boolean; hue: number; sat: number; /** how much of each part is inherited rather than new in this lineage */ inherited: number; why: string[];
  /** Display dimensions from retained gene-family dosage and inherited chunk tuning,
   * not saturated trait sums or fresh cosmetic dice. Mappings are graphic posits. */
  form?: { headWidth: number; headHeight: number; trunkWidth: number; limbReach: number; jaw: number; cover: string; sourceIds: string[] };
  /** The existing first-cell-to-lineage phenotype, not a cosmetic species preset. */
  phenotype?: Phenotype;
}
const HUES: Record<string, [number, number]> = { 'carbon-neutral': [70, 150], 'silica-heavy': [185, 245], 'ferrous-alkaline': [0, 40], 'evaporite-brine': [270, 330] };
const memo = new WeakMap<object, Map<string, BodyPlan>>();

export function bodyPlanOf(w: NativeCivilization, ancestorId: string): BodyPlan | undefined {
  const nodes = w.descent.radiation.nodes, n = nodes.find(x => x.id === ancestorId); if (!n) return undefined;
  let m = memo.get(nodes); if (!m) { m = new Map(); memo.set(nodes, m); } const hit = m.get(ancestorId); if (hit) return hit;
  const byId = new Map(nodes.map(x => [x.id, x] as const)), parts = bodyParts(n, byId), count = (k: string) => parts.filter(p => p.kind === k).length;
  const limbs = count('limb'), segments = count('segment'), arms = count('arm'), fingers = count('finger'), pav = w.descent.pav, body = w.descent.body, t = n.traits;
  const kindOf = (id: string): GraftHost => { const k = id.split('/')[1]?.split(':')[0]; return k === 'limb' || k === 'trunk' || k === 'eye' || k === 'mouth' || k === 'arm' || k === 'head' ? k : 'other'; };
  const grafts: Graft[] = parts.filter(p => p.kind === 'graft').map(p => ({ id: p.id, host: kindOf(p.parent ?? ''), index: Number((p.parent ?? '').split(':').pop()) || 0, w: Math.abs(n.genome?.find(g => g.id === p.gene?.id)?.w ?? 0.3), arose: p.gene?.arose ?? '', originGen: p.originGeneration }));
  const range = HUES[pav?.mineralPrecipitation ?? ''] ?? [0, 360], hue = range[0] + (range[1] - range[0]) * (hash(`${w.descent.seed}:hue:${n.id}`) % 1000) / 1000;
  const genes = n.genome ?? [], total = genes.reduce((s,g)=>s+Math.abs(g.w),0);
  const dose = (family: keyof typeof t) => total > 0 ? genes.filter(g=>g.family===family).reduce((s,g)=>s+Math.abs(g.w),0)/total*10 : 1;
  const tuned = (kind:string) => { const ps=parts.filter(p=>p.kind===kind); return ps.length?ps.reduce((s,p)=>s+p.scale,0)/ps.length:1; };
  // Dosage sums alone also converge near sapience. Retained copy multiplicity is
  // distinct: many small modules and few large ones must not draw the same contour.
  const dimension = (family:keyof typeof t,kind:string) => {
    const copies=genes.filter(g=>g.family===family).length;
    return Math.max(.6,Math.min(1.65,(.55+.16*Math.log2(1+copies)+.12*Math.sqrt(dose(family)))*tuned(kind)));
  };
  const form = { headWidth:dimension('sensing','eye'),headHeight:dimension('memory','head'),trunkWidth:dimension('cohesion','trunk'),limbReach:dimension('mobility','limb'),jaw:dimension('ingestion','mouth'),cover:w.descent.reproduction?.free.find(f=>f.id==='cover')?.value ?? 'unrecorded',sourceIds:[...new Set(parts.map(p=>p.origin))] };
  const plan: BodyPlan = {
    nodeId: n.id, trunk: Math.max(1, count('trunk')), head: count('head') > 0, limbs, joints: limbs ? Math.max(1, Math.round(segments / limbs)) : 1, arms, fingers: arms ? Math.max(1, Math.round(fingers / arms)) : 0, eyes: count('eye'),
    mouth: count('mouth') ? body?.mouth ?? 'jaw' : 'none', grafts, ornaments: count('ornament'), stores: count('store'), buds: count('bud'), size: t.size, mobility: t.mobility, sensing: t.sensing, manipulation: t.manipulation, cohesion: t.cohesion, ingestion: t.ingestion,
    darkSight: !!body?.darkSight, hue, sat: 0.25 + 0.3 * (t.sensing * 0.5 + 0.5 * t.flexibility), inherited: parts.length ? parts.filter(p => p.inherited).length / parts.length : 1, form, why: [],
  };
  const gen = (k: string) => { const ps = parts.filter(p => p.kind === k); return ps.length ? `, first grown at generation ${Math.min(...ps.map(p => p.originGeneration))}` : ''; };
  plan.why = [
    `${plan.trunk} sections of trunk (cohesion ${t.cohesion.toFixed(2)})${gen('trunk')}`,
    `${limbs} limbs of ${plan.joints} joints each (mobility ${t.mobility.toFixed(2)}; ${segments} segment chunks)${gen('limb')}`,
    `${arms} arms with ${plan.fingers} fingers each (manipulation ${t.manipulation.toFixed(2)})${gen('arm')}`,
    `${plan.eyes} eyes (sensing ${t.sensing.toFixed(2)})${plan.darkSight ? `; ${body?.sightBy ?? 'sees by what the dark leaves'}` : ''}`,
    plan.mouth === 'none' ? 'no mouth recorded' : `mouth: ${plan.mouth} (the world's recorded body)`,
    ...(grafts.length ? [`${grafts.length} extra organs from genes beyond the canonical slots: ${grafts.map(g => `${g.host}:${g.index}`).join(', ')}`] : []),
    `colour range from ${pav?.mineralPrecipitation ?? 'unknown'} chemistry (an engine posit)`,
  ];
  const phenotype = phenotypeOf(w, n.id);
  const expressed = phenotype ? phenotypePlan(plan, phenotype) : plan;
  m.set(ancestorId, expressed); return expressed;
}

/** Graphic mapping of the already evolved phenotype. The mouth names are aliases
 * for one structure, not independent biological inventions. */
function phenotypePlan(base: BodyPlan, p: Phenotype): BodyPlan {
  const mouths: Record<string, string> = { jaws: 'jaw', probe: 'proboscis', beak: 'beak', filter: 'filter' };
  const f = base.form;
  const hue = p.chem ? [100, 48, 8, 285, 28][p.chem.hue] ?? base.hue : base.hue;
  return { ...base, phenotype: p, limbs: p.limbs, eyes: p.eyes,
    mouth: base.mouth === 'none' ? 'none' : mouths[p.s.organ] ?? base.mouth, hue,
    ...(f ? { form: { ...f, cover: p.s.surface } } : {}),
    why: [...base.why, `Phenotype ${p.id}: ${p.s.form}, ${p.s.support}, ${p.s.surface}, ${p.s.organ}; inherited from this world's first cell`] };
}

const personalMemo = new WeakMap<NativePerson, { nodes: object; genes: number[] | undefined; plan: BodyPlan }>();
/** Project saved resident loci onto their own ancestral gene families. Their
 * recombination and copy errors already happened at birth (native-kinship.ts).
 * This is a bounded expression posit: no new facial alleles, founder dice,
 * retrospective births, genome edits or plastic mood changes. */
export function personBodyPlanOf(w: NativeCivilization, person: NativePerson): BodyPlan | undefined {
  const nodes = w.descent.radiation.nodes, hit = personalMemo.get(person);
  if (hit?.nodes === nodes && hit.genes === person.genes) return hit.plan;
  const base = bodyPlanOf(w, person.ancestorId), n = nodes.find(x => x.id === person.ancestorId);
  if (!base || !n || !base.phenotype || !person.genes) return base;
  const traits = { ...n.traits };
  for (let i = 0; i < LOCI.length; i++) { const family = LOCI[i], value = person.genes[i]; if (family && value !== undefined) traits[family] = Math.max(0, Math.min(1, value)); }
  const genes = genesOf(n).map(g => ({ ...g, w: g.w * (n.traits[g.family] > 0 ? traits[g.family] / n.traits[g.family] : 1) }));
  const phenotype = growPhenotype(w, { ...n, traits }, genes, base.phenotype);
  const plan = phenotypePlan(base, phenotype), f = plan.form;
  // Continuous family dosage also changes proportions when categorical states
  // remain in the same basin. Identical inherited loci give identical anatomy.
  const ratio = (family: typeof LOCI[number]) => Math.max(.65, Math.min(1.45, 1 + (traits[family] - n.traits[family]) * 1.6));
  if (f) plan.form = { ...f, headWidth: f.headWidth * ratio('sensing'), headHeight: f.headHeight * ratio('memory'),
    trunkWidth: f.trunkWidth * ratio('cohesion'), limbReach: f.limbReach * ratio('mobility'), jaw: f.jaw * ratio('ingestion') };
  plan.why.push(`Personal dosage from ${person.id}'s saved inherited loci; recorded parents: ${(person.parentIds ?? []).join(', ') || 'unknown'}`);
  personalMemo.set(person, { nodes, genes: person.genes, plan });
  return plan;
}
