import { CLOUD } from '../src/lib/cloud-field';
import { SETTLE } from '../src/lib/native-settle';
import { COUNSEL } from '../src/lib/native-counsel';
import { ADV } from '../src/lib/native-advantage';
import { SCHEME } from '../src/lib/native-scheme';
import { FILM } from '../src/lib/native-film';
import { REGARD } from '../src/lib/native-regard';
import { MIND } from '../src/lib/native-mind';
// Offline baker: bun scripts/bake-worlds.ts [--ticks N] seed1 seed2 ...
// Grows each seed with the browser worker engine, then writes gzipped /public/worlds/seed-N.world and manifest.json.
// --ticks N keeps growing past readiness to N contacts (deeper generations). No pruning: every receipt stays citable.
import { EARTH, earthFrom } from '../src/lib/native-earth';
import { ENCOUNTERS } from '../src/lib/native-encounters';
import { CONCEPTS } from '../src/lib/native-concepts';
import { COUPLING } from '../src/lib/native-coupling';
import { gzipSync } from 'zlib';
import { packWorld } from '../src/lib/world-pack';
import { stampPacked } from '../src/lib/world-migrate';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'fs';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization, nativeReadiness, nativeOntology } from '../src/lib/native-civilization';
import type { WorldManifest } from '../src/lib/static-worlds';
import { RADIATE, PATCH } from '../src/lib/trophic-fork';
import { ARTIC, GRIP } from '../src/lib/signal-channels';
import { IMPORT } from '../src/lib/native-importance';
import { EXTEND } from '../src/lib/native-naming';
import { NURTURE } from '../src/lib/native-nurture';
import { SIT } from '../src/lib/native-situations';
import { TALES } from '../src/lib/native-tales';
import { REASONS } from '../src/lib/native-reasons';
import { STUDY } from '../src/lib/native-study';
import { RULES } from '../src/lib/native-rules';
import { WEB } from '../src/lib/native-web';
import { STOCK } from '../src/lib/native-stock';
import { MODEL } from '../src/lib/native-model';
import { YIELD } from '../src/lib/native-yield';
import { REGIME, setPressure } from '../src/lib/native-regime';
import { CARE } from '../src/lib/native-care';
import { FELT } from '../src/lib/native-felt';
import { APPRAISE } from '../src/lib/native-appraisal';
import { FRAMES } from '../src/lib/native-frames';
import { CLAIMS } from '../src/lib/native-claims';
import { FIX } from '../src/lib/native-fixation';
import { MATING } from '../src/lib/native-mating';
import { PROPERTY } from '../src/lib/native-property';
import { HOSTING } from '../src/lib/native-hosting';
import { DEEDS } from '../src/lib/native-deeds';
import { WORKS, WANT } from '../src/lib/native-works';
import { USES } from '../src/lib/native-uses';
import { FIBRE } from '../src/lib/organism-phenotype';
import { POLITY } from '../src/lib/native-polity';
import { KEEP } from '../src/lib/native-keeps';
import { FORAGE } from '../src/lib/native-foraging';
import { FIRE, PRACTICE } from '../src/lib/native-ecology';
import { INTENT, STATS as INTENT_STATS } from '../src/lib/native-intent';
import { varietyOf } from '../src/lib/organism-population';
import { kindsNear as kindsNearX } from '../src/lib/native-nearby';
import { express as expressOf } from '../src/lib/native-temperament';
import { PREP } from '../src/lib/native-preparation';
import { INTOX } from '../src/lib/native-intoxicant';
import { FLORA } from '../src/lib/native-flora';
import { SHELTER } from '../src/lib/native-shelter';
import { TECH, PAYOFF } from '../src/lib/native-technique';
import { APPEAR } from '../src/lib/native-appearance';
import { BREVITY } from '../src/lib/native-brevity';
import { COUNT } from '../src/lib/native-counting';
import { RELIEF } from '../src/lib/native-relief';
import { MUSING } from '../src/lib/native-musing';
import { BASIN_KEEP } from '../src/lib/native-memory';
import { CAP, FERTILE, HOLDS, SEXRATIO } from '../src/lib/native-kinship';
import { JOURNEY } from '../src/lib/native-journey';
import { ERRAND } from '../src/lib/native-errand';
import { TASTE } from '../src/lib/native-taste';
import { CRAFT } from '../src/lib/native-craft';
import { mapSnapshot } from '../src/lib/native-map';
import { townAt } from '../src/lib/town-readiness';
import { DISCOURSE, JEST } from '../src/lib/native-discourse';
// ALL=1 bakes under the rich radiation and every ecology system, and ships the tile map as map-<seed>.json for the isometric viewer.
const ALL = !!process.env.ALL, LIVING = !!process.env.LIVING; // LIVING=1 (with ALL=1) also switches on the technique engine, the living sea, kind behaviour classes and bonds with sex (native-systems.ts enableLiving)
if (ALL) { RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; FORAGE.real = true; FIRE.on = true; FIRE.strike = true; PREP.on = true; INTOX.on = true; FLORA.on = true; GRIP.on = true; ARTIC.on = true; IMPORT.on = true; EXTEND.on = true; KEEP.on = true; POLITY.on = true; USES.on = true; WORKS.on = true; DEEDS.on = true; PROPERTY.on = true; COUPLING.on = true; CONCEPTS.on = true; MATING.on = true; FIX.on = true; CLAIMS.on = true; WANT.on = true; SHELTER.on = true; TECH.dwell = true; APPEAR.on = true; BREVITY.on = true; COUNT.on = true; RELIEF.on = true; MUSING.on = true; PREP.TRANSFER = 2; BASIN_KEEP.v = 0.6; JOURNEY.on = true; ERRAND.on = true; TASTE.on = true; CRAFT.on = true; SEXRATIO.on = true; HOLDS.on = true; FERTILE.on = true; }
if (process.env.CLOUD) CLOUD.on = true;
if (process.env.PICK) INTENT.pick = true; if (process.env.THREAD) USES.THREAD = true; if (process.env.FIBRE) FIBRE.on = true; if (process.env.PRACTICE) PRACTICE.found = true; if (process.env.INTENT) INTENT.on = true; if (process.env.INTENTACT) { INTENT.on = true; INTENT.act = true; } if (process.env.INTENTMAKE) { INTENT.on = true; INTENT.act = true; INTENT.make = true; } if (process.env.NOTICE) EXTEND.notice = true; if (process.env.NURTURE) NURTURE.on = true; if (process.env.SIT) SIT.on = true; if (process.env.TALES) TALES.on = true; if (process.env.REASONS) REASONS.on = true; if (process.env.RULES) RULES.on = true; if (process.env.REGIME) REGIME.on = true; if (process.env.WEB) WEB.on = true; if (process.env.STOCK) STOCK.on = true; if (process.env.MODEL) MODEL.on = true; if (process.env.CAPSCALE) CAP.scale = +process.env.CAPSCALE; if (process.env.FERTILE) FERTILE.on = true; if (process.env.FERTSURP) FERTILE.SURPLUS = +process.env.FERTSURP; if (process.env.RECALL) MODEL.RECALL = +process.env.RECALL; if (process.env.DRAWX) REGIME.DRAW = +process.env.DRAWX; if (process.env.CACHEMAX) REGIME.CACHEMAX = +process.env.CACHEMAX; if (process.env.SURPLUS_X) REGIME.SURPLUS = +process.env.SURPLUS_X; if (process.env.BLIND) REGIME.BLIND = true; if (process.env.CUT) { const [l, f] = process.env.CUT.split(',').map(Number); YIELD.cut.lean = l!; YIELD.cut.famine = f!; } if (process.env.DRAINX) { REGIME.DRAIN.lean *= +process.env.DRAINX; REGIME.DRAIN.famine *= +process.env.DRAINX; } if (process.env.REGIMEYEAR) REGIME.YEAR = +process.env.REGIMEYEAR; if (process.env.TEACH) REGIME.TEACH = +process.env.TEACH; if (process.env.PRESSURE) { const c = JSON.parse(readFileSync('public/prebake/ecology-candidates.json', 'utf8')).candidates[+process.env.PRESSURE - 1]; if (c) setPressure(c.pressure); } if (process.env.CARE) CARE.on = true; if (process.env.FELT) FELT.on = true; if (process.env.PAYOFF) PAYOFF.on = true; if (process.env.APPRAISE) APPRAISE.on = true; if (process.env.FRAMES) { FRAMES.on = true; RULES.on = true; } if (process.env.STUDY) { STUDY.on = true; if (process.env.STUDYPOWER !== undefined) STUDY.POWER = +process.env.STUDYPOWER; } if (process.env.GROUNDED) EXTEND.grounded = true; if (process.env.UNGROUNDED) EXTEND.grounded = false; // a shared word divides only under real trouble from sharing it (native-naming.ts)
if (process.env.SHOW) { const { SHOWING } = await import('../src/lib/native-showing'); const { ENCOUNTERS } = await import('../src/lib/native-encounters'); SHOWING.on = true; ENCOUNTERS.on = true; } if (process.env.TONGUE) { const { SLOTS } = await import('../src/lib/native-slots'); SLOTS.on = true; } if (process.env.LIVED) { const { LIVED } = await import('../src/lib/native-encounters'); LIVED.on = true; ENCOUNTERS.on = true; } if (process.env.TOLD) { const { TOLD } = await import('../src/lib/native-told'); TOLD.on = true; } if (process.env.TALK) { const { TALK } = await import('../src/lib/native-talk'); TALK.on = true; } // grow the small words (native-slots.ts) so the testimony panel can show each deed in her own language
import { FISH } from '../src/lib/native-fishing'; import { KINDS } from '../src/lib/native-kinds'; import { BONDSEX, SURPLUS } from '../src/lib/native-kinship';
if (process.env.EARTH) { EARTH.grid = earthFrom(JSON.parse(readFileSync(process.env.EARTH, 'utf8'))); EARTH.on = true; } // a real section of the Earth under the world (native-earth.ts)
if (ALL && LIVING) { TECH.on = true; TECH.hearth = true; TECH.cross = true; COUNSEL.on = true; if (process.env.ADV) ADV.on = true; if (process.env.SCHEME) SCHEME.on = true; if (process.env.FILM) FILM.on = true; if (process.env.REGARD) REGARD.on = true; if (process.env.MIND) MIND.on = true; if (process.env.LOCAL) TECH.local = true; if (process.env.AFFORD) TECH.afford = true; if (process.env.DIVERSE) { SETTLE.on = true; SETTLE.DIVERSE = +process.env.DIVERSE; SETTLE.MINSEP = +(process.env.MINSEP ?? 12); } if (!process.env.NOCOST) { TECH.COST = 0.35; TECH.CROSS = 0.025; } FISH.on = true; KINDS.on = true; BONDSEX.on = true; SURPLUS.on = true; POLITY.TIERS = true; ENCOUNTERS.on = true; }
if (ALL && process.env.PATCH) { PATCH.on = true; RADIATE.SENSE = 0.05; }
if (ALL) { DISCOURSE.on = true; DISCOURSE.gate = !process.env.NOGATE; JEST.on = !process.env.NOJEST; } // admit a world only when its conventions have settled and events have called for the epic form of telling

