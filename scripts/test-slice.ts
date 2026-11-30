// bun scripts/test-slice.ts seed [people] -- the acceptance test for the talk pack (play-pack.ts, talk: true): what a person says from it must equal what she says from the full world.
import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib';
import '../src/lib/native-civilization';
import { unpackWorld } from '../src/lib/world-pack';
import { playWorld } from '../src/lib/play-pack';
import { openingOf } from '../src/lib/native-opening';
import { questionsFor, answerAbout } from '../src/lib/native-inquiry';
const dir = process.env.WD ?? 'public/worlds', s = process.argv[2]!, n = Number(process.argv[3] ?? 12);
const full = unpackWorld(JSON.parse(gunzipSync(readFileSync(`${dir}/seed-${s}.world`)).toString())) as any;
const lite = unpackWorld(JSON.parse(JSON.stringify(process.env.SELF ? full : playWorld(full, { talk: true })))) as any; // an independent copy (SELF=1 compares the full world with a copy of itself: the determinism check)
// Bisect: ADD=ontology,inscribed puts those parts of the full world back; DEAD=1 gives the dead their whole record; DESCENT=1 gives the full descent.
for (const k of (process.env.ADD ?? '').split(',').filter(Boolean)) lite[k] = JSON.parse(JSON.stringify(full[k]));
if (process.env.DEAD) for (const p of lite.people) if (p.diedAt !== undefined) Object.assign(p, JSON.parse(JSON.stringify(full.people.find((q: any) => q.id === p.id))));
for (const k of (process.env.DESC ?? '').split(',').filter(Boolean)) lite.descent[k] = JSON.parse(JSON.stringify(full.descent[k]));
for (const k of (process.env.DEADF ?? '').split(',').filter(Boolean)) for (const p of lite.people) if (p.diedAt !== undefined) { const o = full.people.find((q: any) => q.id === p.id); if (o[k] !== undefined) p[k] = JSON.parse(JSON.stringify(o[k])); }
if (process.env.DESCENT) lite.descent = JSON.parse(JSON.stringify(full.descent));
const said = (w: any, p: any) => { const out: string[] = []; try { out.push(JSON.stringify(openingOf(w, p, 0).segments?.map((x: any) => x.text))); } catch (e) { out.push('ERR opening ' + (e as Error).message); }
  const refs = [`place:${p.siteId}`, ...w.people.filter((o: any) => o.siteId === p.siteId && o.id !== p.id && o.diedAt === undefined).slice(0, 4).map((o: any) => `person:${o.id}`), ...Object.keys(p.ledger ?? {}).filter(k => k.startsWith('life:')).slice(0, 4)];
  for (const ref of refs) { try { for (const q of questionsFor(w, p, ref)) { const r: any = answerAbout(w, p, ref, q.id); out.push(`${ref}|${q.id}|${r?.text}`); } } catch (e) { out.push(`ERR ${ref} ${(e as Error).message}`); } } return out; };
const ids = full.people.filter((p: any) => p.diedAt === undefined && !/@/.test(p.name)).slice(0, n).map((p: any) => p.id);
let bad = 0, lines = 0, errs = 0; const why: Record<string, number> = {};
for (const id of ids) {
  const fp = full.people.find((p: any) => p.id === id), lp = lite.people.find((p: any) => p.id === id);
  const a = said(full, fp); const b = said(lite, lp);
  lines += a.length; errs += b.filter(x => x.startsWith('ERR')).length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { bad++; const k = (a[i] ?? b[i] ?? '').split('|').slice(0, 2).join('|').replace(/[0-9]+/g, 'N').slice(0, 40); why[k] = (why[k] ?? 0) + 1; if (bad <= 3) console.log('DIFF\n  full :', (a[i] ?? '').slice(0, 220), '\n  slice:', (b[i] ?? '').slice(0, 220)); }
}
console.log(`${ids.length} people, ${lines} lines compared, ${bad} differ, ${errs} errors in the slice run`); console.log(JSON.stringify(why).slice(0, 400));
