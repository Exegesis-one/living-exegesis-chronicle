// Diagnostic: grow one seed under ALL=1 and print the inputs philosophy and readiness depend on every 2048 ticks. Usage: ALL=1 bun scripts/diag-philosophy.ts <seed>
// Offline baker: bun scripts/bake-worlds.ts [--ticks N] seed1 seed2 ...
// Grows each seed with the browser worker engine, then writes gzipped /public/worlds/seed-N.world and manifest.json.
// --ticks N keeps growing past readiness to N contacts (deeper generations). No pruning: every receipt stays citable.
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
import { RADIATE } from '../src/lib/trophic-fork';
import { ARTIC, GRIP } from '../src/lib/signal-channels';
import { IMPORT } from '../src/lib/native-importance';
import { EXTEND } from '../src/lib/native-naming';
import { CLAIMS } from '../src/lib/native-claims';
import { FIX } from '../src/lib/native-fixation';
import { MATING } from '../src/lib/native-mating';
import { PROPERTY } from '../src/lib/native-property';
import { HOSTING } from '../src/lib/native-hosting';
import { DEEDS } from '../src/lib/native-deeds';
import { WORKS, WANT } from '../src/lib/native-works';
import { USES } from '../src/lib/native-uses';
import { POLITY } from '../src/lib/native-polity';
import { KEEP } from '../src/lib/native-keeps';
import { FORAGE } from '../src/lib/native-foraging';
import { FIRE, TRACE, COPY } from '../src/lib/native-ecology';
import { PATCH, DANGER as _DANGER, SEASON as _SEASON, FLOCK as _FLOCK } from '../src/lib/trophic-fork'; import { calendarOf } from '../src/lib/calendar'; import { worldSeedOf } from '../src/lib/community-text';
import { ABUND, SIGN, RIVAL, PLACES, REASONACT } from '../src/lib/native-foraging';
import { PRACTICE, storyOf, tellStory, reasonOf } from '../src/lib/native-story';
import { PREP } from '../src/lib/native-preparation';
import { INTOX } from '../src/lib/native-intoxicant';
import { FLORA, FRUIT_PROBE, floraReport } from '../src/lib/native-flora'; FRUIT_PROBE.on = !!process.env.FRUITLOG; process.on('exit', () => { if (!process.env.FLORAREP || !(globalThis as any).__w?.flora) return; const w: any = (globalThis as any).__w; const rep = floraReport(w)!; const rows = rep.kinds.map((k: any) => { const q = HERB.quality?.(w, k.id) ?? { toxin: 0, fiber: 0 }; return { id: k.id, cover: k.cover, tox: q.toxin, fib: q.fiber }; }); const n = rows.length, mx = rows.reduce((a: number, r: any) => a + r.tox, 0) / n, my = rows.reduce((a: number, r: any) => a + r.cover, 0) / n, cov = rows.reduce((a: number, r: any) => a + (r.tox - mx) * (r.cover - my), 0), vx = rows.reduce((a: number, r: any) => a + (r.tox - mx) ** 2, 0), vy = rows.reduce((a: number, r: any) => a + (r.cover - my) ** 2, 0); const cover = rows.reduce((a: number, r: any) => a + r.cover, 0); const wtox = rows.reduce((a: number, r: any) => a + r.cover * r.tox, 0) / Math.max(1e-9, cover); { const f = w.flora, ids = Object.keys(f.ab); let tiles = 0, sh = 0, dom = 0; const N2 = f.ab[ids[0]!]!.length; for (let i = 0; i < N2; i++) { let t = 0, mx = 0; for (const id of ids) { const x = f.ab[id]![i]!; t += x; if (x > mx) mx = x; } if (t < 0.02) continue; tiles++; dom += mx / t; let h = 0; for (const id of ids) { const q = f.ab[id]![i]! / t; if (q > 0) h -= q * Math.log(q); } sh += h; } console.log(`FLORAMIX tiles ${tiles} shannon ${(sh / Math.max(1, tiles)).toFixed(3)} dominance ${(dom / Math.max(1, tiles)).toFixed(3)}`); }
 console.log(`FLORA kinds ${n} cover ${cover.toFixed(3)} coverWeightedToxin ${wtox.toFixed(3)} meanToxin ${mx.toFixed(3)} corr(toxin,cover) ${(cov / Math.sqrt(vx * vy + 1e-12)).toFixed(2)}`); });
