/** Instrumentation only: Seed 23, 1000 ticks, braid reconstruction audit -> .lovable/braid-prototype-audit.json */
import { writeFileSync } from 'node:fs';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization, nativeConcepts } from '../src/lib/native-civilization';
import { projectBraid, auditLife, auditDivergence, auditMaterial } from '../src/lib/braid-prototype';
const w = growNativeCivilization(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 23 }, true)), 1000, false);
const b = projectBraid(w), c = nativeConcepts(w);
const lives = w.people.map(p => auditLife(w, b, p.id));
const multi = b.knots.filter(k => k.participants.filter(x => b.worldlines[x]).length >= 2);
const div = multi.map(k => auditDivergence(b, k));
const counts = new Map<string, number>(); for (const e of w.episodes) counts.set(e.referent, (counts.get(e.referent) ?? 0) + 1);
const tools = [...counts].filter(([r]) => c.get(r)?.kind === 'tool').sort((a, b) => b[1] - a[1]);
const top = [...counts].sort((a, b) => b[1] - a[1])[0];
const sum = (k: keyof (typeof lives)[0]) => lives.reduce((s, l) => s + (l[k] as number), 0);
const report = {
  seed: 23, ticks: w.ticks, people: w.people.length, contacts: w.episodes.length,
  size: { ledgerBytes: JSON.stringify(w.episodes).length, braidBytes: JSON.stringify(b).length,
    knots: b.knots.length, contactKnots: b.knots.filter(k => k.id.startsWith('contact:')).length,
    segments: Object.values(b.worldlines).reduce((s, x) => s + x.length, 0) },
  test1: { lifeEvents: sum('lifeEvents'), recalled: sum('recalled'), citations: sum('citations'), exact: sum('citationsExact'), inSegment: sum('citationsInSegment'), lost: sum('citationsLost'),
    sample: lives.find(l => l.personId.startsWith('person:born')) ?? lives[0] },
  test2: { multiPersonKnots: div.length, noDivergence: div.filter(d => !d.differing.length).length,
    byField: Object.fromEntries(['lastDisposition', 'lastLocation', 'priorWithOther', 'priorKnots'].map(f => [f, div.filter(d => d.differing.includes(f as never)).length])),
    sampleTaking: div.find(d => d.knotId.startsWith('taking')) },
  test3: { topTool: tools[0] ? auditMaterial(w, b, tools[0][0]) : null, topReferent: auditMaterial(w, b, top[0]) },
};
writeFileSync('.lovable/braid-prototype-audit.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
