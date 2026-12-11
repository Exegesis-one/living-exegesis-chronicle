// Checkpoint and resume of a native world in line-delimited JSON, so no single string nears the engine's size limit and a killed run loses one chunk.
// One line per top-level field; long arrays are split in parts of 400. The file is written to `<path>.tmp` and renamed, so a kill mid-write leaves the last good checkpoint.
import { openSync, writeSync, closeSync, renameSync, readFileSync, existsSync } from 'node:fs';
const rep = (_: string, v: any) => (ArrayBuffer.isView(v) && !(v instanceof DataView) ? { __typed: (v as any).constructor.name, d: Array.from(v as any) } : v);
const rev = (_: string, v: any) => (v && typeof v === 'object' && v.__typed ? new (globalThis as any)[v.__typed](v.d) : v);
export function saveCheckpoint(path: string, w: any, meta: Record<string, unknown>) {
  const fd = openSync(`${path}.tmp`, 'w'); const put = (o: unknown) => writeSync(fd, JSON.stringify(o, rep) + '\n');
  put({ meta });
  for (const k of Object.keys(w)) { const v = w[k]; if (Array.isArray(v) && v.length > 400) { put({ k, n: v.length }); for (let i = 0; i < v.length; i += 400) put({ k, a: v.slice(i, i + 400) }); } else put({ k, v }); }
  closeSync(fd); renameSync(`${path}.tmp`, path);
}
export function loadCheckpoint(path: string): { w: any; meta: Record<string, any> } | undefined {
  if (!existsSync(path)) return undefined; const w: any = {}; let meta: any = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) { if (!line) continue; const o = JSON.parse(line, rev); if (o.meta) meta = o.meta; else if (o.n !== undefined) w[o.k] = []; else if (o.a) w[o.k].push(...o.a); else if ('v' in o) w[o.k] = o.v; }
  return { w, meta };
}
/** What JSON cannot carry, found by walking the world: Maps, Sets, non-finite numbers, typed arrays, class instances, and where the first of each sits. */
export function lossy(w: any) { const seen = new Set<any>(), out: Record<string, { n: number; at: string }> = {}; const hit = (k: string, at: string) => { (out[k] ??= { n: 0, at }).n++; };
  const walk = (v: any, at: string, d: number) => { if (v === null || d > 12) return; if (typeof v === 'number') { if (!Number.isFinite(v)) hit('nonfinite', at); return; } if (typeof v === 'undefined') { return; } if (typeof v !== 'object') return; if (seen.has(v)) { hit('shared-ref', at); return; } seen.add(v);
    if (v instanceof Map) { hit('Map', at); return; } if (v instanceof Set) { hit('Set', at); return; } if (ArrayBuffer.isView(v)) { hit('typed', at); return; } if (v instanceof Date) { hit('Date', at); return; }
    const proto = Object.getPrototypeOf(v); if (proto !== Object.prototype && proto !== Array.prototype && proto !== null) hit('instance:' + proto.constructor?.name, at);
    if (Array.isArray(v)) { for (let i = 0; i < Math.min(v.length, 60); i++) walk(v[i], at + '[]', d + 1); return; } for (const k of Object.keys(v).slice(0, 80)) walk(v[k], at + '.' + k, d + 1); };
  for (const k of Object.keys(w)) walk(w[k], k, 0); return out; }
export const roundTrip = (w: any) => JSON.parse(JSON.stringify(w, rep), rev);