process.on('exit', () => { if (!FRUIT_PROBE.on || !FRUIT_PROBE.log.length) return; const v = FRUIT_PROBE.log.map(x => x[1]), m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); console.log(`FRUIT steps ${v.length} mean ${m.toFixed(1)} cv ${(sd / Math.max(1e-9, m)).toFixed(2)} max ${Math.max(...v).toFixed(1)} min ${Math.min(...v).toFixed(1)}`); }); import { CALENDAR } from '../src/lib/calendar'; CALENDAR.on = !!process.env.CALENDAR; import { HUNTTECH } from '../src/lib/native-ecology'; HUNTTECH.on = !!process.env.HUNTTECH; if (process.env.HUNTCFG) Object.assign(HUNTTECH, JSON.parse(process.env.HUNTCFG));
import { PARA } from '../src/lib/native-foraging'; PARA.on = !!process.env.PARA; if (process.env.PARACFG) Object.assign(PARA, JSON.parse(process.env.PARACFG)); process.on('exit', () => { const w: any = (globalThis as any).__w; if (PARA.on) console.log(`PARA infections ${PARA.n} kills ${PARA.kills}`); if (w && process.env.HOLD) { const live = w.people.filter((p: any) => p.diedAt === undefined), h = (k: string) => live.filter((p: any) => (p.skills ?? []).includes(k)).length; console.log(`HOLD live ${live.length} tracking ${h('tracking')} returning ${h('returning')} trapping ${h('trapping')} driving ${h('driving')} health ${(live.reduce((a: number, p: any) => a + (p.health ?? 1), 0) / Math.max(1, live.length)).toFixed(3)}`); } });
import { STAND } from '../src/lib/native-flora'; STAND.on = !!process.env.STAND; if (process.env.STANDCFG) Object.assign(STAND, JSON.parse(process.env.STANDCFG));
import { INTERACT } from '../src/lib/interactions'; if (process.env.CENSUS) process.on('exit', () => { const w: any = (globalThis as any).__w; if (w) console.log('CENSUS ' + JSON.stringify(censusReport(w))); }); INTERACT.on = !!process.env.INTERACT; process.on('exit', () => { const w: any = (globalThis as any).__w; if (!process.env.INTERACT || !w?.flora) return; const rs = floraReport(w)!.relations; const cnt: Record<string, number> = {}; for (const r of rs) cnt[r.relation] = (cnt[r.relation] ?? 0) + 1; console.log('INTERACT pairs ' + rs.length + ' ' + JSON.stringify(cnt)); for (const r of rs.slice(0, 8)) console.log(`INTERACT ${r.actor}>${r.subject} ${r.relation} actor ${r.actorNet.toFixed(2)} subject ${r.subjectNet.toFixed(2)} ` + Object.entries(r.channels).map(([c, x]) => `${c}:${x.relation}`).join(',')); });
process.on('exit', () => { const w: any = (globalThis as any).__w; const out = process.env.TILEDUMP; if (!out || !w?.flora) return; const f = w.flora, ids = Object.keys(f.ab), N = f.litter.length, cover: number[] = [], humus: number[] = [], myc: number[] = [], litter: number[] = []; for (let i = 0; i < N; i++) { let c = 0; for (const id of ids) c += f.ab[id][i]; cover.push(+Math.min(1, c).toFixed(3)); humus.push(+(f.humus?.[i] ?? 0).toFixed(4)); myc.push(+(f.myc?.[i] ?? 0).toFixed(3)); litter.push(+f.litter[i].toFixed(4)); } const m = (require('../src/lib/native-map') as any).mapOf(w), sites = m.sites.map((st: any) => { let n = 0, c = 0, cc = 0; for (let y = Math.max(0, st.ty - 6); y <= Math.min(m.h - 1, st.ty + 6); y++) for (let x = Math.max(0, st.tx - 6); x <= Math.min(m.w - 1, st.tx + 6); x++) { const i = y * m.w + x; if (m.sea[i]) continue; n++; c += cover[i]!; if (cover[i]! > 0.5) cc++; } return { id: st.id, tx: st.tx, ty: st.ty, cover: n ? +(c / n).toFixed(3) : 0, denseShare: n ? +(cc / n).toFixed(3) : 0, people: w.people.filter((q: any) => q.diedAt === undefined && q.siteId === st.id).length }; }); require('fs').writeFileSync(out, JSON.stringify({ cover, humus, myc, litter, sites })); });
import { CHOICE, CUES, prefsOf, cuesOf } from '../src/lib/native-choice'; CHOICE.on = !!process.env.CHOICE; if (process.env.CHOICECFG) Object.assign(CHOICE, JSON.parse(process.env.CHOICECFG)); if (process.env.CHOICE || process.env.CHOICEMEASURE) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; const P = w.people.filter((p: any) => p.sex && p.sex !== 'clone'), byId = new Map(w.people.map((p: any) => [p.id, p])), cue = new Map(P.map((p: any) => [p.id, cuesOf(w, p)])); const corr = (a: number[], b: number[]) => { const n = a.length; if (n < 5) return null; const ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let nu = 0, da = 0, db = 0; for (let i = 0; i < n; i++) { nu += (a[i]! - ma) * (b[i]! - mb); da += (a[i]! - ma) ** 2; db += (b[i]! - mb) ** 2; } return da && db ? +(nu / Math.sqrt(da * db)).toFixed(2) : null; }; const sx: Record<string, number> = {}; for (const p of w.people) sx[String(p.sex)] = (sx[String(p.sex)] ?? 0) + 1; const born = w.people.filter((p: any) => p.bornAt !== undefined).length; const out: any = { sexes: sx, bornInRun: born, sexedAdults: P.length, bonds: (w.bonds ?? []).length }; CUES.forEach((k, i) => { const pa: number[] = [], cb: number[] = []; for (const bd of w.bonds ?? []) for (const [x, y] of [[bd.a, bd.b], [bd.b, bd.a]]) { const px: any = byId.get(x), cy: any = cue.get(y); if (px && cy) { pa.push(prefsOf(w, px)[i]!); cb.push(cy[k]); } } const all = [...cue.values()].map((c: any) => c[k]); out[k] = { corrPrefPartnerCue: corr(pa, cb), partnerMean: pa.length ? +(cb.reduce((x, y) => x + y, 0) / cb.length).toFixed(3) : null, popMean: +(all.reduce((x: number, y: number) => x + y, 0) / Math.max(1, all.length)).toFixed(3) }; }); const pm = CUES.map((_, i) => +(P.reduce((s: number, p: any) => s + prefsOf(w, p)[i]!, 0) / Math.max(1, P.length)).toFixed(3)); console.log('CHOICE ' + JSON.stringify({ ...out, meanPrefs: pm })); });
const SHAPE: any[] = [];
import { HYPO, HSTATS } from '../src/lib/native-hypo';
import { RAID } from '../src/lib/native-raid';
import { TALK, TSTATS } from '../src/lib/native-talk'; TALK.on = !!process.env.TALK; if (process.env.TALKCFG) Object.assign(TALK, JSON.parse(process.env.TALKCFG)); if (process.env.TALK) process.on('exit', () => { const w: any = (globalThis as any).__w; const { log, ...st } = TSTATS as any; console.log('TALK ' + JSON.stringify(st)); if (w) { const live = w.people.filter((p: any) => p.diedAt === undefined), held = new Map<string, number>(); for (const p of live) for (const k of Object.keys(p.heard ?? {})) held.set(k, (held.get(k) ?? 0) + 1); const hs = [...held.values()].sort((a, b) => b - a); const hops = live.flatMap((p: any) => Object.values<any>(p.heard ?? {})); console.log(`TALKHELD people ${live.length} withHeard ${live.filter((p: any) => Object.keys(p.heard ?? {}).length).length} stories ${held.size} told-to>=3 ${hs.filter(x => x >= 3).length} top ${hs.slice(0, 5)}; hop1 agentKept ${(hops.filter((h: any) => h.hop === 1 && h.agent).length / Math.max(1, hops.filter((h: any) => h.hop === 1).length)).toFixed(2)} hop2+ agentKept ${(hops.filter((h: any) => h.hop >= 2 && h.agent).length / Math.max(1, hops.filter((h: any) => h.hop >= 2).length)).toFixed(2)} n=${hops.filter((h: any) => h.hop >= 2).length}`); } for (const l of log.slice(0, Number(process.env.TALKLOG ?? 8))) console.log(`  t${l.tick} ${l.from} -> ${l.to} [${l.stance}] ${l.heard}\n    ${l.native}\n    “${l.english}”`); });
import { NORMFLOW, UPKEEP } from '../src/lib/native-deeds'; UPKEEP.on = !!process.env.UPKEEP; if (process.env.UPKEEPCFG) Object.assign(UPKEEP, JSON.parse(process.env.UPKEEPCFG)); import { HELD } from '../src/lib/native-desire'; if (process.env.FLOW) process.on('exit', () => console.log('FLOW ' + JSON.stringify({ gain: +NORMFLOW.gain.toFixed(2), gains: NORMFLOW.gains, fade: +NORMFLOW.fade.toFixed(2), keep: +NORMFLOW.keep.toFixed(2), keeps: NORMFLOW.keeps, held: HELD })));
import { HOLDS, POPCAP } from '../src/lib/native-kinship'; if (process.env.POPCAP) POPCAP.n = +process.env.POPCAP; HOLDS.on = !!process.env.HOLDS; if (process.env.HOLDSCFG) Object.assign(HOLDS.GAIN, JSON.parse(process.env.HOLDSCFG));
import { HABIT } from '../src/lib/native-habit'; HABIT.on = !!process.env.HABIT; if (process.env.HABITCFG) Object.assign(HABIT, JSON.parse(process.env.HABITCFG));
import { CALLING, CSTATS } from '../src/lib/native-calling'; CALLING.on = !!process.env.CALLING; if (process.env.CALLINGCFG) Object.assign(CALLING, JSON.parse(process.env.CALLINGCFG)); if (process.env.CALLING) process.on('exit', () => console.log('CALLING ' + JSON.stringify({ steps: CSTATS.steps, lean: CSTATS.lean, meanAll: +(CSTATS.all.m / Math.max(1, CSTATS.all.n)).toFixed(2), leaders: Object.fromEntries(Object.entries(CSTATS.leaders).map(([k, v]) => [k, { n: v.n, m: +(v.m / v.n).toFixed(2) }])) })));
import { DEVELOP, DSTATS as DEVSTATS } from '../src/lib/native-develop'; DEVELOP.on = !!process.env.DEVELOP; if (process.env.DEVELOPCFG) Object.assign(DEVELOP, JSON.parse(process.env.DEVELOPCFG)); if (process.env.DEVELOP) process.on('exit', () => console.log('DEVELOP ' + JSON.stringify({ ...DEVSTATS, cells: Object.fromEntries(Object.entries(DEVSTATS.cells).map(([k, v]) => [k, { n: v.n, vain: +(v.v / v.n).toFixed(3) }])) })));
import { TEMPER, TSTATS as TEMPSTATS } from '../src/lib/native-temper'; TEMPER.on = !!process.env.TEMPER; if (process.env.TEMPERCFG) Object.assign(TEMPER, JSON.parse(process.env.TEMPERCFG)); if (process.env.TEMPER) process.on('exit', () => console.log('TEMPER ' + JSON.stringify(TEMPSTATS)));
if (process.env.DEVELOP || process.env.TEMPER) process.on('exit', () => { const w: any = (globalThis as any).__w, kinds: Record<string, number> = {}; for (const p of (w?.people ?? [])) for (const x of p.dayRing ?? []) kinds[x.kind] = (kinds[x.kind] ?? 0) + 1; console.log('RINGKINDS ' + JSON.stringify(kinds)); console.log('NEWTALK ' + JSON.stringify(TSTATS.log.filter((x: any) => /not so|took a little|slipped food|made sport|mocked|taunted|watching the path|counted her store|spoke all night|lay all day|to be thanked|speak well of|she kept/.test(x.english)).slice(-12).map((x: any) => x.english))); });
import { tellings as _tellings, tell as _tell } from '../src/lib/native-telling';
if (process.env.DEVELOP || process.env.TEMPER || process.env.LORE) process.on('exit', () => { try { const w: any = (globalThis as any).__w, out: string[] = [], seen = new Set<string>(); for (const p of (w?.people ?? [])) { if (p.diedAt !== undefined) continue; for (const t of _tellings(w, p, 12)) { const d = t.frame.day; if (!d || !['fib','filch','tease','show','watch','surge','low','please','levy','levied','hire','hired','learn','feast','persona','switch','judge','judged','ply','fair','ail','ramble','absorbed','charm','plain','teach','taught','circle','envy','jeal','grat','loyal','grief','steady','fickle','forgave','spite','strayed','wronged','devise','refine','copyerr'].includes(d)) continue; const e = _tell(w, p, t).english; if (!seen.has(d + e) && out.length < 24) { seen.add(d + e); out.push(`[${t.stance}/${d}] ${e}`); } } } console.log('RINGTELL ' + JSON.stringify(out)); } catch (e) { console.log('RINGTELL error ' + e); } });
import { PERSONA, PSTATS } from '../src/lib/native-persona'; PERSONA.on = !!process.env.PERSONA; if (process.env.PERSONACFG) Object.assign(PERSONA, JSON.parse(process.env.PERSONACFG)); if (process.env.PERSONA) process.on('exit', () => { const w: any = (globalThis as any).__w; const labels: Record<string, number> = {}; for (const p of (w?.people ?? [])) if (p.diedAt === undefined && p.persona) { const k = Object.entries(p.persona).filter(([, v]: any) => v >= PERSONA.MIN).sort((a: any, b: any) => b[1] - a[1]).slice(0, 2).map(([c]) => c).sort().join('+'); if (k) labels[k] = (labels[k] ?? 0) + 1; } console.log('PERSONA ' + JSON.stringify({ ...PSTATS, liveLabels: labels })); });
import { SWITCH, SSTATS } from '../src/lib/native-switch'; SWITCH.on = !!process.env.SWITCH; if (process.env.SWITCHCFG) Object.assign(SWITCH, JSON.parse(process.env.SWITCHCFG)); if (process.env.SWITCH) process.on('exit', () => console.log('SWITCH ' + JSON.stringify(SSTATS)));
import { ATTUNE, ASTATS2, attuneZ as _az, focusZ as _fz, absorption as _abs } from '../src/lib/native-attune'; ATTUNE.on = !!process.env.ATTUNE; if (process.env.ATTUNECFG) Object.assign(ATTUNE, JSON.parse(process.env.ATTUNECFG)); if (process.env.ATTUNE) process.on('exit', () => { const w: any = (globalThis as any).__w; const live = (w?.people ?? []).filter((p: any) => p.diedAt === undefined), aff = w?.affinity ?? {}; const pop = (p: any) => { const o = live.filter((q: any) => q.id !== p.id && q.siteId === p.siteId); return o.length ? o.reduce((t: number, q: any) => t + (aff[`${q.id}>${p.id}`] ?? 0), 0) / o.length : 0; }; console.log('ATTUNE ' + JSON.stringify({ ...ASTATS2, withInterest: live.filter((p: any) => p.interest).length, live: live.length, deep: live.filter((p: any) => p.interest && Math.tanh(p.interest.depth) > 0.5).length, corr: (() => { const cr = (a: number[], b: number[]) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { sab += (a[i]! - ma) * (b[i]! - mb); sa += (a[i]! - ma) ** 2; sb += (b[i]! - mb) ** 2; } return sa && sb ? +(sab / Math.sqrt(sa * sb)).toFixed(2) : 0; }; const az = live.map((p: any) => _az(w, p)), fz = live.map((p: any) => _fz(w, p)), pp = live.map(pop), ob = live.map((p: any) => _abs(p)); return { popularityVsAttune: cr(az, pp), absorptionVsFocus: cr(fz, ob), popularityVsAbsorption: cr(ob, pp), attuneVsFocus: cr(az, fz) }; })() })); });
import { BONDSEX } from '../src/lib/native-kinship'; BONDSEX.on = !!process.env.BONDSEX;
import { FERTILE } from '../src/lib/native-kinship'; FERTILE.on = !!process.env.FERTILE; if (process.env.FERTCFG) Object.assign(FERTILE, JSON.parse(process.env.FERTCFG));
import { NOVELTY, NSTATS } from '../src/lib/native-kinship'; NOVELTY.on = !!process.env.NOVELTY; process.on('exit', () => { if (NOVELTY.on) console.log('NSTRAY ' + JSON.stringify(NSTATS)); });
import { KINDS } from '../src/lib/native-kinds'; KINDS.on = !!process.env.KINDS;
import { FISH, FSTATS as FISHSTATS, waterAt as _waterAt, marineAt as _marineAt } from '../src/lib/native-fishing'; FISH.on = !!process.env.FISH; if (process.env.FISHCFG) Object.assign(FISH, JSON.parse(process.env.FISHCFG)); process.on('exit', () => { const w: any = (globalThis as any).__w; if (FISH.on && w) console.log('FISH ' + JSON.stringify({ ...FISHSTATS, marine: Object.fromEntries(w.sites.map((x: any) => { const z: any = _marineAt(w, x.id); return [x.id, { fish: z.fish.length, big: z.big, shell: z.shell.length, weed: z.weed.length }]; })), water: Object.fromEntries(w.sites.map((x: any) => { const a: any = _waterAt(w, x.id); return [x.id, { shore: +a.shore.toFixed(2), deep: +a.deep.toFixed(2), river: +a.river.toFixed(2), share: +a.share.toFixed(2), cap: +a.cap.toFixed(2) }]; })) })); });
import { kindsAt as _kindsAt } from '../src/lib/native-foraging'; import { mapOf as _mapOf } from '../src/lib/native-map'; import { TECH, TSTATS as TECHSTATS, problemsAt as _probs, legWater as _legWater, probsOf as _probsOf, boatTrip as _boatTrip } from '../src/lib/native-technique'; import { mapOf as _mapOf } from '../src/lib/native-map'; TECH.on = !!process.env.TECH; if (process.env.TECHCFG) Object.assign(TECH, JSON.parse(process.env.TECHCFG)); process.on('exit', () => { if (TECH.on) { const w: any = (globalThis as any).__w; console.log('TECH ' + JSON.stringify(TECHSTATS)); if (w) { console.log('TECHSITE ' + JSON.stringify(w.techSite)); { const ids = _mapOf(w).sites.map((x: any) => x.id), o: any = {}; for (const a of ids) for (const b of ids) if (a < b) { const l = _legWater(w, a, b); if (l.water > 0) o[a + '>' + b] = Object.fromEntries(Object.entries(l).map(([k, v]: any) => [k, +v.toFixed(2)])); } { const m: any = _mapOf(w), hist: Record<string, number> = {}, N = m.w * m.h; let hs = 0, hs2 = 0, sl: number[] = [], sea = 0, riv = 0; for (let i = 0; i < N; i++) { const c = m.covers[m.cover[i]]; hist[c] = (hist[c] ?? 0) + 1; const h = m.height[i] ?? 0; hs += h; hs2 += h * h; if (m.sea[i]) sea++; else if (m.river[i]) riv++; const x = i % m.w, y = (i / m.w) | 0; if (x > 0 && y > 0) sl.push(Math.abs(h - (m.height[i - 1] ?? 0)) + Math.abs(h - (m.height[i - m.w] ?? 0))); } sl.sort((a, b) => a - b); const sd = Math.sqrt(hs2 / N - (hs / N) ** 2); console.log('MAPSTAT ' + JSON.stringify({ cover: Object.fromEntries(Object.entries(hist).map(([k, v]) => [k, +(v / N).toFixed(2)])), heightSd: +sd.toFixed(3), slopeMed: +sl[sl.length >> 1]!.toFixed(4), slopeP90: +sl[Math.floor(sl.length * 0.9)]!.toFixed(4), sea: +(sea / N).toFixed(2), river: +(riv / N).toFixed(3), kinds: w.sites.map((s: any) => { try { return [(_kindsAt(w, s.id, 'plant') as any[]).length, (_kindsAt(w, s.id, 'quarry') as any[]).length]; } catch { return -1; } }) })); }
{ const m: any = _mapOf(w), c: Record<string, number> = {}; for (const k of m.kinds ?? []) { const i = k.ty * m.w + k.tx, where = m.sea[i] ? 'sea' : m.river[i] ? 'river' : 'land'; const key = k.niche + ':' + where; c[key] = (c[key] ?? 0) + 1; } console.log('KINDWHERE ' + JSON.stringify(c)); }
if (process.env.KT) { const out: string[] = []; for (const role of ['quarry', 'plant'] as const) { const ids = new Set<string>(); for (const x of w.sites) for (const k of _kindsAt(w, x.id, role) as string[]) ids.add(k); for (const id of [...ids].slice(0, 14)) { const n: any = w.descent.radiation.nodes.find((q: any) => q.id === id); if (n) out.push(role + ' ' + n.niche + ' ' + JSON.stringify(Object.fromEntries(Object.entries(n.traits).map(([a, b]: any) => [a.slice(0, 4), +b.toFixed(2)]))) + ' ' + JSON.stringify(n.parts)); } } console.log('KT\n' + out.join('\n')); }
console.log('TECHLED ' + JSON.stringify(Object.fromEntries(Object.entries(_probsOf(w)).map(([k, r]: any) => [k, Object.fromEntries(['flee', 'fierce', 'thin', 'wary', 'hidden', 'toxic', 'tall', 'buried', 'tough', 'deep', 'swift', 'wary', 'spoil'].map(x => [x, +(r[x] ?? 0).toFixed(2)]))])))); console.log('TECHLEG ' + JSON.stringify(o)); const cuts: number[] = []; for (const p of w.people) if (p.diedAt === undefined) for (const a of ids) for (const b of ids) if (a !== b) { const c = _boatTrip(w, p, a, b); if (c) cuts.push(c.S); } console.log('BOATSURV n=' + cuts.length + ' mean=' + (cuts.reduce((x, y) => x + y, 0) / Math.max(1, cuts.length)).toFixed(2)); } const m = _mapOf(w); console.log('TECHPROB ' + JSON.stringify(Object.fromEntries(m.sites.map((s: any) => [s.id, Object.fromEntries(Object.entries(_probs(m, s.tx, s.ty)).map(([k, v]: any) => [k, +v.toFixed(2)]))])))); } } });
import { TRAITS, TRSTATS } from '../src/lib/native-traits'; TRAITS.on = !!process.env.TRAITS; if (process.env.TRAITSCFG) Object.assign(TRAITS, JSON.parse(process.env.TRAITSCFG)); process.on('exit', () => { if (TRAITS.on) console.log('TRAITS ' + JSON.stringify({ ...TRSTATS, mean: TRSTATS.mean })); });
import { LORE, LSTATS } from '../src/lib/native-lore'; LORE.on = !!process.env.LORE; if (process.env.LORECFG) Object.assign(LORE, JSON.parse(process.env.LORECFG)); if (process.env.LORE) process.on('exit', () => console.log('LORE ' + JSON.stringify({ ...LSTATS })));
import { FEAST, FSTATS } from '../src/lib/native-feast'; FEAST.on = !!process.env.FEAST; if (process.env.FEASTCFG) Object.assign(FEAST, JSON.parse(process.env.FEASTCFG)); if (process.env.FEAST) process.on('exit', () => console.log('FEAST ' + JSON.stringify({ feasts: FSTATS.feasts, spent: +FSTATS.spent.toFixed(1), guests: FSTATS.guests, repaid: +FSTATS.repaid.toFixed(1), hosts: FSTATS.hosts.size, topHosts: Object.values(FSTATS.byHost).sort((a, b) => b - a).slice(0, 6), styles: Object.values(FSTATS.byStyle).sort((a, b) => b - a).slice(0, 6) })));
import { GREED, GSTATS } from '../src/lib/native-greed'; GREED.on = !!process.env.GREED; if (process.env.GREEDCFG) Object.assign(GREED, JSON.parse(process.env.GREEDCFG)); if (process.env.GREED) process.on('exit', () => console.log('GREED ' + JSON.stringify({ levies: GSTATS.levies, taken: +GSTATS.taken.toFixed(1), holders: GSTATS.holders.size })));
import { DAYS, DSTATS } from '../src/lib/native-days'; DAYS.on = !!process.env.DAYS; if (process.env.DAYSCFG) Object.assign(DAYS, JSON.parse(process.env.DAYSCFG)); if (process.env.DAYS) process.on('exit', () => { const w: any = (globalThis as any).__w; const live = (w?.people ?? []).filter((p: any) => p.diedAt === undefined); const occ = new Map<string, number>(); for (const p of live) { const k = Object.entries(p.work ?? {}).sort((a: any, b: any) => b[1] - a[1])[0]?.[0]; if (k) occ.set(k, (occ.get(k) ?? 0) + 1); } console.log('DAYTALK ' + JSON.stringify(TSTATS.log.filter((x: any) => ['thank','praise'].includes(x.stance) || x.english.includes('greeted') || x.english.includes('minded') || x.english.includes('swapped') || x.english.includes('mark')).slice(0, 8))); { const { analogy: likeness } = require('../src/lib/native-resemblance'); const { nativeConcepts } = require('../src/lib/native-civilization'); const out: string[] = []; if (w) for (const c of nativeConcepts(w).values()) if (c.kind === 'organism' && out.length < 30) out.push(c.describe + '  =>  ' + likeness(w, c.id)); console.log('LIKE\n' + out.join('\n')); }
    console.log('SERIES\n' + DSTATS.series.map((x: any) => `t${x.tick} n${x.n} store${x.store} hungry${x.hungry} bound${x.bound} gini${x.gini} ${JSON.stringify(x.occ)}`).join('\n'));
    console.log('DAYS ' + JSON.stringify({ perPersonDay: +(DSTATS.acts / Math.max(1, DSTATS.personDays)).toFixed(2), acts: DSTATS.acts, byKind: DSTATS.byKind, greets: DSTATS.greets, firstMet: DSTATS.firstMet, gifts: DSTATS.gifts, moved: +DSTATS.moved.toFixed(2), swapped: +DSTATS.swapped.toFixed(2), marks: DSTATS.marks, ringMean: +(live.reduce((a: number, p: any) => a + (p.dayRing?.length ?? 0), 0) / Math.max(1, live.length)).toFixed(1), occupations: Object.fromEntries(occ) })); });
