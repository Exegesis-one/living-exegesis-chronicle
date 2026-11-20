import type { EcologicalNode } from './descent-types';
import { bodyParts, type Part } from './body-parts';
import { phenotypeOf, type Phenotype, type PhenotypeWorld } from './organism-phenotype';

export type Point3 = [number, number, number];
export type OrganismInk = 'body' | 'support' | 'organ' | 'display' | 'eye';
export type OrganismElement = { part: string; origin: string; kind: string; ink: OrganismInk } & (
  { type: 'ellipsoid'; at: Point3; radius: Point3 } |
  { type: 'tube'; a: Point3; b: Point3; r0: number; r1: number }
);
export interface OrganismExpression { id: string; phenotype: Phenotype; elements: OrganismElement[]; height: number; span: number }
const memo = new WeakMap<object, Map<string, OrganismExpression>>();
const nodeIndexes = new WeakMap<object, Map<string, EcologicalNode>>();
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** One graphic developmental reading for plates AND terrain. Every module carries
 * its retained part/origin; state expression belongs to the existing phenotype,
 * never a new taxon, gene, birth, or evolutionary event. All geometry below is an
 * uncalibrated illustration posit, not a biological discovery. Canonical axes:
 * x across, y up, z forward. Specimen scale is normalized; metres remain on p.length. */
export function organismExpression(w: PhenotypeWorld, id: string): OrganismExpression | undefined {
  const nodes = w.descent.radiation.nodes;
  let cache = memo.get(nodes); if (!cache) { cache = new Map(); memo.set(nodes, cache); }
  const hit = cache.get(id); if (hit) return hit;
  let byId=nodeIndexes.get(nodes);if(!byId){byId=new Map(nodes.map(n=>[n.id,n]));nodeIndexes.set(nodes,byId);}
  const n = byId.get(id), p = phenotypeOf(w, id);
  if (!n || !p) return undefined;
  const parts = bodyParts(n, byId);
  const result = expressOrganism(n, parts, p); cache.set(id, result); return result;
}

