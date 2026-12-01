// Which kinds of record the world holds are voiced by any speech module and which are silent. Run: bun run scripts/voice-audit.ts [pack]. Heuristic (name appears in a speech module); a SILENT row is a gap to wire.
import { readFileSync, readdirSync } from 'fs'; import { gunzipSync } from 'zlib';
const raw = readFileSync(process.argv[2] ?? 'public/worlds/seed-34.play'); let d: any; try { d = JSON.parse(gunzipSync(raw).toString()); } catch { d = JSON.parse(raw.toString()); }
const w = d.world ?? d;
const voice = readdirSync('src/lib').filter(f => /^(native-(lived-speech|pursuit|biography|heritage|knots|opening|\w+-testimony|deed-testimony|voice|musing|story|taste|motive|kinship))\.ts$/.test(f)).map(f => readFileSync('src/lib/' + f, 'utf8')).join('\n');
const used = (k: string) => new RegExp(`[.?!]${k}\\b|'${k}'|\\b${k}:`).test(voice);
const rows: string[] = [];
const size = (v: any) => Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : v === undefined ? 0 : 1;
for (const k of Object.keys(w)) { if (['version','descent','lite','talkable','format','sites','people'].includes(k)) continue; rows.push(`${used(k) ? 'VOICED ' : 'SILENT '} w.${k} (${size(w[k])})`); }
const lk: any = {}; for (const e of w.lifeEvents ?? []) lk[e.kind] = (lk[e.kind] || 0) + 1;
for (const k in lk) rows.push(`${new RegExp(`'${k}'`).test(voice) ? 'VOICED ' : 'SILENT '} lifeEvent.${k} (${lk[k]})`);
const dk: any = {}; for (const e of w.mores.deeds) dk[e.kind] = (dk[e.kind] || 0) + 1; for (const k in dk) rows.push(`${new RegExp(`\\b${k}\\b`).test(voice) ? 'VOICED ' : 'SILENT '} deed.${k} (${dk[k]})`);
const p = w.people.find((x: any) => x.diedAt === undefined);
for (const k of Object.keys(p)) rows.push(`${used(k) ? 'VOICED ' : 'SILENT '} person.${k} (${size(p[k])})`);
console.log(rows.sort().join('\n'));