import { DREAD } from '../src/lib/native-dread'; DREAD.on = !!process.env.DREAD; if (process.env.DREADCFG) Object.assign(DREAD, JSON.parse(process.env.DREADCFG));
import { SLOTS, slotsReport } from '../src/lib/native-slots'; SLOTS.on = !!process.env.SLOTS; if (process.env.SLOTSCFG) Object.assign(SLOTS, JSON.parse(process.env.SLOTSCFG)); if (process.env.SLOTS) process.on('exit', () => { const w: any = (globalThis as any).__w; if (w) { const r = slotsReport(w); console.log('SLOTS ' + JSON.stringify({ people: r.people, sites: r.sites, tiers: r.tiers, stats: r.stats })); console.log(r.rows.map(x => `${x.slot}(t${x.tier}) share ${x.share} sites ${x.sites} forms ${x.forms} siteForms ${x.siteForms}`).join('\n')); } });
import { ARBITER, ASTATS } from '../src/lib/native-arbiter';
import { REPUTE, RSTATS, reputeReport } from '../src/lib/native-repute';
import { ACCLAIM, driveOf, STATS, fameNow } from '../src/lib/native-acclaim'; ACCLAIM.on = !!process.env.ACCLAIM; ACCLAIM.AUDIENCE = !!process.env.AUDIENCE; REPUTE.on = !!process.env.REPUTE; RAID.on = !!process.env.RAID; ARBITER.on = !!process.env.ARBITER; if (process.env.RAIDCFG) Object.assign(RAID, JSON.parse(process.env.RAIDCFG)); HYPO.on = !!process.env.HYPO; if (process.env.HYPOCFG) Object.assign(HYPO, JSON.parse(process.env.HYPOCFG)); if (process.env.REPUTECFG) Object.assign(REPUTE, JSON.parse(process.env.REPUTECFG)); ACCLAIM.TRIBUTE = !!process.env.TRIBUTE; if (process.env.ACCLAIMCFG) Object.assign(ACCLAIM, JSON.parse(process.env.ACCLAIMCFG)); if (process.env.TRAILS) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; const P = w.people, corr = (a: number[], b: number[]) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let nu = 0, da = 0, db = 0; for (let i = 0; i < n; i++) { nu += (a[i]! - ma) * (b[i]! - mb); da += (a[i]! - ma) ** 2; db += (b[i]! - mb) ** 2; } return da && db ? +(nu / Math.sqrt(da * db)).toFixed(2) : null; }; const legsN = (p: any) => Object.values(p.legs ?? {}).reduce((s: number, l: any) => s + l.n, 0) as number; const hasLegs = P.filter((p: any) => p.legs); console.log('ACCL ' + JSON.stringify({ legsMade: P.reduce((s: number, p: any) => s + legsN(p), 0), harmSeen: +P.reduce((s: number, p: any) => s + Object.values(p.legs ?? {}).reduce((x: number, l: any) => x + l.seen * l.n, 0), 0).toFixed(2), people: P.length, withLegs: hasLegs.length, meanDrive: +(P.reduce((s: number, p: any) => s + driveOf(p), 0) / Math.max(1, P.length)).toFixed(3), stats: STATS, meanFame: +(P.reduce((s: number, p: any) => s + fameNow(w, p), 0) / Math.max(1, P.length)).toFixed(3), corrDriveLegsMade: corr(P.map((p: any) => driveOf(p)), P.map(legsN)), corrDriveFame: corr(P.map((p: any) => driveOf(p)), P.map((p: any) => fameNow(w, p))) })); });
import { DESIRE } from '../src/lib/native-desire'; DESIRE.CONTINUOUS = !!process.env.CONTHELD;
import { NORMS, NSTATS, legitimacy } from '../src/lib/native-norms'; NORMS.on = !!process.env.NORMS; if (process.env.NORMCFG) Object.assign(NORMS, JSON.parse(process.env.NORMCFG));
import { TRAILS, tales } from '../src/lib/native-trails'; TRAILS.on = !!process.env.TRAILS; if (process.env.TRAILSCFG) Object.assign(TRAILS, JSON.parse(process.env.TRAILSCFG)); if (process.env.TRAILS) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; const t = tales(w); console.log('TALES legs ' + t.length + ' withTold>2xSeen ' + t.filter(x => x.ratio >= 2).length); for (const x of t.slice(0, 6)) console.log('TALE ' + JSON.stringify(x)); });
import { TRAVEL, gaitOf, travelFrom } from '../src/lib/native-travel'; import { mapOf as mapOfT } from '../src/lib/native-map';
TRAVEL.on = !!process.env.TRAVELON;
if (process.env.TRAVEL) process.on('exit', () => {
  const w: any = (globalThis as any).__w; if (!w) return; const m = mapOfT(w), nodes = w.descent.radiation.nodes.filter((n: any) => n.extinctAt === undefined), sap = nodes.find((n: any) => n.id === w.descent.radiation.sapientId);
  const cover = (() => { const f = w.flora; if (!f) return undefined; const a = new Float32Array(m.w * m.h); for (const id of Object.keys(f.ab)) for (let i = 0; i < a.length; i++) a[i]! += f.ab[id][i]; return a; })();
  const lin = (n: any) => ({ id: n.id, niche: n.niche, mob: +n.traits.mobility.toFixed(2), size: +n.traits.size.toFixed(2), man: +n.traits.manipulation.toFixed(2), flex: +n.traits.flexibility.toFixed(2), hab: n.habitat ?? 1, g: gaitOf(n.traits, n.habitat ?? 1) });
  const reach = (n: any, tx: number, ty: number) => { const g = gaitOf(n.traits, n.habitat ?? 1), d = travelFrom(w, g, tx, ty, cover), R = 0.3 * m.w, budget = R / (g.walk + TRAVEL.FLOOR); let disc = 0, ok = 0, landDisc = 0; for (let i = 0; i < d.length; i++) { const x = i % m.w, y = (i / m.w) | 0; if (Math.hypot(x - tx, y - ty) <= R) { disc++; if (!m.sea[i]) landDisc++; if (d[i]! <= budget) ok++; } } return { disc, landDisc, reached: ok, share: +(ok / disc).toFixed(3) }; };
  if (sap) { let cl = 0, rv = 0, sea = 0, land = 0; for (let i = 0; i < m.w * m.h; i++) { if (m.sea[i]) { sea++; continue; } land++; if (m.cliff[i]) cl++; if (m.river[i]) rv++; } console.log('TRAVEL terrain ' + JSON.stringify({ land, seaShare: +(sea / (land + sea)).toFixed(2), cliffShare: +(cl / land).toFixed(3), riverShare: +(rv / land).toFixed(3) }));
    const st1 = m.sites[0]!, gg = gaitOf(sap.traits, sap.habitat ?? 1), R = 0.3 * m.w, variant = (name: string, g2: any, cv: any) => { const d = travelFrom(w, g2, st1.tx, st1.ty, cv), b = R / (gg.walk + TRAVEL.FLOOR); let disc = 0, ok = 0; for (let i = 0; i < d.length; i++) { if (Math.hypot((i % m.w) - st1.tx, ((i / m.w) | 0) - st1.ty) <= R) { disc++; if (d[i]! <= b) ok++; } } console.log('TRAVEL variant ' + name + ' ' + (ok / disc).toFixed(3)); };
    variant('as-is', gg, cover); variant('no-cover', gg, undefined); variant('climb=1', { ...gg, climb: 1 }, undefined); variant('climb=1,swim=1', { ...gg, climb: 1, swim: 1 }, undefined);
    const g = lin(sap); console.log('TRAVEL people ' + JSON.stringify({ ...g, g: Object.fromEntries(Object.entries(g.g).map(([k, v]) => [k, +(v as number).toFixed(3)])) }));
    const peo = m.sites.map((st: any) => ({ id: st.id, ...reach(sap, st.tx, st.ty) })); console.log('TRAVEL people-reach ' + JSON.stringify(peo.map((p: any) => [p.id, p.share])));
    const gp = gaitOf(sap.traits, sap.habitat ?? 1); let pairs = 0, un = 0, ratio = 0, nr = 0; for (const a of m.sites) { const d = travelFrom(w, gp, a.tx, a.ty, cover); for (const b of m.sites) { if (a.id >= b.id) continue; pairs++; const dd = d[b.ty * m.w + b.tx]!; if (!isFinite(dd)) un++; else { ratio += dd * (gp.walk + TRAVEL.FLOOR) / Math.max(1, Math.hypot(a.tx - b.tx, a.ty - b.ty)); nr++; } } }
    console.log('TRAVEL site-pairs ' + JSON.stringify({ pairs, unreachable: un, meanDetour: nr ? +(ratio / nr).toFixed(2) : null })); }
  const st0 = m.sites[0]; if (st0) for (const k of nodes.filter((n: any) => n.niche === 'ingestor').slice(0, 6)) console.log('TRAVEL eater ' + JSON.stringify({ ...lin(k), g: undefined, reach: reach(k, st0.tx, st0.ty).share }));
});
import { SETTLE, affordances } from '../src/lib/native-settle'; if (process.env.SITEAFF) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w?.flora) return; const { m, out } = affordances(w); for (const st of m.sites) { const i = st.ty * m.w + st.tx; console.log('SITEAFF ' + JSON.stringify({ id: st.id, tx: st.tx, ty: st.ty, ...Object.fromEntries(Object.keys(out).map(k => [k, +out[k]![i]!.toFixed(3)])) })); } console.log('MAPW ' + m.w); }); import { FOUNDED } from '../src/lib/native-founding'; SETTLE.on = !!process.env.SETTLE; if (process.env.SETTLECFG) Object.assign(SETTLE, JSON.parse(process.env.SETTLECFG)); if (process.env.SETTLE) process.on('exit', () => { for (const f of FOUNDED) console.log('FOUNDED ' + JSON.stringify(f)); });
import { DECOMP, FUNG } from '../src/lib/native-flora'; FUNG.on = !!process.env.FUNGUS; if (process.env.FUNGCFG) Object.assign(FUNG, JSON.parse(process.env.FUNGCFG)); DECOMP.on = !!process.env.DECOMP; if (process.env.DECOMPCFG) Object.assign(DECOMP, JSON.parse(process.env.DECOMPCFG));
import { HERB, FEED, POLL, censusReport } from '../src/lib/native-flora'; POLL.on = !!process.env.POLL; if (process.env.POLLCFG) Object.assign(POLL, JSON.parse(process.env.POLLCFG)); FEED.on = !!process.env.FEED; if (process.env.FEEDCFG) Object.assign(FEED, JSON.parse(process.env.FEEDCFG)); HERB.on = !!process.env.HERB; if (process.env.HERBCFG) Object.assign(HERB, JSON.parse(process.env.HERBCFG));
import { SHELTER } from '../src/lib/native-shelter';
import { APPEAR } from '../src/lib/native-appearance';
import { BREVITY } from '../src/lib/native-brevity';
import { COUNT } from '../src/lib/native-counting';
import { RELIEF } from '../src/lib/native-relief';
import { MUSING } from '../src/lib/native-musing';
import { BASIN_KEEP } from '../src/lib/native-memory';
import { SEXRATIO } from '../src/lib/native-kinship';
import { JOURNEY } from '../src/lib/native-journey';
import { ERRAND } from '../src/lib/native-errand';
import { TASTE } from '../src/lib/native-taste';
import { CRAFT } from '../src/lib/native-craft';
import { mapSnapshot } from '../src/lib/native-map';
import { DISCOURSE, JEST, DISC } from '../src/lib/native-discourse';
if (process.env.ALL) { DISCOURSE.on = true; DISCOURSE.gate = false; JEST.on = !process.env.NOJEST; }
if (process.env.DISCCFG) Object.assign(DISC, JSON.parse(process.env.DISCCFG));
// ALL=1 bakes under the rich radiation and every ecology system, and ships the tile map as map-<seed>.json for the isometric viewer.
const ALL = !!process.env.ALL;
if (ALL) { RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; FORAGE.real = true; FIRE.on = true; PREP.on = true; INTOX.on = true; FLORA.on = true; GRIP.on = true; ARTIC.on = true; IMPORT.on = true; EXTEND.on = true; KEEP.on = true; POLITY.on = true; USES.on = true; WORKS.on = true; DEEDS.on = true; PROPERTY.on = true; COUPLING.on = true; CONCEPTS.on = true; MATING.on = true; FIX.on = true; CLAIMS.on = true; WANT.on = true; SHELTER.on = true; APPEAR.on = true; BREVITY.on = true; COUNT.on = true; RELIEF.on = true; MUSING.on = true; PREP.TRANSFER = 2; BASIN_KEEP.v = 0.6; JOURNEY.on = true; ERRAND.on = true; TASTE.on = true; CRAFT.on = true; SEXRATIO.on = true; }
import { USES as _U } from '../src/lib/native-uses';
if (process.env.NOUSES) _U.on = false;
import { RANGE as _R } from '../src/lib/native-range';
if (process.env.NORANGE) _R.off = true;
import { nativePhilosophy } from '../src/lib/native-philosophy';
const seed = Number(process.argv[2] ?? 19);
import { TERRACE } from '../src/lib/native-terrace'; TERRACE.on = !!process.env.TERRACE; if (process.env.TERRACECFG) Object.assign(TERRACE, JSON.parse(process.env.TERRACECFG));
if (process.env.SPREAD) RADIATE.SPREAD = +process.env.SPREAD;
if (ALL && process.env.PATCH) { PATCH.on = true; RADIATE.SENSE = 0.05; if (process.env.DANGER) _DANGER.on = true; if (process.env.SEASON) { _SEASON.on = true; if (process.env.SEASONCAL) _SEASON.AMP = 0.8 * calendarOf(worldSeedOf({ ...emptyAmnesiac(), worldSeed: seed } as any)).amp; } if (process.env.FLOCK) _FLOCK.on = true; }
if (ALL && process.env.ABUND) { ABUND.on = true; if (process.env.ABCFG) Object.assign(ABUND, JSON.parse(process.env.ABCFG)); }
if (ALL && process.env.SIGN) SIGN.on = true;
if (ALL && process.env.COPY) COPY.on = true;
if (ALL && process.env.PLACES) { PLACES.on = true; if (process.env.PLACESCFG) Object.assign(PLACES, JSON.parse(process.env.PLACESCFG)); }
if (ALL && process.env.PRACTICE) { PRACTICE.on = true; if (process.env.PRCFG) Object.assign(PRACTICE, JSON.parse(process.env.PRCFG)); }
if (ALL && process.env.REASONACT) { REASONACT.on = true; if (process.env.RACFG) Object.assign(REASONACT, JSON.parse(process.env.RACFG)); }
if (ALL && process.env.RIVAL) { RIVAL.on = true; if (process.env.RIVALCFG) Object.assign(RIVAL, JSON.parse(process.env.RIVALCFG)); }
if (process.env.TRACE) TRACE.rows = [];
let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
for (let done = 0; done < Number(process.argv[3] ?? 12288); done += 512) {
  w = growNativeCivilization(w, 512, false); (globalThis as any).__w = w;
  if (process.env.SHAPE && w.ticks % 2048 === 0) SHAPE.push(shapeNow(w));
  if (w.ticks % 2048 === 0) {
    const live = w.people.filter(p => p.diedAt === undefined);
    const shared = live.filter(p => { const m = new Map<string, number>(); for (const k of Object.keys(p.known)) { const f = p.known[k]?.form.join('|'); if (f) m.set(f, (m.get(f) ?? 0) + 1); } return [...m.values()].some(c => c > 1); }).length;
    const ph = nativePhilosophy(w);
    const eti = live.filter(p => (p.etiologies ?? []).length).length;
    const ext = ph.inquiries.filter(i => i.kind === 'extension').length, dis = ph.inquiries.filter(i => i.kind === 'dispute').length, selfP = live.filter(p => (p.posits ?? []).some(x => x.aboutId === p.id)).length, both = new Set(ph.inquiries.filter(i => i.kind === 'extension').map(i => i.personId)).size;
    console.log(`ext ${ext} dispute ${dis} selfPosits ${selfP} personsWithExt ${both}`);
    console.log(`t${w.ticks} people ${w.people.length} live ${live.length} sites ${w.sites?.length} episodes ${w.episodes.length} sharedForm ${shared} etiologies ${eti} begun ${ph.begun} inq ${ph.inquiries.length} philAt ${w.philosophyAt}`);
  }
}
{
  const live = w.people.filter(p => p.diedAt === undefined), bySite = new Map<string, Set<string>>();
  for (const p of live) { const s = bySite.get(p.siteId ?? '?') ?? bySite.set(p.siteId ?? '?', new Set()).get(p.siteId ?? '?')!; for (const k of Object.keys(p.known)) s.add(k); }
  const ids = [...bySite.keys()], jac: number[] = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = bySite.get(ids[i]!)!, b = bySite.get(ids[j]!)!; let n = 0; for (const x of a) if (b.has(x)) n++; jac.push(n / (a.size + b.size - n || 1)); }
  const away = w.episodes.filter((e: any) => e.visitSiteId).length;
  const perSite = ids.map(i => `${i}:${live.filter(p => p.siteId === i).length}p/${bySite.get(i)!.size}k`).join(' ');
  const causes = new Map<string, Map<string, number>>(); for (const p of live) for (const x of p.etiologies ?? []) { const m = causes.get(x.practiceId) ?? causes.set(x.practiceId, new Map()).get(x.practiceId)!; const k = `${x.causeKind}:${x.causeId}`; m.set(k, (m.get(k) ?? 0) + 1); }
  const multi = [...causes.values()].filter(m => m.size > 1).length;
  console.log(`SITES ${perSite}`); console.log(`mean pairwise Jaccard of known referents ${(jac.reduce((a, b) => a + b, 0) / (jac.length || 1)).toFixed(2)}; visits ${away}/${w.episodes.length}; practices with etiology ${causes.size}, with rival causes ${multi}; received tellings ${live.reduce((a, p) => a + p.stories.filter(s => s.kind === 'received').length, 0)}`);
}
{
  const { discourseReport, jestReport } = await import('../src/lib/native-discourse');
  const d = discourseReport(w), j = jestReport(w);
  console.log(`DISCOURSE settled ${d.settled} groups ${d.groups.map(g => `${g.id}:${g.agree.toFixed(2)}`).join(' ')}`);
  if (process.env.DETAIL) {
    const dm: any = await import('../src/lib/native-discourse'), adults = w.people.filter((p: any) => p.diedAt === undefined && p.birthTick !== undefined ? true : p.diedAt === undefined);
    for (const c of ['kin', 'familiar', 'stranger', 'child']) for (const [group, moves] of [['open', dm.OPENINGS], ['known', dm.GLOSSES], ['unknown', dm.GLOSSES]] as const) {
      const tops = adults.map((p: any) => ({ p, h: dm.habitOf(p, c, group, moves) })).filter((x: any) => x.h && x.h.n >= 3);
      if (!tops.length) continue;
      const cnt = new Map<string, number>(); for (const t of tops) cnt.set(t.h.move, (cnt.get(t.h.move) ?? 0) + 1);
      const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]), bySite = new Map<string, Map<string, number>>();
      for (const t of tops) { const m = bySite.get(t.p.siteId) ?? new Map<string, number>(); m.set(t.h.move, (m.get(t.h.move) ?? 0) + 1); bySite.set(t.p.siteId, m); }
      const siteAgree = [...bySite.values()].filter(m => [...m.values()].reduce((a, b) => a + b, 0) >= 2).map(m => Math.max(...m.values()) / [...m.values()].reduce((a, b) => a + b, 0));
      console.log(`  ${c}:${group} holders ${tops.length} global ${(top[0]![1] / tops.length).toFixed(2)} (${top.slice(0, 3).map(([m, n]) => m + ' ' + n).join(', ')}) within-site mean ${siteAgree.length ? (siteAgree.reduce((a, b) => a + b, 0) / siteAgree.length).toFixed(2) : '-'} over ${siteAgree.length} sites`);
    }
  }
  console.log(`JESTS tries ${j.tries} landed ${j.landed}; by listener ${JSON.stringify(j.byListener)}; moves ${Object.entries(j.moves).map(([k, v]) => `${k} ${v.ok}/${v.n}`).join(' ')}`);
}
if (process.env.TEST) {
  const { storyOf, tellStory } = await import('../src/lib/native-story');
  const adults = w.people.filter((p: any) => p.diedAt === undefined && p.bornAt !== undefined && w.ticks - p.bornAt > 600);
  const show = (p: any, ref: string, need?: string) => { const s = storyOf(w, p, ref); if (!s || s.beats.every((b: any) => b.kind === 'little') || (need && !s.beats.some((b: any) => b.kind === need))) return false; console.log(`\n── ${p.name} (site ${p.siteId}) asked about ${s.title}\n${tellStory(w, p, s)}\nLINKS: ${s.links.map((l: any) => l.label + ' [' + l.ref.split(':')[0] + ']').join(' · ')}`); return true; };
  let shown = 0; const seen = new Set<string>();
  for (const p of adults) { if (shown >= 5) break; for (const k of Object.keys(p.ledger ?? {}).filter(k => k.startsWith('life:')).slice(0, 60)) { if (seen.has(k)) continue; if (show(p, k, 'use')) { seen.add(k); shown++; break; } } }
  console.log('\nuse stories shown', shown, 'uses known', Object.keys((w as any).uses ?? {}).length);
  for (const p of adults.slice(0, 1)) show(p, 'place:' + p.siteId);
}
{
  const live = w.people.filter(p => p.diedAt === undefined);
  const crit = (c: string) => w.practices.filter(g => g.criterion === c).length;
  const rep3 = w.practices.filter(g => g.criterion === 'repetition' && g.successes >= 3).length;
  const orphans = live.reduce((a, p) => a + p.stories.filter(s => !s.explanationHeld).length, 0);
  const withEt = new Set(w.people.flatMap(p => (p.etiologies ?? []).map(x => x.practiceId))).size;
  const usagesMean = w.practices.reduce((a, g) => a + g.usages.length, 0) / (w.practices.length || 1);
  console.log(`PRACTICES ${w.practices.length} outcome ${crit('outcome')} repetition ${crit('repetition')} rep>=3 ${rep3}; orphan stories ${orphans}; practices with etiology ${withEt}; mean usages ${usagesMean.toFixed(1)}`);
}