export function expressOrganism(n: EcologicalNode, parts: Part[], p: Phenotype): OrganismExpression {
  const out: OrganismElement[] = [], t = n.traits, s = p.s;
  const of = (kind: string) => parts.filter(x => x.kind === kind && !x.parent);
  const anchors = new Map<string, Point3>();
  const ref = (kind: string, index = 0) => of(kind)[index % Math.max(1, of(kind).length)];
  const tag = (part: Part | undefined, kind: string, ink: OrganismInk) => ({ part: part?.id ?? `${n.id}/phenotype:${kind}`, origin: part?.origin ?? n.id, kind, ink });
  const blob = (part: Part | undefined, kind: string, at: Point3, radius: Point3, ink: OrganismInk = 'body') => {
    out.push({ ...tag(part, kind, ink), type: 'ellipsoid', at, radius }); if (part) anchors.set(part.id, at);
  };
  const tube = (part: Part | undefined, kind: string, a: Point3, b: Point3, r0: number, r1 = r0 * .65, ink: OrganismInk = 'support') => {
    out.push({ ...tag(part, kind, ink), type: 'tube', a, b, r0, r1 }); if (part) anchors.set(part.id, b);
  };
  // Absolute body size alters relative extent gently, never turns a microscopic
  // plate into an empty pixel or rescales all worlds to one silhouette.
  const extent = clamp(1 + Math.log10(Math.max(.00002, p.length) / .1) * .12, .55, 1.65);
  const rigid = s.support === 'mineralised', soft = s.support === 'soft';
  if (n.niche === 'harvester') {
    const low = ['film', 'mat', 'creeping'].includes(s.form), tuft = s.form === 'tufted';
    const h = (s.form==='film'?.06:s.form==='mat'?.25:s.form==='creeping'?.4:tuft ? 1.15 : s.form === 'climbing' ? 4.5 : 3.8) * extent;
    const width = (.06 + .13 * t.cohesion) * (rigid ? 1.4 : soft ? .65 : 1);
    const top: Point3 = [s.form === 'climbing' ? .55 : 0, h, s.form === 'climbing' ? .6 : 0];
    for (const part of of('stalk')) {
      if (low) blob(part, 'stalk', [0, h * .5, 0], [1.4 * extent, h * .5, 1.1 * extent], 'support');
      else tube(part, 'stalk', [0, 0, 0], top, width, width * .4);
    }
    const br = of('branch'), leaves = of('leaf');
    br.forEach((part, i) => {
      const ring = s.branching === 'whorled' || s.branching === 'clustered';
      const a = ring ? i * Math.PI * 2 / br.length : i % 2 ? .5 : Math.PI + .5;
      const level = low ? h : h * (s.branching === 'clustered' ? .85 : .25 + .65 * (i + 1) / (br.length + 1));
      const start: Point3 = [top[0] * level / h, level, top[2] * level / h];
      const reach = (s.branching === 'single' ? .4 : s.branching === 'plumed' ? 1.55 : 1.1) * extent * part.scale;
      const end: Point3 = [start[0] + Math.cos(a) * reach, level + (low ? .06 : tuft ? .25 : .45), start[2] + Math.sin(a) * reach];
      tube(part, 'branch', start, end, width * .55);
      for (const tw of parts.filter(x => x.parent === part.id && x.kind === 'twig')) {
        const te: Point3 = [end[0] + (tw.index % 2 ? -.3 : .3), end[1] + .3, end[2] + .3];
        tube(tw, 'twig', end, te, width * .3);
      }
      const leaf = leaves[i]; if (!leaf) return;
      const r = (.22 + .5 * t.harvest) * leaf.scale;
      if (s.organ === 'threads' || s.organ === 'spines') {
        const count = s.organ === 'threads' ? 5 : 3;
        for (let j = 0; j < count; j++) tube(leaf, 'leaf', end, [end[0] + Math.cos(a + j * .3) * r, end[1] + r * (s.organ === 'threads' ? -.6 : .8), end[2] + Math.sin(a + j * .3) * r], s.organ === 'spines' ? .045 : .018, .008, 'organ');
      } else {
        blob(leaf, 'leaf', end, [r, s.organ === 'sheets' ? .035 : r * .3, r * .6], 'organ');
        if (s.organ === 'lobes') for (const lobe of parts.filter(x => x.parent === leaf.id && x.kind === 'lobe')) blob(lobe, 'lobe', [end[0] + Math.cos(lobe.index * 2.1) * r, end[1], end[2] + Math.sin(lobe.index * 2.1) * r * .5], [r * .4, r * .17, r * .3], 'organ');
      }
    });
    // Crown is a growing apex, NOT a stock ball canopy or unrecorded blossom.
    for (const part of of('crown')) blob(part, 'crown', top, [.17, .2, .17], 'organ');
    if (s.store === 'root') for (const part of of('root')) blob(part, 'root', [0, .08, 0], [.4, .14, .3], 'support');
    else for (const part of of('root')) for (let k = 0; k < 3; k++) tube(part, 'root', [0, .05, 0], [Math.cos(k * 2.1) * .6, .02, Math.sin(k * 2.1) * .6], .04, .01);
    if (s.spread === 'runners') tube(ref('branch'), 'runner', [0, .04, 0], [2.2 * extent, .04, .4], .04, .02);
    if (s.fruit !== 'none') leaves.slice(0, 4).forEach((part, i) => {
      const a = anchors.get(part.id); if (!a) return;
      blob(part, `fruit:${s.fruit}`, [a[0], a[1] - .18, a[2]], s.fruit === 'pod' ? [.09, .36, .09] : s.fruit === 'dry' ? [.1, .12, .1] : [.23, .22, .23], 'display');
    });
  } else if (n.niche === 'ingestor') {
    const walking = s.form === 'walking', swimming = s.form === 'swimming', flying = s.form === 'flying';
    const segs = of('trunk'), count = Math.max(1, segs.length), length = (swimming ? 4.6 : 3.2) * extent;
    const r = (.35 + .28 * t.cohesion) * (soft ? 1.2 : 1), y = walking ? 1.6 : flying ? 1.25 : s.form === 'burrowing' ? .35 : .7;
    const spine: Point3[] = [];
    for (let i = 0; i < count; i++) {
      const q: Point3 = [swimming ? Math.sin(i * .8) * .22 : 0, y + (walking ? i * .12 : 0), (i - (count - 1) / 2) * length / count]; spine.push(q);
      blob(segs[i], 'trunk', q, [r, swimming ? r * .55 : r * .8, length / count * .6]);
      const prev = spine[i - 1]; if (prev) tube(segs[i], 'spine', prev, q, r * .55, r * .55, 'body');
    }
    const front = spine.at(-1) ?? [0, y, 0];
    // Same phenotype counts used by sapient portraits; repeated modules cite the
    // actual ancestral limb/eye chunks, never fabricate origin records for copies.
    for (let i = 0; i < p.limbs; i++) {
      const part = ref('limb', i), base = spine[Math.min(count - 1, Math.floor(i / 2) * count / Math.max(1, p.limbs / 2)) | 0] ?? front, side = i % 2 ? 1 : -1;
      const joints = Math.max(1, parts.filter(x => x.parent === part?.id && x.kind === 'segment').length);
      let a: Point3 = [side * r * .7, base[1], base[2]];
      for (let j = 0; j < joints; j++) {
        const f = (j + 1) / joints, b: Point3 = [side * (r + f * (flying ? 1.8 : .6)), flying ? y + .15 * Math.sin(f * Math.PI) : y * (1 - f) + .04, base[2] + .2 * Math.sin(j * 1.3 + i)];
        const sg = parts.find(x => x.parent === part?.id && x.kind === 'segment' && x.index === j);
        tube(sg ?? part, j ? 'segment' : 'limb', a, b, .11 * (1 - f * .5), .05, 'body'); a = b;
      }
    }
    // A swimming state has no supporting legs; existing mobility modules express
    // as flattened surfaces, not a hidden four-legged land creature.
    if (swimming) for (const [i, part] of of('limb').entries()) { const q = spine[i % count] ?? front; blob(part, 'fin', [i % 2 ? r : -r, q[1], q[2]], [.6, .045, .3], 'organ'); }
    if (flying) for (const side of [-1, 1]) blob(ref('limb'), 'flight-surface', [side * 1.1, y, 0], [1.3, .045, length * .3], 'organ');
    const head: Point3 = [0, front[1] + (walking ? .25 : 0), front[2] + length / count * .55];
    for (const part of of('head')) blob(part, 'head', head, [.36 + .16 * t.sensing, .32 + .1 * t.memory, .42]);
    for (let i = 0; i < p.eyes; i++) blob(ref('eye', i), 'eye', [i % 2 ? .38 : -.38, head[1] + .1 + Math.floor(i / 2) * .09, head[2] + .2], [.065, .065, .065], 'eye');
    const mouth = ref('mouth'), opening: Point3 = [0, head[1] - .12, head[2] + .38];
    if (mouth) {
      if (s.organ === 'probe') tube(mouth, 'mouth', opening, [0, opening[1] - .18, opening[2] + .8], .06, .02, 'organ');
      else if (s.organ === 'beak') tube(mouth, 'mouth', opening, [0, opening[1], opening[2] + .45], .2, .01, 'organ');
      else if (s.organ === 'filter') for (let i = 0; i < 5; i++) tube(mouth, 'mouth', [i * .09 - .18, opening[1], opening[2]], [i * .09 - .18, opening[1] - .25, opening[2] + .2], .02, .01, 'organ');
      else for (const side of [-1, 1]) tube(mouth, 'mouth', [0, opening[1] + side * .12, opening[2]], [0, opening[1] + side * .06, opening[2] + .4], .08, .035, 'organ');
    }
    for (const part of of('arm')) { const side = part.index % 2 ? 1 : -1, hand: Point3 = [side * .75, front[1] - .12, front[2] + .5]; tube(part, 'arm', front, hand, .07, .035); for (const finger of parts.filter(x => x.parent === part.id && x.kind === 'finger')) tube(finger, 'finger', hand, [hand[0] + (finger.index - 1) * .08, hand[1], hand[2] + .18], .025, .009); }
  } else if (n.niche === 'recycler') {
    for (const part of of('filament')) { const a = part.index * 2.4; tube(part, 'filament', [0, .05, 0], [Math.cos(a) * 1.8 * extent, s.form === 'burrowing' ? .05 : .25, Math.sin(a) * 1.8 * extent], .09, .025); }
    for (const part of of('spore')) blob(part, 'spore', [Math.cos(part.index * 2.4), .45, Math.sin(part.index * 2.4)], [.1, .16, .1], 'organ');
  } else {
    for (const part of of('envelope')) blob(part, 'envelope', [0, .8, 0], [.85 * extent, .6, .85 * extent]);
    for (const part of of('nucleus')) blob(part, 'nucleus', [0, .8, 0], [.2, .2, .2], 'organ');
    for (const part of of('bead')) blob(part, 'bead', [Math.cos(part.index * 2.4) * .5, .82, Math.sin(part.index * 2.4) * .5], [.04, .04, .04], 'eye');
  }
  // Surfaces and signals are state expression on real support modules, not hair,
  // petals or horns assigned to a world for visual variety.
  const support = out.filter(x => ['trunk', 'stalk', 'envelope'].includes(x.kind));
  for (const e of support) if (s.surface !== 'smooth') for (let i = 0; i < 7; i++) {
    const a = i * 2.4, at:Point3=e.type==='ellipsoid'?e.at:[e.a[0]+(e.b[0]-e.a[0])*i/7,e.a[1]+(e.b[1]-e.a[1])*i/7,e.a[2]+(e.b[2]-e.a[2])*i/7], radius:Point3=e.type==='ellipsoid'?e.radius:[e.r0,e.r0,e.r0];
    const q: Point3 = [at[0] + Math.cos(a) * radius[0] * .85, at[1] + radius[1] * .65, at[2] + Math.sin(a) * radius[2] * .7];
    const part = parts.find(x => x.id === e.part);
    if (s.surface === 'furred') tube(part, 'surface', q, [q[0] + .06, q[1] + .17, q[2] - .12], .018, .005);
    else if (s.surface === 'ridged') tube(part, 'surface', q, [q[0], q[1], q[2] + .23], .025, .025);
    else blob(part, 'surface', q, [s.surface === 'crusted' ? .16 : .1, .035, .14], 'support');
  }
  const displays=of('ornament').length?of('ornament'):n.niche==='harvester'?of('crown'):[];
  const apex=out.filter(e=>e.kind==='head'||e.kind==='crown'||e.kind==='trunk'||e.kind==='stalk').reduce<OrganismElement|undefined>((a,e)=>{const height=(q:OrganismElement)=>q.type==='ellipsoid'?q.at[1]+q.radius[1]:Math.max(q.a[1],q.b[1]);return !a||height(e)>height(a)?e:a;},undefined);
  const atop:Point3=apex?(apex.type==='ellipsoid'?[apex.at[0],apex.at[1]+apex.radius[1],apex.at[2]]:apex.b):[0,.3,0];
  for (const part of displays) if (s.display !== 'none') {
    const x=atop[0]+(part.index-(displays.length-1)/2)*.18;
    if (s.display === 'knobs' || s.display === 'clusters') blob(part, 'ornament', [x, atop[1] + .1, atop[2]], [.14, .14, .14], 'display');
    else tube(part, 'ornament', [x, atop[1] - .1, atop[2]], [x, atop[1] + (s.display === 'plumes' ? .65 : .35), atop[2]+.1], s.display === 'plumes' ? .1 : .07, .01, 'display');
  }
  for (const part of of('module')) blob(part, 'module', [0, .5, part.index * .09], [.055, .055, .055], 'eye');
  for (const part of of('store')) if(s.store!=='none') blob(part, 'store', [.15*part.index,.25,0], [.2,.15,.2], 'support');
  for (const part of of('lure')) blob(part, 'lure', [.15*part.index, Math.max(.3,...out.map(e=>e.type==='ellipsoid'?e.at[1]:e.b[1]))+.1, 0], [.12,.12,.12], 'display');
  for (const part of of('cloud')) blob(part, 'cloud', [Math.cos(part.index*2.4)*.9,.35,Math.sin(part.index*2.4)*.9], [.025,.025,.025], 'organ');
  for (const part of of('bud')) blob(part, 'bud', [.3 + part.index * .12, .1, .2], [.1, .1, .1], 'organ');
  for (const part of parts.filter(x => x.kind === 'graft').sort((a, b) => (a.depth ?? 0) - (b.depth ?? 0))) {
    const a = anchors.get(part.parent ?? ''); if (!a) continue;
    const b: Point3 = [a[0] + .18 * part.scale, a[1] + .25 * part.scale, a[2] + .12]; tube(part, 'graft', a, b, .075, .015, 'display');
  }
  const bounds = out.flatMap(e => e.type === 'ellipsoid' ? [[e.at[0] - e.radius[0], e.at[1] - e.radius[1], e.at[2] - e.radius[2]], [e.at[0] + e.radius[0], e.at[1] + e.radius[1], e.at[2] + e.radius[2]]] : [e.a, e.b]);
  const height = Math.max(.1, ...bounds.map(q => q[1] ?? 0)), span = Math.max(.1, ...bounds.map(q => Math.abs(q[0] ?? 0) + Math.abs(q[2] ?? 0))) * 2;
  return { id: n.id, phenotype: p, elements: out, height, span };
}

