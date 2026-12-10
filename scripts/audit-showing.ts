// Run the showing game forward on a baked world and report. bun scripts/audit-showing.ts <seed> [steps]. Read-only on disk.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { unpackWorld } from '../src/lib/world-pack';
import { growNativeCivilization } from '../src/lib/native-civilization';
import { SHOWING, SHSTATS } from '../src/lib/native-showing';
import { ENCOUNTERS } from '../src/lib/native-encounters';
import { SLOTS } from '../src/lib/native-slots';
import { TALK, TSTATS } from '../src/lib/native-talk';
import { TOLD } from '../src/lib/native-told';
import { LIVED } from '../src/lib/native-encounters';
import { MORT, MSTATS } from '../src/lib/native-mortality';
import { WATCH, WSTATS } from '../src/lib/native-vigilance';
import { FORAGE } from '../src/lib/native-foraging';
import { DEEDS } from '../src/lib/native-deeds';
const seed = +(process.argv[2] ?? 26), steps = +(process.argv[3] ?? 4), start: any = unpackWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString()));
import { TECH, TSTATS as TTSTATS } from '../src/lib/native-technique';
import { USES } from '../src/lib/native-uses';
import { STALK, SSTATS } from '../src/lib/native-stalking';
import { JOY, JSTATS } from '../src/lib/native-joy';
import { FILM } from '../src/lib/native-film';
import { MIND } from '../src/lib/native-mind';
import { disposition } from '../src/lib/native-temperament';
SHOWING.on = true; if (process.env.REAL) FORAGE.real = true; if (process.env.WATCH) WATCH.on = true; if (process.env.MORT) MORT.on = true; if (process.env.ING) WATCH.ING = +process.env.ING; if (process.env.TECH) { TECH.on = true; USES.on = true; } if (process.env.STALK) STALK.on = true; if (process.env.JOY) { JOY.on = true; FILM.on = true; MIND.on = true; } if (process.env.FILMONLY) { FILM.on = true; MIND.on = true; } if (process.env.CARE) MORT.CARE = true; if (process.env.CARECOST !== undefined) MORT.CARECOST = +process.env.CARECOST; if (process.env.NOKIN) { MORT.KIN = 0; MORT.SENTRY = 0; } if (process.env.OPEN) { SHOWING.OPEN = true; } ENCOUNTERS.on = true; SLOTS.on = true; if (process.env.TALK) { DEEDS.on = true; TALK.on = true; TOLD.on = true; LIVED.on = true; }
let w: any = start;
const alive = () => w.people.filter((p: any) => p.diedAt === undefined);
const t0 = Date.now(); let ok = 0;
function progress(i: number) {
  const al = alive(), acts = new Map<string, Map<string, number>>();
  for (const p of al) for (const [k, v] of Object.entries<any>(p.verbs ?? {})) { const m = acts.get(k) ?? acts.set(k, new Map()).get(k)!; const f = v.form.join(' '); m.set(f, (m.get(f) ?? 0) + 1); }
  const top = [...acts].map(([k, m]) => { const t = [...m.values()].reduce((a, b) => a + b, 0), mx = Math.max(...m.values()); return `${k.replace(/^(act|ev):/, '')}:${m.size}w/${t}h/${(100 * mx / t) | 0}%`; }).join(' '), vp = al.reduce((n: number, p: any) => n + Object.keys(p.verbs ?? {}).length, 0) / Math.max(1, al.length);
  const slots = al.reduce((n: number, p: any) => n + Object.keys(p.slots ?? {}).length, 0) / Math.max(1, al.length), nouns = al.reduce((n: number, p: any) => n + Object.keys(p.known ?? {}).length, 0) / Math.max(1, al.length);
  console.log(`step ${i} tick ${w.ticks} gen~${(w.ticks / 1000) | 0} people ${al.length} verbs/p ${vp.toFixed(1)} acts ${acts.size} slots/p ${slots.toFixed(1)} known/p ${nouns.toFixed(1)} | ${top} | learned ${SHSTATS.learned} conformed ${SHSTATS.conformed} coined ${SHSTATS.coined} play ${SHSTATS.play} fashion ${SHSTATS.fashion} talks ${TSTATS.talks} understood ${TSTATS.understood + TSTATS.partial}/${TSTATS.talks}`);
}
for (let i = 0; i < steps; i++) { try { const n = growNativeCivilization(w, 512, false); if (n === w) break; w = n; ok++; } catch (e: any) { console.log('step error', e.message.slice(0, 160)); break; } if (i % +(process.env.EVERY ?? 1e9) === 0) progress(i); if (Date.now() - t0 > +(process.env.LIMIT ?? 240000)) break; }
const enc = (w.encounters ?? []).length, verbs = alive().filter((p: any) => p.verbs && Object.keys(p.verbs).length).length, guess = alive().reduce((n: number, p: any) => n + Object.keys(p.guess ?? {}).length, 0);
console.log(`seed ${seed}: steps ${ok}, ticks ${w.ticks}, people ${alive().length}, encounters ${enc}, people with verbs ${verbs}, open guesses ${guess}, ${((Date.now() - t0) / 1000) | 0}s`);
console.log('SHSTATS', JSON.stringify({ ...SHSTATS, log: undefined }));
const words = new Map<string, Set<string>>(); for (const p of alive()) for (const [k, v] of Object.entries<any>(p.verbs ?? {})) (words.get(k) ?? words.set(k, new Set()).get(k)!).add(v.form.join(' '));
for (const [k, s] of words) console.log('verb', k, 'forms in use', s.size, [...s].slice(0, 6).join(' | '));
for (const l of SHSTATS.log.slice(0, 12)) console.log(JSON.stringify(l));
import { showOpening } from '../src/lib/native-showing';
console.log('--- what the player meets');
for (const p of alive().slice(0, 12)) { const o = showOpening(w, p); if (o) console.log(o.segments[0]!.text); }
if (process.env.DEBUG) { const c: Record<string, number> = {}; for (const g of w.sightings ?? []) c[g.k] = (c[g.k] ?? 0) + 1; console.log('sightings by kind', JSON.stringify(c)); const v: Record<string, number> = {}; for (const p of alive()) for (const k of Object.keys(p.verbs ?? {})) v[k] = (v[k] ?? 0) + 1; console.log('verbs held by key', JSON.stringify(v)); }

