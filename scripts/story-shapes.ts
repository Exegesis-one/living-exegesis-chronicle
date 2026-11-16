// bun scripts/story-shapes.ts <dir of .txt files> [out.json]  — reads each text and writes its story shape.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { shapeOf } from '../src/lib/story-shapes';
const dir = process.argv[2]!, out: Record<string, unknown> = {};
for (const f of readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) out[f.replace(/\.txt$/, '')] = shapeOf(readFileSync(`${dir}/${f}`, "utf8"), Number(process.env.SIZE ?? 5), Number(process.env.SPAN ?? 6));
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out, null, 1)); else console.log(JSON.stringify(out));
