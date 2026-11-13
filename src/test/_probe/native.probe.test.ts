import { it } from 'vitest';
import { writeFileSync } from 'fs';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growUntilReady, nativeReadiness } from '@/lib/native-civilization';
import { theoriesOf, nativePhilosophy } from '@/lib/native-philosophy';
import { settlementTensions } from '@/lib/settlement-tension';
it('probe', () => {
  const out:any[] = [];
  for (const seed of [777, 11, 23]) {
    const d = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true);
    const t0 = Date.now(); const w = growUntilReady(foundNativeCivilization(d), 24000); const ms = Date.now() - t0;
    const ph = nativePhilosophy(w), sch = theoriesOf(w, ph.inquiries);
    const living = w.people.filter(p => p.diedAt === undefined);
    const siteOf = new Map(w.people.map(p => [p.id, p.siteId]));
    const campSites = sch.map(s => s.camps.map(c => [...new Set(c.holders.map(h => siteOf.get(h)))].join('+')));
    const causeKinds = [...new Set(sch.flatMap(s => s.camps.map(c => c.cause.split(':')[0])))];
    const chemKinds = [...new Set(d.origin.chemistry.records.map((r:any) => r.kind ?? r.label?.split(' ')[0]))].slice(0, 8);
    out.push({ seed, ms, ticks: w.ticks, ready: nativeReadiness(w).ready, sites: w.sites.length, siteEcologies: new Set(w.sites.map(s => s.ecologyId)).size,
      siteSpread: Math.round(Math.max(...w.sites.map(a => Math.max(...w.sites.map(b => Math.hypot(a.x-b.x, a.y-b.y)))))),
      people: living.length, inquiries: ph.inquiries.length, disputes: ph.inquiries.filter(i => i.kind === 'dispute').length,
      schools: sch.length, campSizes: sch.slice(0,5).map(s => s.camps.map(c => c.holders.length)), campSites: campSites.slice(0,4), causeKinds,
      artifacts: (w as any).artifacts?.length ?? 0, crafted: Object.keys(w).join(','),
      tensions: w.sites.map(s => settlementTensions(w, s.id).map(t => `${t.kind}:${t.level.toFixed(2)}`).join(' ')),
      posits: living.reduce((a, p) => a + (p.posits?.length ?? 0), 0), etiologies: living.reduce((a, p) => a + (p.etiologies?.length ?? 0), 0),
      chemKinds, failedEpisodes: w.episodes.filter((e:any) => e.success === false).length, episodes: w.episodes.length });
  }
  writeFileSync('/tmp/probe/native.json', JSON.stringify(out, null, 1));
}, 600000);