if (process.env.TRACE) { writeFileSync(process.env.TRACE, JSON.stringify(TRACE.rows)); console.log('hunts traced', TRACE.rows!.length); }

if (process.env.PRACTICE) {
  const live = (w as any).people.filter((p: any) => p.diedAt === undefined);
  for (const k of ['tracking', 'returning']) {
    const hs = live.filter((p: any) => p.skills?.includes(k)); if (!hs.length) { console.log(`practice ${k}: no holders`); continue; }
    const fr: Record<string, number> = {}, reasons = new Map<string, number>(), how: Record<string, number> = {}, bySite = new Map<string, Map<string, number>>(); let noReason = 0, sample = '';
    for (const p of hs) {
      const st = storyOf(w as any, p, `practice:${k}`, { all: true }); if (!st) continue;
      const rr0 = reasonOf(w as any, p, k); const rf = rr0?.frame ?? st.frame; fr[rf] = (fr[rf] ?? 0) + 1; const r = st.beats.find(b => b.kind === 'reason'); if (!r) { noReason++; continue; }
      const key = r.text.replace(/^I think it works because /, '').replace(/, as .* held$/, ''); reasons.set(key, (reasons.get(key) ?? 0) + 1);
      const m = bySite.get(p.siteId) ?? new Map<string, number>(); m.set(key, (m.get(key) ?? 0) + 1); bySite.set(p.siteId, m);
      const l = st.beats.find(b => b.kind === 'learnt'); const h = l ? (l.text.startsWith('I worked') ? 'devised' : 'from-someone') : 'unknown'; how[h] = (how[h] ?? 0) + 1;
      if (!sample && st.beats.length >= 4) sample = tellStory(w as any, p, st);
    }
    const tot = [...reasons.values()].reduce((a, b) => a + b, 0), top = [...reasons.entries()].sort((a, b) => b[1] - a[1]);
    const share = tot ? top[0]![1] / tot : 0, ent = tot ? -[...reasons.values()].reduce((a, c) => a + (c / tot) * Math.log2(c / tot), 0) : 0;
    const siteMajor = [...bySite.values()].map(m => { const t = [...m.values()].reduce((a, b) => a + b, 0); return Math.max(...m.values()) / t; }), sm = siteMajor.length ? siteMajor.reduce((a, b) => a + b, 0) / siteMajor.length : 0;
    console.log(`practice ${k}: holders ${hs.length} frames ${JSON.stringify(fr)} distinct reasons ${reasons.size} top-share ${share.toFixed(2)} entropy ${ent.toFixed(2)}b within-site majority ${sm.toFixed(2)} learnt ${JSON.stringify(how)} noReason ${noReason}`);
    for (const [t, n] of top.slice(0, 4)) console.log(`   ${n}x ${t}`);
    if (sample) console.log(`   SAMPLE: ${sample}`);
  }
}