const args = process.argv.slice(2);
const ti = args.indexOf('--ticks'); const target = ti >= 0 ? Number(args.splice(ti, 2)[1]) : 0;
const seeds = args.map(Number).filter(n => Number.isInteger(n) && n >= 0);
const dir = process.env.WORLDS_DIR ?? 'public/worlds', mpath = `${dir}/manifest.json`;
mkdirSync(dir, { recursive: true });
const manifest: WorldManifest = existsSync(mpath) ? JSON.parse(readFileSync(mpath, 'utf8')) : { canonicalSeed: 23, seeds: [] };
for (const seed of seeds) {
  const t0 = Date.now();
  let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
  if (EARTH.on && EARTH.grid) w.earth = EARTH.grid.name.toLowerCase(); // this world stands on a real section of the Earth: whoever opens it must load the same grid
  if (w.descent.faults.length) { console.log(`seed ${seed}: faulted, skipped`); continue; }
  for (let done = 0; done < Math.max(Number(process.env.MAXTICKS ?? (ALL ? 96000 : DISCOURSE.gate ? 48000 : 24000)), target); done += 512) {
    if (w.ticks >= Math.max(4000, target) && nativeReadiness(w, ALL ? undefined : { quick: true }).ready && (!ALL || townAt(w))) break; // ALL: the full check, since quick can lag behind it for worlds with the living systems
    const next = growNativeCivilization(w, 512, false); if (next === w) break; w = next;
    if (process.env.PROGRESS && w.ticks % 2048 === 0) console.log(`seed ${seed} tick ${w.ticks}: ready ${nativeReadiness(w, { quick: true }).ready} town ${JSON.stringify(townAt(w) ?? null)}`);
  }
  { const rd = nativeReadiness(w); if (!rd.ready && !process.env.FORCE) { console.log(`seed ${seed}: not ready at ${w.ticks}, skipped: ${(rd as { reasons?: string[] }).reasons?.join(' | ') ?? ''}`); continue; } }
  { const R = w.ratchet?.at(-1); const corr = (xs: number[], ys: number[]) => { const n = xs.length; if (n < 5) return null; const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n; let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (xs[i]! - mx) * (ys[i]! - my); sx += (xs[i]! - mx) ** 2; sy += (ys[i]! - my) ** 2; } return sx && sy ? Math.round(100 * sxy / Math.sqrt(sx * sy)) / 100 : null; };
  if (process.env.SHOW) { const { SHSTATS } = await import('../src/lib/native-showing'); console.log('SHOWSTATS ' + JSON.stringify({ ...SHSTATS, log: undefined })); for (const l of SHSTATS.log.slice(0, 14)) console.log('SHOW ' + JSON.stringify(l)); }
  if (process.env.TALK) { const { TSTATS } = await import('../src/lib/native-talk'); const { TOLD: TL } = await import('../src/lib/native-told'); console.log('TOLDSTATS ' + JSON.stringify(TL.STATS)); console.log('TALK ' + JSON.stringify({ ...TSTATS })); }
  const gs = INTENT.on ? w.people.map(p => ((p as unknown as { goals?: { tie: string; q: string; closed?: unknown }[] }).goals ?? [])) : []; console.log('USES ' + JSON.stringify({ thread: USES.THREAD, byKind: (w.uses ?? []).reduce((a: Record<string, number>, x) => (a[x.use] = (a[x.use] ?? 0) + 1, a), {}), kept: (w.uses ?? []).filter(x => x.since !== undefined).reduce((a: Record<string, number>, x) => (a[x.use] = (a[x.use] ?? 0) + 1, a), {}), threadPart: [...new Set((w.uses ?? []).filter(x => x.use === 'thread').map(x => x.part))] })); console.log('OUTCOME ' + JSON.stringify({ intent: INTENT.on ? { ...INTENT_STATS, err: undefined, chem: (() => { const rows: { sweet: number; chain: number }[] = []; for (const n of w.descent.radiation.nodes) if (n.population > 0 && n.extinctAt === undefined && n.niche === 'harvester') for (const s of w.sites) { const c = varietyOf(w, n.id, s.id)?.chem; if (c) rows.push({ sweet: c.sweet, chain: c.chain }); } const q = (f: (c: { sweet: number; chain: number }) => number) => rows.map(f).sort((a, b) => a - b).map(x => Math.round(100 * x) / 100); const sw = q(c => c.sweet), ch = q(c => c.chain); return { n: rows.length, sweetQ: [sw[0], sw[Math.floor(sw.length / 2)], sw[sw.length - 1]], chainQ: [ch[0], ch[Math.floor(ch.length / 2)], ch[ch.length - 1]], sweetAndChain: rows.filter(c => c.sweet > 0.4 && c.chain > 0.3).length, chainOverSweet: rows.filter(c => c.chain > 0.3 && c.chain > c.sweet).length }; })(), errEarly: (() => { const e = INTENT_STATS.err, h = Math.floor(e.length / 3); return [e.slice(0, h), e.slice(-h)].map(x => Math.round(100 * x.reduce((a, b) => a + b, 0) / Math.max(1, x.length)) / 100); })(), means: (() => { const acc: Record<string, { s: number; n: number }> = {}; for (const p of w.people) for (const [k, m] of Object.entries((p as unknown as { means?: Record<string, { s: number; n: number }> }).means ?? {})) { const a = (acc[k] ??= { s: 0, n: 0 }); a.s += m.s * m.n; a.n += m.n; } return Object.fromEntries(Object.entries(acc).filter(([, v]) => v.n >= 5).map(([k, v]) => [k, { s: Math.round(100 * v.s / v.n) / 100, n: v.n }])); })(), life: undefined, medLife: [...INTENT_STATS.life].sort((a, b) => a - b)[Math.floor(INTENT_STATS.life.length / 2)] ?? 0, people: w.people.length, withGoal: gs.filter(g => g.length).length, corr: INTENT.on ? (() => { const rows = w.people.map(p => ({ p, g: ((p as unknown as { goals?: { tie: string }[] }).goals ?? []) })).filter(r => r.g.length >= 3); const sd = (xs: number[]) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.round(1000 * Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length)) / 1000; }; return { n: rows.length, sdCohesion: sd(rows.map(r => expressOf(w, r.p, 'cohesion'))), sdHarvest: sd(rows.map(r => expressOf(w, r.p, 'harvest'))), cohesionVsOthersShare: corr(rows.map(r => expressOf(w, r.p, 'cohesion')), rows.map(r => r.g.filter(x => x.tie !== 'self' && x.tie !== 'place').length / r.g.length)), harvestVsSelfShare: corr(rows.map(r => expressOf(w, r.p, 'harvest')), rows.map(r => r.g.filter(x => x.tie === 'self').length / r.g.length)) }; })() : undefined, sigs: new Set(gs.flat().map(g => g.tie + ':' + g.q)).size, perPerson: Math.round(100 * gs.flat().length / Math.max(1, w.people.length)) / 100 } : undefined, seed, ever: w.people.length, ticks: w.ticks, town: !!townAt(w), pop: R?.pop ?? 0, innovations: R?.innovations ?? 0, fit: R?.fit ?? 0, shapes: R?.shapes ?? 0, tales: R?.tales ?? 0, deaths: w.people.filter(p => p.diedAt !== undefined).reduce((a: Record<string, number>, p) => { a[p.cause ?? '?'] = (a[p.cause ?? '?'] ?? 0) + 1; return a; }, {}), hungerReady: w.people.filter(p => p.cause === 'hunger' && (p as { fr?: boolean }).fr).length, hungerNot: w.people.filter(p => p.cause === 'hunger' && !(p as { fr?: boolean }).fr).length, hungerBands: w.people.filter(p => p.cause === 'hunger').reduce((a: Record<string, number>, p) => { const k = ((p as { fr?: boolean }).fr ? 'ready' : 'not') + ((p as { fb?: string }).fb ?? '?'); a[k] = (a[k] ?? 0) + 1; return a; }, {}), hungerDead: w.people.filter(p => p.cause === 'hunger').map(p => ({ age: p.diedAt! - (p.bornAt ?? 0), ready: p.ready ?? null, cache: +(p.cache ?? 0).toFixed(2) })), regime: REGIME.STATS, model: { ...MODEL.STATS, byLen: Object.fromEntries(Object.entries(MODEL.STATS.byLen).map(([k, v]) => [k, `${v[1]}/${v[0]}`])) }, stock: { ...STOCK.STATS, givers: STOCK.STATS.givers.size, takers: STOCK.STATS.takers.size } })); }
  if (ALL && !townAt(w) && !process.env.KEEPFAIL) { console.log(`seed ${seed}: no town by ${w.ticks}, skipped`); continue; }
  w.ontology = nativeOntology(w); w.replayComplete = true; if (ALL) w.systems = LIVING ? 'living' : true;
  if (ALL) writeFileSync(`${dir}/map-${seed}.json`, JSON.stringify(mapSnapshot(w)));
  const gz = gzipSync(Buffer.from(JSON.stringify(stampPacked(packWorld(w))))), file = `seed-${seed}.world`; // not .gz: hosts would add Content-Encoding and decode it twice
  writeFileSync(`${dir}/${file}`, gz);
  manifest.seeds = [...manifest.seeds.filter(s => s.seed !== seed), { seed, ticks: w.ticks, people: w.people.length, file, sizeBytes: gz.length }];
  writeFileSync(mpath, JSON.stringify(manifest, null, 1));
  console.log(`seed ${seed}: ${w.ticks} ticks, ${w.people.length} people, ${(gz.length / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