if (process.env.TECH) { const live = w.people.filter((p: any) => p.diedAt === undefined && p.watch), dev = (p: any) => Object.values<any>(p.learnt ?? {}).filter(l => l.how === 'devised').length, vs = w.people.filter((p: any) => p.watch && p.bornAt !== undefined && w.ticks - p.bornAt > 500); const m = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); const med = vs.map((p: any) => p.watch.v).sort((a: number, b: number) => a - b)[Math.floor(vs.length / 2)] ?? 0; console.log('INVENT techniques devised', TTSTATS.devised, 'refined', TTSTATS.refined, 'copied', TTSTATS.copied, 'uses found', (w.uses ?? []).length, 'devised skills per adult: watchful', m(vs.filter((p: any) => p.watch.v >= med).map(dev)).toFixed(2), 'less watchful', m(vs.filter((p: any) => p.watch.v < med).map(dev)).toFixed(2), 'adults', vs.length, 'median vigilance', med.toFixed(2)); }
if (process.env.STALK) console.log('SSTATS', JSON.stringify(SSTATS));
if (process.env.JOY) { const ps = w.people.filter((p: any) => p.joy), mean = (a: number[]) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN, sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); }, corr = (a: number[], b: number[]) => { const ma = mean(a), mb = mean(b); let n = 0, da = 0, db = 0; for (let i = 0; i < a.length; i++) { n += (a[i]! - ma) * (b[i]! - mb); da += (a[i]! - ma) ** 2; db += (b[i]! - mb) ** 2; } return n / Math.sqrt(da * db || 1); };
  console.log('JSTATS', JSON.stringify(JSTATS), 'people with taste', ps.length, 'turned by maim/neardeath', ps.filter((p: any) => p.joy.turned?.maim !== undefined || p.joy.turned?.neardeath !== undefined).length, 'with births', ps.filter((p: any) => p.joy.births).length);
  for (const act of ['rush', 'creep', 'ambush', 'gather', 'huddle', 'carry', 'burrow']) { const xs = ps.filter((p: any) => p.joy.t[act] !== undefined), t = xs.map((p: any) => p.joy.t[act] as number), mo = xs.map((p: any) => disposition(p, 'mobility')); if (xs.length > 2) console.log('taste', act, 'n', xs.length, 'mean', mean(t).toFixed(2), 'sd', sd(t).toFixed(2), 'corr(mobility,taste)', corr(mo, t).toFixed(2), 'like>0.2', t.filter(x => x > 0.2).length, 'dislike<-0.2', t.filter(x => x < -0.2).length); }
  const risk = (c: Record<string, number> | undefined) => { const r = (c?.rush ?? 0) + (c?.creep ?? 0) + (c?.ambush ?? 0); return r; }; const mo = ps.filter((p: any) => p.joy.births && p.joy.after && risk(p.joy.n) - risk(p.joy.after) >= 5 && risk(p.joy.after) >= 5);
  const share = (c: Record<string, number> | undefined) => (c?.rush ?? 0) / Math.max(1, risk(c)); console.log('mothers/fathers with 5+ hunts before and after first birth', mo.length, 'share of hunts rushed before', mean(mo.map((p: any) => { const b: Record<string, number> = {}; for (const k of ['rush', 'creep', 'ambush']) b[k] = (p.joy.n[k] ?? 0) - (p.joy.after[k] ?? 0); return share(b); })).toFixed(2), 'after', mean(mo.map((p: any) => share(p.joy.after))).toFixed(2));
  const tolp = ps.filter((p: any) => Object.values<number>(p.joy.tol).some(x => x > 0.5)), by: Record<string, number> = {}; for (const p of tolp) for (const [k, x] of Object.entries<number>(p.joy.tol)) if (x > 0.5) by[k] = (by[k] ?? 0) + 1; const cr = ps.filter((p: any) => p.joy.craved), nocr = ps.filter((p: any) => !p.joy.craved); console.log('went without a worn act (withdrawal):', cr.length, 'of', ps.length, 'steps craving', cr.reduce((n: number, p: any) => n + p.joy.craved, 0), 'mean load craving', mean(cr.map((p: any) => p.load ?? 0)).toFixed(2), 'others', mean(nocr.map((p: any) => p.load ?? 0)).toFixed(2)); console.log('worn past 0.5 (tolerance):', tolp.length, 'of', ps.length, JSON.stringify(by), 'mean load of those', mean(tolp.map((p: any) => p.load ?? 0)).toFixed(2), 'others', mean(ps.filter((p: any) => !tolp.includes(p)).map((p: any) => p.load ?? 0)).toFixed(2)); }