if (process.env.PRACTICE && TRACE.rows) {
  const live = (w as any).people.filter((p: any) => p.diedAt === undefined);
  const rows = TRACE.rows as any[], byP = new Map<string, any[]>(); for (const x of rows) { const a = byP.get(x.p) ?? []; a.push(x); byP.set(x.p, a); }
  const dump: Record<string, Record<string, { frame: string; root: string; site: string }>> = {};
  for (const k of ['tracking', 'returning']) {
    const hs = live.filter((p: any) => p.skills?.includes(k)), info = new Map<string, { text: string; root: string; len: number; frame: string }>();
    for (const p of hs) { const r = reasonOf(w as any, p, k); if (r) info.set(p.id, { text: r.text, root: r.root, len: r.len, frame: r.frame }); }
    dump[k] = Object.fromEntries([...info.entries()].map(([id, i]) => [id, { frame: i.frame, root: i.root, site: (live.find((x: any) => x.id === id) as any)?.siteId }]));
    // roots and chain lengths
    const bySiteRoots = new Map<string, Set<string>>(); for (const p of hs) { const i = info.get(p.id); if (!i) continue; const s = bySiteRoots.get(p.siteId) ?? new Set(); s.add(i.root); bySiteRoots.set(p.siteId, s); }
    const lens = [...info.values()].map(i => i.len), rootN = new Map<string, number>(); for (const i of info.values()) rootN.set(i.root, (rootN.get(i.root) ?? 0) + 1);
    const lc: Record<number, number> = {}; for (const l of lens) lc[l] = (lc[l] ?? 0) + 1;
    console.log(`lines ${k}: holders ${hs.length} roots ${rootN.size} (descendants ${[...rootN.values()].sort((a, b) => b - a).join(',')}) roots/site ${[...bySiteRoots.values()].map(s => s.size).join(',')} chain-length counts ${JSON.stringify(lc)}`);
    // outcomes: hunts by holders of this practice, by reason text and by frame; matched within site x 512 ticks against other holders
    const contrast = (keyOf: (id: string) => string | undefined) => {
      const groups = new Set<string>(); for (const p of hs) { const g = keyOf(p.id); if (g) groups.add(g); }
      const out: string[] = [];
      for (const g of groups) {
        const cells = new Map<string, [number[], number[]]>(); let nIn = 0;
        for (const p of hs) { const gg = keyOf(p.id); if (!gg) continue; for (const x of byP.get(p.id) ?? []) { if (!x[k === 'tracking' ? 'trk' : 'ret']) continue; const c = cells.get(`${x.site}|${Math.floor(x.t / 512)}`) ?? [[], []]; c[gg === g ? 1 : 0].push(x.ok ? 1 : 0); cells.set(`${x.site}|${Math.floor(x.t / 512)}`, c); if (gg === g) nIn++; } }
        let nu = 0, de = 0; for (const [a, b] of cells.values()) if (a.length && b.length) { const wt = a.length * b.length / (a.length + b.length); nu += wt * (b.reduce((s, v) => s + v, 0) / b.length - a.reduce((s, v) => s + v, 0) / a.length); de += wt; }
        out.push(`${g.slice(0, 40)}: hunts ${nIn} adv ${de ? (nu / de * 100).toFixed(1) : 'n/a'}`);
      } return out;
    };
    console.log(`outcome by frame ${k}: ` + contrast(id => info.get(id)?.frame).join(' | '));
    console.log(`outcome by reason ${k}: ` + contrast(id => info.get(id)?.text).join(' | '));
  }
  if (process.env.PFILE) writeFileSync(process.env.PFILE, JSON.stringify(dump));
}
if (process.env.RIVAL) { const live = (w as any).people.filter((p: any) => p.diedAt === undefined), c = (k: string) => live.filter((p: any) => p.skills?.includes(k)).length, both = live.filter((p: any) => p.skills?.includes('tracking') && p.skills?.includes('returning')).length; console.log(`practices: live ${live.length} tracking ${c('tracking')} returning ${c('returning')} both ${both}`); }
if (process.env.SIGN) { const live = (w as any).people.filter((p: any) => p.diedAt === undefined), th = live.filter((p: any) => p.skills?.includes('tracking')); const how: Record<string, number> = {}; for (const p of th) { const h = p.learnt?.tracking?.how ?? '?'; how[h] = (how[h] ?? 0) + 1; } console.log(`tracking: ${th.length} of ${live.length} living hold it`, JSON.stringify(how), 'sites with it:', Object.entries((w as any).eco?.sites ?? {}).filter(([, e]: any) => e.access.some((a: any) => a.kind === 'tracking')).length); }

