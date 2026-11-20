// bun scripts/biota-guide.ts <seed> [out.md] : a field guide to every living plant and animal in a baked world, with the tree behind them.
import { gunzipSync } from 'zlib'; import { readFileSync, writeFileSync } from 'fs';
import { migrateWorld } from '../src/lib/world-migrate';
import { phenotypes, CHARS } from '../src/lib/organism-phenotype';
import { entryOf, ancestry } from '../src/lib/organism-guide';
const seed = process.argv[2] ?? '19', out = process.argv[3];
const w: any = migrateWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString()));
const nodes: any[] = w.descent.radiation.nodes, ph = phenotypes(w), live = nodes.filter(n => n.population > 0 && n.extinctAt === undefined);
const H = (a: string[]) => { const m = new Map<string, number>(); a.forEach(x => m.set(x, (m.get(x) ?? 0) + 1)); let h = 0; for (const c of m.values()) { const q = c / a.length; h -= q * Math.log2(q); } return h; };
const L: string[] = [`# Field guide: world seed ${seed}`, '', `Medium: ${w.descent.pav.fluidMedium}; light: ${w.descent.pav.energyFlux}; minerals: ${w.descent.pav.mineralPrecipitation}.`, '',
  `The tree holds ${nodes.length} lineages, ${live.length} of them alive (${live.filter(n => n.niche === 'harvester').length} plants, ${live.filter(n => n.niche === 'ingestor').length} animals, ${live.filter(n => n.niche === 'virus').length} viruses, ${live.filter(n => n.niche === 'recycler').length} recyclers, ${live.filter(n => n.niche === 'microbe').length} microbes). ${nodes.length - live.length} are extinct. Distinct body plans: ${new Set(nodes.map(n => JSON.stringify(ph.get(n.id)!.s))).size} of ${nodes.length}.`, ''];
for (const [label, niche] of [['Plants', 'harvester'], ['Animals', 'ingestor']] as const) {
  const es = live.filter(n => n.niche === niche).map(n => entryOf(w, n.id)!).filter(Boolean).sort((a, b) => a.summary < b.summary ? -1 : 1);
  L.push(`## ${label} (${es.length})`, '');
  es.forEach((e, i) => { L.push(`### ${label === 'Plants' ? 'P' : 'A'}${i + 1}. ${e.summary}`, `*${e.id}*`, ''); for (const s of e.sections) L.push(`**${s.title}.** ${s.text}`, ''); if (e.line.length) L.push(`**Line.** ${e.line.slice(-6).map(l => `g${l.generation}: ${l.gained}`).join(' → ')}`, ''); });
}
const text = L.join('\n'); if (out) writeFileSync(out, text); else console.log(text);