if (process.env.WATCH || process.env.REAL) { const al = alive(), dead = w.people.filter((p: any) => p.diedAt !== undefined), by: Record<string, number> = {}; for (const p of dead) by[p.cause ?? '?'] = (by[p.cause ?? '?'] ?? 0) + 1; console.log('WSTATS', JSON.stringify(WSTATS)); console.log('hurts', w.eco.stats.hurts, 'deaths by cause', JSON.stringify(by), 'alive', al.length, 'mean vigilance', (al.reduce((n: number, p: any) => n + (p.watch?.v ?? 0), 0) / Math.max(1, al.length)).toFixed(2)); const hab: Record<string, number> = {}; for (const p of al) for (const [h, q] of Object.entries<number>(p.watch?.q ?? {})) if (q > 0.5) hab[h] = (hab[h] ?? 0) + 1; console.log('people holding habit (q>0.5)', JSON.stringify(hab)); }

if (process.env.MORT || process.env.REAL) { const born = w.people.filter((p: any) => p.bornAt !== undefined), under = born.filter((p: any) => p.diedAt !== undefined && p.diedAt - p.bornAt < 500).length, reached = born.filter((p: any) => p.diedAt !== undefined || w.ticks - p.bornAt >= 500), ad = w.people.filter((p: any) => p.diedAt !== undefined && (p.bornAt === undefined || p.diedAt - p.bornAt >= 500)), by: Record<string, number> = {}; for (const p of ad) by[p.cause ?? '?'] = (by[p.cause ?? '?'] ?? 0) + 1; const kid = born.filter((p: any) => p.diedAt !== undefined && p.diedAt - p.bornAt < 500); const infant = born.filter((p: any) => p.diedAt !== undefined && p.diedAt - p.bornAt < 33).length; console.log('MORT', JSON.stringify({ ...MSTATS, careUsed: undefined }), 'care', JSON.stringify(MSTATS.careUsed), 'copiedCare', MSTATS.copiedCare, `born ${born.length}, died under 15y ${under} (${(100 * under / Math.max(1, reached.length)).toFixed(0)}% of those who reached 15 or died), under 1y ${infant}`, 'adult deaths by cause', JSON.stringify(by)); }