import { HELD } from '../src/lib/native-desire'; if (process.env.TRAILS || process.env.HELDREP) process.on('exit', () => { const w: any = (globalThis as any).__w; const P = (w?.people ?? []).filter((p: any) => p.pent); const md = w?.mores; const byKind: Record<string, number> = {}; for (const d of md?.deeds ?? []) byKind[d.kind] = (byKind[d.kind] ?? 0) + 1; console.log('HELD ' + JSON.stringify({ deeds: byKind, norms: (md?.norms ?? []).length, normStrength: (md?.norms ?? []).map((n: any) => +n.strength.toFixed(2)).slice(0, 8), guilt: P.length, held: HELD, withPent: P.length, maxPent: P.map((p: any) => p.pent) .slice(0, 5) })); });


if (process.env.NORMS) process.on('exit', () => { const w: any = (globalThis as any).__w; const ns = (w?.mores?.norms ?? []).filter((n: any) => n.kind === 'hoard'); console.log('NORMS ' + JSON.stringify({ stats: NSTATS, hoardNorms: ns.length, strengths: ns.map((n: any) => +n.strength.toFixed(2)), legit: ns.map((n: any) => legitimacy(n)), allKinds: Object.fromEntries([...new Set((w?.mores?.norms ?? []).map((n: any) => n.kind))].map(k => [k, (w.mores.norms).filter((n: any) => n.kind === k).length])) })); });

import { audienceOf } from '../src/lib/native-acclaim';
if (process.env.AUDIENCE || process.env.TRIBUTE) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; const P = w.people.filter((p: any) => p.diedAt === undefined);
  const xs = P.map((p: any) => ({ n: audienceOf(w, p), f: fameNow(w, p), tin: p.tribIn ?? 0, tout: p.tribOut ?? 0, kids: w.people.filter((q: any) => q.parentIds?.includes(p.id)).length, bonds: (w.bonds ?? []).filter((b: any) => b.a === p.id || b.b === p.id).length, sex: p.sex }));
  const fit = (pts: { x: number; y: number }[]) => { const q = pts.filter(t => t.x > 0 && t.y > 0).map(t => ({ x: Math.log(t.x), y: Math.log(t.y) })); if (q.length < 6) return null; const mx = q.reduce((s, t) => s + t.x, 0) / q.length, my = q.reduce((s, t) => s + t.y, 0) / q.length; let nu = 0, de = 0; for (const t of q) { nu += (t.x - mx) * (t.y - my); de += (t.x - mx) ** 2; } return de ? +(nu / de).toFixed(2) : null; };
  const corr = (a: number[], b: number[]) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let nu = 0, da = 0, db = 0; for (let i = 0; i < n; i++) { nu += (a[i]! - ma) * (b[i]! - mb); da += (a[i]! - ma) ** 2; db += (b[i]! - mb) ** 2; } return da && db ? +(nu / Math.sqrt(da * db)).toFixed(2) : null; };
  const top = [...xs].sort((a, b) => b.n - a.n).slice(0, 3).map((x: any) => ({ n: x.n, f: +x.f.toFixed(3), tin: +x.tin.toFixed(2) }));
  console.log('AUD ' + JSON.stringify({ people: P.length, STATS: { acclaims: STATS.acclaims, copied: STATS.copied, tribute: STATS.tribute, tributeSum: +STATS.tributeSum.toFixed(2) }, slopeFameVsAudience: fit(xs.map((x: any) => ({ x: x.n, y: x.f }))), maxAudience: Math.max(0, ...xs.map((x: any) => x.n)), top, corrFameTribIn: corr(xs.map((x: any) => x.f), xs.map((x: any) => x.tin)), corrFameKids: corr(xs.map((x: any) => x.f), xs.map((x: any) => x.kids)), corrFameBonds: corr(xs.map((x: any) => x.f), xs.map((x: any) => x.bonds)), corrAudKids: corr(xs.map((x: any) => x.n), xs.map((x: any) => x.kids)), corrFameTribOut: corr(xs.map((x: any) => x.f), xs.map((x: any) => x.tout)) })); });

if (process.env.REPUTE) process.on('exit', () => { const w: any = (globalThis as any).__w; if (w) console.log('REPUTE ' + JSON.stringify({ stats: RSTATS, ...reputeReport(w) })); });

if (process.env.HYPO) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; const ps = Object.entries(w.mores?.pools ?? {}).map(([k, p]: any) => ({ site: k, stock: +p.stock.toFixed(2), inflow: +p.inflow.toFixed(2), given: +p.given.toFixed(2), taken: +p.taken.toFixed(2), sacked: p.sacked.length }));
  const sk = (w.mores?.deeds ?? []).filter((d: any) => d.kind === 'skim'); const sz = (d: any) => +(d.size ?? 0).toFixed(2);
  const st = sk.map((d: any) => { const a = w.people.find((p: any) => p.id === d.actor); const mates = w.people.filter((p: any) => p.diedAt === undefined && p.siteId === d.siteId); const mean = mates.reduce((t: number, p: any) => t + (p.store ?? 0), 0) / Math.max(1, mates.length); return { size: sz(d), found: d.found, storeNow: +(a?.store ?? 0).toFixed(2), siteMean: +mean.toFixed(2) }; });
  const grp = (f: (p: any) => boolean) => { const g = w.people.filter(f); const kids = (p: any) => w.people.filter((q: any) => q.parentIds?.includes(p.id)).length; const m = (x: (p: any) => number) => +(g.reduce((t: number, p: any) => t + x(p), 0) / Math.max(1, g.length)).toFixed(2); return { n: g.length, store: m((p: any) => p.store ?? 0), kids: m(kids), health: m((p: any) => p.health ?? 1), alive: m((p: any) => (p.diedAt === undefined ? 1 : 0)), tenure: m((p: any) => p.tenure ?? 0), kidsPer1k: +(g.reduce((t: number, p: any) => t + kids(p), 0) / Math.max(1, g.reduce((t: number, p: any) => t + (p.tenure ?? 0), 0)) * 1000).toFixed(2), fame: m((p: any) => p.fame ?? 0), skimmed: m((p: any) => p.skimmed ?? 0) }; };
  const groups = { skimmers: grp((p: any) => (p.skimmed ?? 0) > 0.01), honestStewards: grp((p: any) => (p.stewed ?? 0) > 0 && !((p.skimmed ?? 0) > 0.01)), others: grp((p: any) => !p.stewed) };
  console.log('HYPO ' + JSON.stringify({ groups, stats: HSTATS, pools: ps, skimDeeds: sk.length, foundShare: sk.length ? +(sk.filter((d: any) => d.found).length / sk.length).toFixed(2) : null, stewards: st.slice(0, 8) })); });

import { shapeNow } from '../src/lib/native-shape';
import { raidReport, RSTATS as RDSTATS } from '../src/lib/native-raid';
if (process.env.RAIDREP) process.on('exit', () => { const w: any = (globalThis as any).__w; if (w) console.log('RAID ' + JSON.stringify(raidReport(w))); if (process.env.RAID) console.log('RAIDS ' + JSON.stringify(RDSTATS)); });

if (process.env.SHAPE) process.on('exit', () => console.log('SHAPE ' + JSON.stringify(SHAPE)));

if (process.env.ARBITER) process.on('exit', () => { const { byArbiter, ...r } = ASTATS; const v = Object.values(byArbiter).sort((a, b) => b - a); console.log('ARB ' + JSON.stringify({ ...r, arbiters: v.length, top3Cases: v.slice(0, 3), totalCases: v.reduce((a, b) => a + b, 0) })); });

// TESTIMONY=1: after the run, print what chosen people say (deed accounts, opening, asides). Read-only.
if (process.env.TESTIMONY) {
  const { deedAccounts } = await import('../src/lib/native-deed-testimony');
  const { openingOf } = await import('../src/lib/native-opening');
  const { fameNow } = await import('../src/lib/native-acclaim');
  const { standingOf } = await import('../src/lib/native-power');
  const live = w.people.filter((p: any) => p.diedAt === undefined);
  const seg = (xs: any[]) => (xs ?? []).map((s: any) => s.text).join('');
  const by = (f: (p: any) => number) => [...live].sort((a: any, b: any) => f(b) - f(a));
  const picks: [string, any][] = [];
  const add = (role: string, p: any) => { if (p && !picks.some(x => x[1].id === p.id)) picks.push([role, p]); };
  add('most famed', by((p: any) => fameNow(w, p))[0]);
  add('highest standing', by((p: any) => standingOf(w, p))[0]);
  add('most grudges', by((p: any) => Object.keys(p.grudge ?? {}).length)[0]);
  add('arbiter (most fees)', by((p: any) => p.fees ?? 0)[0]);
  add('steward who skimmed', by((p: any) => p.skimmed ?? 0)[0]);
  add('most deed accounts', by((p: any) => { try { return deedAccounts(w, p).length; } catch { return 0; } })[0]);
  add('poorest store', [...live].sort((a: any, b: any) => (a.store ?? 0) - (b.store ?? 0))[0]);
  const n = Number(process.env.TESTIMONY) > 1 ? Number(process.env.TESTIMONY) : 4;
  for (const [role, p] of picks) {
    console.log(`\n=== ${role}: ${p.name} (${w.sites.find((s: any) => s.id === p.siteId)?.name ?? '?'}; standing ${standingOf(w, p).toFixed(2)}, store ${(p.store ?? 0).toFixed(1)}, fame ${fameNow(w, p).toFixed(2)}, fees ${p.fees ?? 0}, skimmed ${(p.skimmed ?? 0).toFixed?.(1) ?? 0}) ===`);
    try { const o = openingOf(w, p, 0); console.log(`  probe: ${seg(o.probe)}\n  says:  ${seg(o.segments)}`); } catch (e: any) { console.log('  opening failed: ' + e.message); }
    try { for (const a of deedAccounts(w, p).slice(0, n)) console.log(`  [${a.role}] ${a.text}`); } catch (e: any) { console.log('  accounts failed: ' + e.message); }
  }
}

