import type { EcologicalNode } from './descent-types';
import type { NativeCivilization } from './native-civilization';
import { glossForm } from './native-gloss';
import { bodyParts } from './body-parts';
import { phenotypeOf, type PhenotypeWorld } from './organism-phenotype';

/** Display projections only: names need held forms, records need exact referents. */
export function specimenNames(w: NativeCivilization): Map<string, string> {
  const names = new Map<string, string>();
  for (const n of w.descent.radiation.nodes) {
    const holders = w.people.filter(p => p.known[n.id]?.form.length);
    const counts = new Map<string, number>();
    for (const p of holders) {
      const form = p.known[n.id]?.form;
      if (form) { const name = glossForm(form, w.glossProfile); counts.set(name, (counts.get(name) ?? 0) + 1); }
    }
    const held = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
    const coined = w.descent.lexicon.find(l => l.referent === n.id);
    names.set(n.id, held ?? (coined ? glossForm(coined.form.units, w.glossProfile) : 'Unnamed lineage'));
  }
  return names;
}

export function specimenAccounts(w: NativeCivilization, id: string) {
  const episodes = new Map(w.episodes.map(e => [e.id, e]));
  return w.people.flatMap(person => person.stories.filter(story =>
    (story.referent ?? episodes.get(story.episodeId)?.referent) === id
  ).map(story => ({ person, story }))).sort((a, b) => a.story.id.localeCompare(b.story.id));
}

export function specimenRecords(w: NativeCivilization, id: string) {
  const seen = new Set<string>();
  return [...w.descent.records, ...w.descent.radiation.records, ...w.records].filter(r => {
    if (seen.has(r.id) || !(r.id === id || (r.domain === 'ecology' && r.id.startsWith(`gene-event:${id}:`)))) return false;
    seen.add(r.id); return true;
  });
}

export function specimenAppearance(n: EcologicalNode, nodes: readonly EcologicalNode[], world?: PhenotypeWorld): string {
  const ph=world&&phenotypeOf(world,n.id);
  if(ph) {
    const size=ph.length<.01?`${(ph.length*1000).toFixed(2)} mm`:`${ph.length.toFixed(2)} m`;
    return `A ${ph.s.form} form with ${ph.s.support} support and a ${ph.s.surface} surface, about ${size} long. ${n.niche==='ingestor'?`${ph.limbs} supporting limbs and ${ph.eyes} sensory eyes; ${ph.s.organ} feeding organs.`:`${ph.s.branching} branching with ${ph.s.organ} organs.`}${ph.s.display!=='none'?` Displays: ${ph.s.display}.`:''}${n.niche==='harvester'&&ph.s.fruit!=='none'?` ${ph.s.fruit} fruit; ${ph.s.store} storage.`:''}`;
  }
  const parts = bodyParts(n, new Map(nodes.map(x => [x.id, x])));
  const count = (kind: string) => parts.filter(p => p.kind === kind).length;
  const details: string[] = [];
  const add = (kind: string, singular: string, plural: string) => { const c = count(kind); if (c) details.push(`${c} ${c === 1 ? singular : plural}`); };
  if (n.niche === 'harvester') {
    add('stalk', 'main stalk', 'main stalks'); add('branch', 'branch', 'branches'); add('leaf', 'broad leaf surface', 'broad leaf surfaces'); add('lobe', 'leaf lobe', 'leaf lobes'); add('root', 'root cluster', 'root clusters');
  } else if (n.niche === 'ingestor') {
    add('trunk', 'rounded body section', 'rounded body sections'); add('head', 'concentrated head region', 'concentrated head regions'); add('limb', 'supporting limb', 'supporting limbs'); add('arm', 'grasping appendage', 'grasping appendages'); add('finger', 'terminal finger', 'terminal fingers'); add('eye', 'eye-like sensory point', 'eye-like sensory points'); add('mouth', 'feeding opening', 'feeding openings');
  } else if (n.niche === 'recycler') {
    add('filament', 'spreading filament', 'spreading filaments'); add('spore', 'raised spore-bearing tip', 'raised spore-bearing tips');
  } else {
    add('envelope', 'enclosing surface', 'enclosing surfaces');
  }
  add('ornament', 'signal organ', 'signal organs'); add('lure', 'carrier lure', 'carrier lures'); add('store', 'provisioning store', 'provisioning stores'); add('cloud', 'cast gamete', 'cast gametes'); add('bud', 'self-copying bud', 'self-copying buds');
  add('graft', 'additional attached growth', 'additional attached growths');
  return `The visible form has ${details.join(', ') || 'no resolved exterior parts'}. Its proportions are ${n.traits.flexibility > n.traits.cohesion ? 'pliant rather than tightly clustered' : 'compact and clustered'}.`;
}

export interface SpecimenTreeRow { node: EcologicalNode; depth: number; childCount: number; parent?: string }
/** Primary descent is a forest; every secondary ancestry edge remains on the node. */
export function specimenForest(nodes: readonly EcologicalNode[]) {
  const byId = new Map(nodes.map(n => [n.id, n]));
  const children = new Map<string, EcologicalNode[]>();
  const roots: EcologicalNode[] = [];
  for (const n of nodes) {
    const parent = n.parents.find(id => { const p = byId.get(id); return p && p.generation < n.generation; });
    if (parent) { const group = children.get(parent) ?? []; group.push(n); children.set(parent, group); }
    else roots.push(n);
  }
  const sort = (a: EcologicalNode, b: EcologicalNode) => a.generation - b.generation || a.id.localeCompare(b.id);
  roots.sort(sort); for (const group of children.values()) group.sort(sort);
  const rows: SpecimenTreeRow[] = [], stack = roots.map(node => ({ node, depth: 0 })).reverse();
  while (stack.length) {
    const row = stack.pop(); if (!row) break;
    const group = children.get(row.node.id) ?? [];
    rows.push({ ...row, childCount: group.length });
    for (const node of [...group].reverse()) stack.push({ node, depth: row.depth + 1 });
  }
  return { rows, children };
}

export function specimenAncestorIds(nodes: readonly EcologicalNode[], ids: ReadonlySet<string>): Set<string> {
  const byId = new Map(nodes.map(n => [n.id, n]));
  const included = new Set(ids), queue = [...ids];
  while (queue.length) { const id = queue.pop(); if (!id) continue; for (const p of byId.get(id)?.parents ?? []) if (byId.has(p) && !included.has(p)) { included.add(p); queue.push(p); } }
  return included;
}