/** Pigment is the enzyme mixture's hue in the world's own light palette, shared
 * by 2D and 3D. RGB display approximations are illustration tokens, not chemistry. */
const PIGMENTS: Record<string, readonly Point3[]> = {
  green: [[84, 139, 67]], yellow: [[191, 160, 66]], red: [[169, 73, 65]], violet: [[151, 102, 158]], brown: [[134, 101, 69]],
  'dark red': [[114, 60, 61]], black: [[61, 57, 65]], bronze: [[153, 117, 70]], amber: [[185, 143, 64]], rust: [[161, 91, 64]],
  pale: [[188, 191, 166]], silver: [[160, 172, 174]], white: [[219, 218, 201]], 'grey-blue': [[111, 141, 163]], ash: [[134, 135, 129]],
  pallid: [[200, 191, 162]], ochre: [[176, 143, 68]], orange: [[196, 118, 69]], pink: [[183, 125, 145]], clear: [[150, 180, 180]],
};
export function organismPigment(p: Phenotype): Point3 {
  const index = p.chem?.hue ?? Math.max(0, ['a', 'b', 'c', 'd', 'e'].indexOf(p.s.hue));
  const color = PIGMENTS[p.palette[index] ?? '']?.[0] ?? [135, 146, 128];
  return [...color];
}