// LEXCOUNT=1: what words do they actually have? Read-only count of held forms by kind of meaning, and of the small words a sentence needs.
if (process.env.LEXCOUNT) {
  const live = w.people.filter((p: any) => p.diedAt === undefined);
  const kind = (k: string) => k.split(':').slice(0, 1)[0]!;
  const byKind = new Map<string, { keys: Set<string>; holders: number; forms: Set<string> }>();
  for (const p of live) for (const [k, v] of Object.entries<any>(p.known)) { const e = byKind.get(kind(k)) ?? byKind.set(kind(k), { keys: new Set(), holders: 0, forms: new Set() }).get(kind(k))!; e.keys.add(k); e.holders++; e.forms.add(v.form.join('|')); }
  console.log(`LEX people ${live.length} unitsInUse ${new Set(live.flatMap((p: any) => Object.values<any>(p.known).flatMap(v => v.form))).size}`);
  for (const [k, e] of [...byKind].sort((a, b) => b[1].holders - a[1].holders).slice(0, 12)) console.log(`  kind ${k}: meanings ${e.keys.size}, holdings ${e.holders}, distinct forms ${e.forms.size}`);
  // per meaning: how many distinct forms among holders (variants), and by site (do sites differ?)
  let multi = 0, siteSplit = 0, n = 0;
  const all = new Set(live.flatMap((p: any) => Object.keys(p.known)));
  for (const k of all) { const fs = new Map<string, Set<string>>(); for (const p of live) { const v = p.known[k]; if (v) (fs.get(p.siteId) ?? fs.set(p.siteId, new Set()).get(p.siteId)!).add(v.form.join('|')); } const flat = new Set([...fs.values()].flatMap(s => [...s])); n++; if (flat.size > 1) multi++; const tops = [...fs.values()].filter(s => s.size === 1).map(s => [...s][0]); if (new Set(tops).size > 1) siteSplit++; }
  console.log(`  meanings ${n}; with >1 form held ${multi}; with different single forms at different sites ${siteSplit}`);
  // the small words a sentence needs: is there any held form keyed to them?
  const NEED = ['self', 'you', 'kin', 'here', 'not', 'before', 'because', 'doer', 'place', 'saw', 'told', 'give', 'take', 'hurt', 'die', 'child', 'water', 'fire', 'eat'];
  const keys = [...all].map(k => k.toLowerCase());
  console.log('  small words with any held form: ' + NEED.map(x => `${x}:${keys.some(k => k === x || k.endsWith(':' + x) || k.includes(':' + x + ':')) ? 'yes' : 'no'}`).join(' '));
  console.log('  sample keys: ' + [...all].slice(0, 12).join(', '));
  const names = live.slice(0, 6).map((p: any) => p.name).join(' / '); console.log('  sample names: ' + names);
  const utt = (w.utterances ?? []); console.log(`  utterances ${utt.length}; orders: ${JSON.stringify(utt.reduce((a: any, u: any) => (a[u.order] = (a[u.order] ?? 0) + 1, a), {}))}; sample: ${JSON.stringify(utt.slice(-2).map((u: any) => ({ form: u.form, order: u.order })))}`);
}

// CLAUSE=1: after the run, each sampled person says a few deeds and customs in her own words and build, with interlinear gloss and a free translation. Read-only.
if (process.env.CLAUSE) {
  const { say, frameOfDeed, frameOfNorm, leanOf } = await import('../src/lib/native-clause');
  const live = w.people.filter((p: any) => p.diedAt === undefined);
  const sites = [...new Set(live.map((p: any) => p.siteId))].slice(0, 4);
  let said = 0, unsaid = 0; const miss = new Map<string, number>();
  for (const p of live) for (const d of (w.mores?.deeds ?? []).filter((d: any) => d.siteId === p.siteId).slice(0, 3)) { const s = say(w, p, frameOfDeed(p, d, w.ticks)); if (s.native) said++; else { unsaid++; for (const m of s.missing) miss.set(m, (miss.get(m) ?? 0) + 1); } }
  console.log(`CLAUSE said ${said} unsaid ${unsaid} missing ${JSON.stringify([...miss])}`);
  { let withReason = 0, withObj = 0, droppedN = 0, ex: any, exObj: any; for (const p of live) for (const d of (w.mores?.deeds ?? []).filter((d: any) => d.siteId === p.siteId)) { const sp = say(w, p, frameOfDeed(p, d, w.ticks)); if (!sp.native) continue; if (sp.tokens.some((t: any) => t.slot === 'because')) { withReason++; ex ??= { p, sp }; } if (sp.tokens.some((t: any) => ['goods', 'mate', 'water', 'food', 'sickness'].includes(t.slot))) { withObj++; exObj ??= { p, sp }; } droppedN += sp.dropped.length; }
    console.log(`CLAUSE2 sayable with object ${withObj}, with reason ${withReason}, words dropped ${droppedN}`); for (const e of [exObj, ex]) if (e) console.log(`  ${e.p.name}: ${e.sp.native}\n    ${e.sp.interlinear}\n    "${e.sp.english}"`); }
  for (const sid of sites) {
    const here = live.filter((p: any) => p.siteId === sid), nm = (w.sites.find((s: any) => s.id === sid) as any)?.name;
    console.log(`\n--- ${sid} (${nm}) ${here.length} people; mean lean ${JSON.stringify(Object.fromEntries(['verb', 'neg', 'evid'].map(a => [a, +(here.reduce((s: number, p: any) => s + (leanOf(w, p) as any)[a], 0) / here.length).toFixed(2)])))}`);
    const deeds = (w.mores?.deeds ?? []).filter((d: any) => d.siteId === sid && d.found).slice(-2), norms = (w.mores?.norms ?? []).filter((n: any) => n.siteId === sid).slice(0, 1);
    for (const p of here.slice(0, 3)) {
      for (const fr of [...deeds.map((d: any) => frameOfDeed(p, d, w.ticks)), ...norms.map((n: any) => frameOfNorm(n))]) { const s = say(w, p, fr); console.log(`${p.name}: ${s.native || '(cannot say: no word for ' + s.missing.join(', ') + ')'}\n    ${s.interlinear}\n    "${s.english}"`); }
    }
  }
}

// CLAUSEROLES=1: chosen people (by what the world made of them) say what they know, in their own words with the English reading. Read-only.
if (process.env.CLAUSEROLES) {
  const { say, frameOfDeed, frameOfNorm } = await import('../src/lib/native-clause');
  const { standingOf } = await import('../src/lib/native-power');
  const live = w.people.filter((p: any) => p.diedAt === undefined), by = (f: (p: any) => number) => [...live].sort((a: any, b: any) => f(b) - f(a));
  const deedsOf = (p: any) => (w.mores?.deeds ?? []).filter((d: any) => d.actor === p.id || d.victims.includes(p.id) || (d.found && d.siteId === p.siteId));
  const picks: [string, any][] = []; const add = (r: string, p: any) => { if (p && !picks.some(x => x[1].id === p.id)) picks.push([r, p]); };
  add('arbiter', by((p: any) => p.judged ?? 0)[0]); add('highest standing', by((p: any) => standingOf(w, p))[0]); add('hurt most often', by((p: any) => (w.mores?.deeds ?? []).filter((d: any) => d.victims.includes(p.id)).length)[0]);
  add('most deeds done', by((p: any) => (w.mores?.deeds ?? []).filter((d: any) => d.actor === p.id).length)[0]); add('steward who skimmed', by((p: any) => p.skimmed ?? 0)[0]); add('youngest', by((p: any) => -(p.bornAt ?? 0))[0]); add('poorest', by((p: any) => -(p.store ?? 0))[0]);
  for (const [role, p] of picks) { console.log(`\n== ${role}: ${p.name} at ${w.sites.find((s: any) => s.id === p.siteId)?.name}`); let n = 0;
    for (const fr of [...deedsOf(p).map((d: any) => frameOfDeed(p, d, w.ticks)), ...(w.mores?.norms ?? []).filter((x: any) => x.siteId === p.siteId).slice(0, 2).map((x: any) => frameOfNorm(x))]) { if (n >= 5) break; const sp = say(w, p, fr); if (!sp.native) continue; n++; console.log(`  ${sp.native}\n    = ${sp.interlinear}\n    “${sp.english}”`); } if (!n) console.log('  (nothing she can say yet)'); }
}

// TELLING=1: why people speak. Per site: what each person has reason to tell (motive-driven), how far two people at one place tell the same things, and whether the same deed is told with different stances.
if (process.env.TELLING) {
  const { tellings, tell, motivesOf } = await import('../src/lib/native-telling');
  const live = w.people.filter((p: any) => p.diedAt === undefined), bySite = new Map<string, any[]>(); for (const p of live) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  const stances: Record<string, number> = {}, jac: number[] = [], stanceByDeed = new Map<string, Set<string>>(), told = new Map<string, number>(), whyHist: Record<string, number> = {}; let speakers = 0, silent = 0, lies = 0;
  for (const [sid, here] of bySite) { if (here.length < 3) continue; const sets: Set<string>[] = [];
    for (const p of here) { const ts = tellings(w, p, 5); if (!ts.length) silent++; else speakers++; sets.push(new Set(ts.map(t => t.deedId ?? t.normId ?? ''))); for (const t of ts) { stances[t.stance] = (stances[t.stance] ?? 0) + 1; whyHist[t.why] = (whyHist[t.why] ?? 0) + 1; const k = t.deedId ?? t.normId ?? ''; (stanceByDeed.get(k) ?? stanceByDeed.set(k, new Set()).get(k)!).add(t.stance); told.set(k, (told.get(k) ?? 0) + 1); if (t.lie) lies++; } }
    for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) { const a = sets[i]!, b = sets[j]!, u = new Set([...a, ...b]); if (u.size) jac.push([...a].filter(x => b.has(x)).length / u.size); } }
  const multi = [...told].filter(([, n]) => n >= 2).map(([k]) => k), split = multi.filter(k => stanceByDeed.get(k)!.size > 1).length, foundAll = (w.mores?.deeds ?? []).filter((d: any) => d.found).length, toldFound = (w.mores?.deeds ?? []).filter((d: any) => d.found && told.has(d.id)).length;
  console.log(`TELLING speakers ${speakers} silent ${silent}; stances ${JSON.stringify(stances)}; reasons ${JSON.stringify(whyHist)}; lies ${lies}`);
  console.log(`TELLING overlap: mean Jaccard of what two people at one place tell ${(jac.reduce((a, b) => a + b, 0) / Math.max(1, jac.length)).toFixed(2)} over ${jac.length} pairs; deeds told by 2+ people ${multi.length}, of which told with different stances ${split}; found deeds told by anyone ${toldFound}/${foundAll}`);
  const site = [...bySite].sort((a, b) => b[1].length - a[1].length)[0]; if (site) { console.log(`\n-- ${site[0]}: ${site[1].length} people`);
    for (const p of site[1].slice(0, 6)) { const m: any = motivesOf(w, p); console.log(`\n${p.name} motives ${Object.entries(m).filter(([, v]: any) => v > 0.15).map(([k, v]: any) => k + ' ' + v.toFixed(2)).join(', ') || 'none strong'}`); for (const t of tellings(w, p, 3)) { const s = tell(w, p, t); console.log(`  [${t.stance}/${t.why}${t.lie ? ' LIE' : ''}] ${s.native}\n      “${s.english}”`); } } }
}

// OUT=1: end-of-run outcome line for on/off comparisons (what talk is meant to change).
if (process.env.OUT) {
  const { shapeNow } = await import('../src/lib/native-shape');
  const live = w.people.filter((p: any) => p.diedAt === undefined), gr = live.flatMap((p: any) => Object.values<number>(p.grudge ?? {})), norms = w.mores?.norms ?? [];
  const sh: any = shapeNow(w), aff = Object.values<number>(w.affinity ?? {});
  const bySite = new Map<string, number>(); for (const n of norms) bySite.set(n.siteId, (bySite.get(n.siteId) ?? 0) + 1);
  console.log('OUT ' + JSON.stringify({ people: live.length, sites: new Set(live.map((p: any) => p.siteId)).size, grudges: gr.length, grudgeMean: +(gr.reduce((a, b) => a + b, 0) / Math.max(1, gr.length)).toFixed(3), grudgeHigh: gr.filter(x => x > 0.3).length, norms: norms.length, normMean: +(norms.reduce((a: number, n: any) => a + n.strength, 0) / Math.max(1, norms.length)).toFixed(3), normsPerSite: [...bySite.values()].sort().join('/'), affMean: +(aff.reduce((a, b) => a + b, 0) / Math.max(1, aff.length)).toFixed(3), top1: sh.top1, gini: sh.giniStanding, dreadMean: +(live.reduce((a: number, p: any) => a + (p.dread ?? 0), 0) / Math.max(1, live.length)).toFixed(3), kinds: JSON.stringify((w.mores?.deeds ?? []).reduce((a: any, d: any) => (a[d.kind] = (a[d.kind] ?? 0) + 1, a), {})), deeds: (w.mores?.deeds ?? []).length, found: (w.mores?.deeds ?? []).filter((d: any) => d.found).length }));
}

