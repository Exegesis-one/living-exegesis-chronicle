// Round 2 probe (read-only): why do rival camps share one settlement? Run: SURVEY_SEEDS=23 SURVEY_OUT=/tmp/survey/r2.jsonl bunx vitest run -c scripts/survey/vitest.survey.config.ts scripts/survey/round2.probe.test.ts
import { it } from 'vitest';
import { appendFileSync, mkdirSync } from 'fs';
import { emptyAmnesiac } from '../../src/lib/amnesiac';
import { buildEvolutionaryWorld } from '../../src/lib/evolutionary-world';
import { foundNativeCivilization, growUntilReady } from '../../src/lib/native-civilization';
import { nativePhilosophy, theoriesOf } from '../../src/lib/native-philosophy';
it('round2', () => {
  const seeds = (process.env.SURVEY_SEEDS ?? '23').split(',').map(Number), out = process.env.SURVEY_OUT ?? '/tmp/survey/r2.jsonl';
  mkdirSync(out.replace(/\/[^/]+$/, ''), { recursive: true });
  for (const seed of seeds) {
    const w = growUntilReady(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)), 24000);
    const living = w.people.filter(p => p.diedAt === undefined), site = new Map(w.people.map(p => [p.id, p.siteId]));
    const ep = new Map(w.episodes.map(e => [e.id, e])), eco = new Map(w.sites.map(s => [s.id, s.ecologyId]));
    // 1. practice overlap: per contested practice, sites performing it (usage episodes) and explainers per site
    const practices = w.practices.map(g => {
      const perf: Record<string, number> = {}, expl: Record<string, number> = {}, causes: Record<string, Record<string, number>> = {};
      for (const u of g.usages) { const e = ep.get(u); if (e) { const s = e.visitSiteId ?? site.get(e.actor) ?? '?'; perf[s] = (perf[s] ?? 0) + 1; } }
      for (const p of living) { const x = (p.etiologies ?? []).find(y => y.practiceId === g.id); if (x) { expl[p.siteId] = (expl[p.siteId] ?? 0) + 1; const k = `${x.causeKind}:${x.causeId}`; (causes[k] ??= {})[p.siteId] = ((causes[k] ??= {})[p.siteId] ?? 0) + 1; } }
      return { referent: g.referent, perf, expl, causes };
    }).filter(r => Object.values(r.expl).reduce((a, b) => a + b, 0) >= 2);
    const multiSitePerf = practices.filter(r => Object.keys(r.perf).length >= 2).length;
    const multiSiteExpl = practices.filter(r => Object.values(r.expl).filter(n => n >= 2).length >= 2).length;
    // cause kinds: how many 'organism' causes are site-bound (causeId = a site's ecology)
    const kindCount: Record<string, number> = {};
    for (const p of living) for (const x of p.etiologies ?? []) kindCount[x.causeKind] = (kindCount[x.causeKind] ?? 0) + 1;
    // 2. camp holders by site; also world-wide camps of 2+ that span sites
    const schools = theoriesOf(w, nativePhilosophy(w).inquiries).map(s => ({ referent: s.referent, camps: s.camps.map(c => ({ cause: c.cause, bySite: c.holders.reduce((m, h) => { const k = site.get(h) ?? '?'; m[k] = (m[k] ?? 0) + 1; return m; }, {} as Record<string, number>) })) }));
    const worldCampsSpread = practices.filter(r => Object.values(r.causes).filter(c => Object.values(c).reduce((a, b) => a + b, 0) >= 2).length >= 2 && new Set(Object.values(r.causes).flatMap(c => Object.keys(c))).size >= 2).length;
    // 3. where explanations formed: the grounding episode's partner site vs holder site
    let sameSite = 0, crossSite = 0;
    for (const p of living) for (const x of p.etiologies ?? []) { const e = ep.get(x.grounds[0] ?? ''); if (!e) continue; const other = e.actor === p.id ? e.listener : e.actor; (site.get(other) === p.siteId && !e.visitSiteId ? sameSite++ : crossSite++); }
    const visits = w.episodes.filter(e => e.visitSiteId).length;
    // 4. ground per site: only ecologyId and x,y exist on sites
    const ground = w.sites.map(s => ({ id: s.id, ecologyId: s.ecologyId, living: living.filter(p => p.siteId === s.id).length }));
    const distinctEco = new Set(w.sites.map(s => eco.get(s.id))).size;
    const row = { seed, ticks: w.ticks, sites: w.sites.length, living: living.length, practicesContested: practices.length, multiSitePerf, multiSiteExpl, worldCampsSpread, kindCount, sameSite, crossSite, visits, episodes: w.episodes.length, distinctEco, ground, schools, practices: practices.slice(0, 8) };
    appendFileSync(out, JSON.stringify(row) + '\n');
  }
}, 600000);
