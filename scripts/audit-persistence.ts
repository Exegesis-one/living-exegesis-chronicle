// bun scripts/audit-persistence.ts [seed ...] -- the lifespan gap split in three: is anything kept (keeps), does telling outlast the teller (codex held by the living after its author died), and is it revised (a text descended from an earlier one, taken up more than its parent).
import { readFileSync, readdirSync } from 'fs'; import { gunzipSync } from 'zlib';
import { unpackWorld } from '../src/lib/world-pack';
const dir = process.env.WD ?? 'public/worlds', given = process.argv.slice(2).map(Number).filter(Boolean);
const seeds = given.length ? given : readdirSync(dir).map(f => /^seed-(\d+)\.world$/.exec(f)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);
console.log('seed        ticks  keeps laws  texts  outlive  descend  depth  taken-up  skillRev  rules');
const rows: number[][] = [];
for (const s of seeds) {
  const w = unpackWorld(JSON.parse(gunzipSync(readFileSync(`${dir}/seed-${s}.world`)).toString())) as any, cx: any[] = w.codex ?? [], byId = new Map(cx.map(t => [t.id, t]));
  const dead = new Set(w.people.filter((p: any) => p.diedAt !== undefined).map((p: any) => p.id)), held = new Set<string>(); for (const p of w.people) if (p.diedAt === undefined) for (const t of p.texts ?? []) held.add(t);
  const outlive = cx.filter(t => dead.has(t.author) && held.has(t.id)).length / Math.max(1, cx.filter(t => dead.has(t.author)).length);
  const kids = cx.filter(t => t.parentId && byId.has(t.parentId)), descend = kids.length / Math.max(1, cx.length);
  const depth = (t: any) => { let d = 0, x = t; while (x?.parentId && byId.has(x.parentId) && d < 50) { x = byId.get(x.parentId); d++; } return d; };
  const takenUp = kids.filter(t => t.performed > byId.get(t.parentId).performed).length / Math.max(1, kids.length);
  const sk = cx.filter(t => t.skill), skRev = sk.filter(t => t.parentId).length / Math.max(1, sk.length);
  const row = [w.ticks, (w.keeps ?? []).length, (w.keeps ?? []).filter((k: any) => k.rule).length, cx.length, outlive, descend, Math.max(0, ...cx.map(depth)), takenUp, skRev, (w.rules ?? []).length]; rows.push(row);
  console.log(String(s).padEnd(11), row.map((v, i) => (i >= 4 && i !== 6 && i !== 9 ? v.toFixed(2) : String(v)).padEnd(i === 0 ? 7 : 9)).join(''));
}