// PERSON=1: do people differ in what they want and fear? Read-only spread of lens, wants, pent, expectations and fixations among the living.
if (process.env.PERSON) {
  const { lensOf, LENS_FACETS } = await import('../src/lib/native-inner');
  const { desiresOf, DESIRES } = await import('../src/lib/native-desire');
  const live = w.people.filter((p: any) => p.diedAt === undefined), adults = live.filter((p: any) => (p.bornAt ?? -1e9) < w.ticks - 2048);
  const bySite = new Map<string, any[]>(); for (const p of live) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  const stat = (name: string, f: (p: any) => number) => { const v = live.map(f), m = v.reduce((a: number, b: number) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a: number, b: number) => a + (b - m) ** 2, 0) / v.length);
    let within = 0; for (const [, ps] of bySite) { const vs = ps.map(f), mm = vs.reduce((a: number, b: number) => a + b, 0) / vs.length; within += vs.reduce((a: number, b: number) => a + (b - mm) ** 2, 0); }
    const tot = v.reduce((a: number, b: number) => a + (b - m) ** 2, 0) || 1; return `${name} mean ${m.toFixed(2)} sd ${sd.toFixed(2)} between-sites ${(1 - within / tot).toFixed(2)}`; };
  console.log(`PERSON ${live.length} living, ${bySite.size} sites`);
  console.log(`  sexes ${JSON.stringify(live.reduce((a: any, p: any) => (a[String(p.sex)] = (a[String(p.sex)] ?? 0) + 1, a), {}))}; bonds ${(w.bonds ?? []).length}; adults ${adults.length}`);
  for (const f of LENS_FACETS) console.log('  lens  ' + stat(f, (p: any) => (lensOf(w, p) as any)[f]));
  const wants = new Map<string, any>(); for (const p of live) wants.set(p.id, desiresOf(w, p, bySite.get(p.siteId)!, adults));
  for (const d of DESIRES) console.log('  want  ' + stat(d, (p: any) => wants.get(p.id)[d] ?? 0));
  for (const d of DESIRES) console.log('  pent  ' + stat(d, (p: any) => p.pent?.[d] ?? 0));
  console.log('  fear  ' + stat('expectations held', (p: any) => Object.keys(p.expect ?? {}).length));
  console.log('  fear  ' + stat('firm expectations', (p: any) => Object.values<any>(p.expect ?? {}).filter(e => e.s >= 0.6 && e.n >= 3).length));
  console.log('  fear  ' + stat('breaks (met by surprise)', (p: any) => Object.values<any>(p.expect ?? {}).filter(e => e.miss > 0).length));
  console.log('  self  ' + stat('guilt', (p: any) => p.guilt ?? 0) + '\n  self  ' + stat('resentment', (p: any) => p.resent ?? 0) + '\n  self  ' + stat('grudges held', (p: any) => Object.keys(p.grudge ?? {}).length));
  console.log('  dread ' + stat('dread of death', (p: any) => p.dread ?? 0) + '\n  dread ' + stat('timid', (p: any) => p.timid ?? 0) + '\n  dread ' + stat('death taken in', (p: any) => p.seen ?? 0) + '\n  bent  ' + DESIRES.map((d: string) => stat(d, (p: any) => p.bent?.[d] ?? 1)).join('\n  bent  '));
  { const corr = (a: number[], b: number[]) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (a[i]! - ma) * (b[i]! - mb); va += (a[i]! - ma) ** 2; vb += (b[i]! - mb) ** 2; } return va && vb ? c / Math.sqrt(va * vb) : 0; }; const dr = live.map((p: any) => p.dread ?? 0); console.log(`  dread correlates: store ${corr(dr, live.map((p: any) => p.store ?? 0)).toFixed(2)}, belong ${corr(dr, live.map((p: any) => wants.get(p.id).belong)).toFixed(2)}, goods ${corr(dr, live.map((p: any) => wants.get(p.id).goods)).toFixed(2)}, standing ${corr(dr, live.map((p: any) => wants.get(p.id).standing)).toFixed(2)}, mate/bud ${corr(dr, live.map((p: any) => wants.get(p.id).mate)).toFixed(2)}, deeds done ${corr(dr, live.map((p: any) => (w.mores?.deeds ?? []).filter((d: any) => d.actor === p.id).length)).toFixed(2)}`); }
  const fx = w.fixations ?? []; console.log(`  fixations ${fx.length}: ${fx.slice(0, 6).map((f: any) => f.kind + ':' + f.cue + '@' + f.siteId).join(', ')}; holders per fixation ${fx.map((f: any) => Object.keys(f.holders ?? {}).length).join('/')}`);
  const top = (p: any) => Object.entries(wants.get(p.id)).sort((a: any, b: any) => b[1] - a[1])[0]![0]; const lead = new Map<string, number>(); for (const p of live) lead.set(top(p), (lead.get(top(p)) ?? 0) + 1);
  const keys = new Map<string, number>(); for (const p of live) for (const k of Object.keys(p.expect ?? {})) keys.set(k, (keys.get(k) ?? 0) + 1);
  console.log(`  leading want: ${JSON.stringify([...lead])}; distinct expectation cues ${keys.size}; most shared ${[...keys].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => k + ' x' + n).join(', ')}; held by one person only ${[...keys.values()].filter(n => n === 1).length}`);
}
import { administer as _adm, mix as _mix } from '../src/lib/native-test'; if (process.env.PTEST) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; const rs = _adm(w); console.log('PTEST ' + JSON.stringify(_mix(rs))); const t: Record<string, number> = {}; for (const r of rs) t[r.type] = (t[r.type] ?? 0) + 1; console.log('PTYPES ' + JSON.stringify(Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 12))); });
import { gaps as _gaps } from '../src/lib/native-test'; if (process.env.PTEST) process.on('exit', () => { const w: any = (globalThis as any).__w; if (w) console.log('PGAPS ' + JSON.stringify(_gaps(_adm(w)))); });
if (process.env.DEATHS) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; const dead = w.people.filter((p: any) => p.diedAt !== undefined), by: Record<string, number> = {}, ages: Record<string, number[]> = {}; for (const p of dead) { by[p.cause] = (by[p.cause] ?? 0) + 1; (ages[p.cause] ??= []).push(w.ticks && p.bornAt !== undefined ? (p.diedAt - p.bornAt) : -1); } const live = w.people.filter((p: any) => p.diedAt === undefined), kids = w.people.filter((p: any) => p.bornAt !== undefined).length; console.log('DEATHS ' + JSON.stringify({ total: w.people.length, live: live.length, born: kids, causes: by, meanAge: Object.fromEntries(Object.entries(ages).map(([k, v]) => [k, Math.round(v.reduce((a, b) => a + b, 0) / v.length)])), liveStore: +(live.reduce((s: number, p: any) => s + (p.store ?? 0), 0) / Math.max(1, live.length)).toFixed(2), liveHealth: +(live.reduce((s: number, p: any) => s + (p.health ?? 0), 0) / Math.max(1, live.length)).toFixed(2), sites: Object.keys(w.eco?.sites ?? {}).length }));
  const bySite: Record<string, number[]> = {}; for (const p of live) (bySite[p.siteId] ??= []).push(p.store ?? 0); console.log('DSITES ' + JSON.stringify(Object.fromEntries(Object.entries(bySite).map(([k, v]) => [k, [v.length, +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)]]))) + ' ' + JSON.stringify(Object.fromEntries(Object.entries(w.eco?.sites ?? {}).map(([k, e]: any) => [k, +(e.surface ?? 0).toFixed(2)])))); });
if (process.env.DEATHS) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; console.log('DBONDS ' + JSON.stringify({ bonds: (w.bonds ?? []).length, open: (w.bonds ?? []).filter((b: any) => !b.endedAt).length, sexes: w.people.reduce((m: any, p: any) => { const k = (p.sex ?? '?') + (p.diedAt === undefined ? '+' : '-'); m[k] = (m[k] ?? 0) + 1; return m; }, {}), pairs: (w.bonds ?? []).slice(0, 6).map((b: any) => [b.tick, b.endedAt]), sites: w.sites.map((s: any) => s.id + ':' + w.people.filter((p: any) => p.siteId === s.id && p.diedAt === undefined).length) })); });
if (process.env.DEATHS) process.on('exit', () => console.log('KC ' + JSON.stringify((globalThis as any).__kc ?? {})));
import { leanOf as _lean } from '../src/lib/native-kinship'; if (process.env.DEATHS) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; const sx = (id: string) => w.people.find((p: any) => p.id === id)?.sex; const bs = (w.bonds ?? []).filter((b: any) => sx(b.a) !== 'clone' && sx(b.b) !== 'clone'), same = bs.filter((b: any) => sx(b.a) === sx(b.b)).length, h = [0, 0, 0, 0, 0]; const live = w.people.filter((p: any) => p.sex !== 'clone' && p.diedAt === undefined); for (const p of live) h[Math.min(4, Math.floor(_lean(w, p) * 5))]!++; console.log('DLEAN ' + JSON.stringify({ bonds: bs.length, sameSex: same, liveByLeanFifth: h })); });
if (process.env.DEATHS) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; const open = (w.bonds ?? []).filter((b: any) => !b.endedAt), n: Record<string, number> = {}; for (const b of open) for (const id of [b.a, b.b]) n[id] = (n[id] ?? 0) + 1; const all: Record<string, Set<string>> = {}; for (const b of w.bonds ?? []) for (const [x, y] of [[b.a, b.b], [b.b, b.a]]) (all[x] ??= new Set()).add(y); const kids = w.people.filter((p: any) => p.parentIds?.length === 2); const overlap = kids.filter((k: any) => { const [x, y] = k.parentIds; return !(w.bonds ?? []).some((b: any) => (b.a === x && b.b === y) || (b.a === y && b.b === x)); }).length; console.log('DCHEAT ' + JSON.stringify({ openBonds: open.length, inTwoOpen: Object.values(n).filter(v => v >= 2).length, inOpen: Object.keys(n).length, everMoreThanOnePartner: Object.values(all).filter(s => s.size >= 2).length, everBonded: Object.keys(all).length, twoParentKids: kids.length, kidsOutsideAnyBond: overlap })); });
import { driveOf as _drv } from '../src/lib/native-kinship'; if (process.env.NOVELTY) process.on('exit', () => { const w: any = (globalThis as any).__w; if (!w) return; const m: Record<string, number[]> = {}; for (const p of w.people) if (p.sex === 'male' || p.sex === 'female') (m[p.sex] ??= []).push(_drv(w, p)); const out = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)])); const kids = w.people.filter((p: any) => p.parentIds?.length === 2), bonded = (a: string, b: string) => (w.bonds ?? []).some((x: any) => (x.a === a && x.b === b) || (x.a === b && x.b === a)); console.log('NDRIVE ' + JSON.stringify({ meanDrive: out, twoParentKids: kids.length, outsideBond: kids.filter((k: any) => !bonded(k.parentIds[0], k.parentIds[1])).length })); });

if (process.env.TSPREAD) process.on('exit', () => { const ns: any[] = w.descent.radiation.nodes.filter((q: any) => q.extinctAt === undefined); const o: string[] = []; for (const k of ['harvest','ingestion','mobility','branching','cohesion','sensing','memory','manipulation','flexibility','size']) { const v = ns.map(q => q.traits[k]); const ext = v.filter(x => x < 0.1 || x > 0.9).length; o.push(k + ' mid=' + (100 * (1 - ext / v.length)).toFixed(0) + '% mean=' + (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)); } console.log('TSPREAD n=' + ns.length + ' ' + o.join(' | ')); });
if (process.env.TERRSTAT) process.on('exit', () => { const m: any = _mapOf(w), n = m.w; let flat = 0, steep = 0, mid = 0, land = 0, cl = 0, rv = 0; const lv = new Set<number>(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (m.sea[k]) continue; land++; let d = 0; for (const o of [1, -1, n, -n]) d = Math.max(d, Math.abs(m.height[k] - m.height[k + o])); if (d < 0.004) { flat++; lv.add(Math.round(m.height[k] * 100)); } else if (d > 0.02) steep++; else mid++; if (m.cliff[k]) cl++; if (m.river[k]) rv++; } console.log(`TERRSTAT land=${land} flat=${(100 * flat / land).toFixed(0)}% mid=${(100 * mid / land).toFixed(0)}% steep=${(100 * steep / land).toFixed(0)}% cliff=${cl} river=${rv} flatLevels=${lv.size}`); });
