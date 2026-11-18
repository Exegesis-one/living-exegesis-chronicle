/** A world is about 80 MB of JSON. Handed over whole, the page spends a second or more (several on a phone) parsing or copying it in one step, during which no control answers.
 *  So the worker cuts it into small pieces (about 100 KB each), the page receives and parses one piece per message, and the world is put back together between them. */
export type Chunk = { path: (string | number)[]; kind: 'obj' | 'arr' | 'val' | 'slice' | 'merge'; json?: string; start?: number };
const LIMIT = 120_000;
/** A rough size that stops counting once it passes LIMIT, so a big subtree is never serialized just to learn it is big (it used to be written out again at every level it was cut). */
const over = (x: unknown): boolean => {
  let n = 0;
  const walk = (v: unknown): boolean => {
    if (n > LIMIT) return true;
    if (typeof v === 'string') { n += v.length + 2; return n > LIMIT; }
    if (v === null || typeof v !== 'object') { n += 6; return false; }
    if (Array.isArray(v)) { for (const e of v) if (walk(e)) return true; return false; }
    for (const k in v as Record<string, unknown>) { n += k.length + 4; if (walk((v as Record<string, unknown>)[k])) return true; }
    return n > LIMIT;
  };
  return walk(x);
};

export function* chunkWorld(v: unknown, path: (string | number)[] = []): Generator<Chunk> {
  if (Array.isArray(v)) {
    yield { path, kind: 'arr' };
    let batch: string[] = [], size = 0, start = 0;
    const flush = (): Chunk | undefined => { if (!batch.length) return undefined; const c: Chunk = { path, kind: 'slice', start, json: `[${batch.join(',')}]` }; start += batch.length; batch = []; size = 0; return c; };
    for (let i = 0; i < v.length; i++) {
      const e = v[i];
      if (e !== null && typeof e === 'object' && over(e)) { const c = flush(); if (c) yield c; yield* chunkWorld(e, [...path, i]); start = i + 1; continue; }
      const j = JSON.stringify(e) ?? 'null';
      batch.push(j); size += j.length; if (size > LIMIT) { const c = flush(); if (c) yield c; }
    }
    const c = flush(); if (c) yield c; return;
  }
  if (v && typeof v === 'object') {
    yield { path, kind: 'obj' };
    // Small neighbours travel together as one merged piece; only an entry too big for a piece is cut further.
    let batch: string[] = [], size = 0;
    const flush = (): Chunk | undefined => { if (!batch.length) return undefined; const c: Chunk = { path, kind: 'merge', json: `{${batch.join(',')}}` }; batch = []; size = 0; return c; };
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (x === undefined) continue;
      if (x !== null && typeof x === 'object' && over(x)) { const c = flush(); if (c) yield c; yield* chunkWorld(x, [...path, k]); continue; }
      const j = JSON.stringify(x);
      const e = `${JSON.stringify(k)}:${j}`; batch.push(e); size += e.length; if (size > LIMIT) { const c = flush(); if (c) yield c; }
    }
    const c = flush(); if (c) yield c; return;
  }
  yield { path, kind: 'val', json: JSON.stringify(v) ?? 'null' };
}

export class WorldBuilder {
  private root: unknown;
  private at(path: (string | number)[]): Record<string | number, unknown> { let cur = this.root as Record<string | number, unknown>; for (const k of path) cur = cur[k] as Record<string | number, unknown>; return cur; }
  add(c: Chunk) {
    if (c.kind === 'obj' || c.kind === 'arr') { const make = c.kind === 'obj' ? {} : []; if (!c.path.length) this.root = make; else this.at(c.path.slice(0, -1))[c.path[c.path.length - 1]!] = make; return; }
    if (c.kind === 'val') { const x = JSON.parse(c.json ?? 'null'); if (!c.path.length) this.root = x; else this.at(c.path.slice(0, -1))[c.path[c.path.length - 1]!] = x; return; }
    if (c.kind === 'merge') { Object.assign(this.at(c.path), JSON.parse(c.json ?? '{}')); return; }
    const arr = this.at(c.path) as unknown as unknown[], items = JSON.parse(c.json ?? '[]') as unknown[], s = c.start ?? arr.length;
    for (let i = 0; i < items.length; i++) arr[s + i] = items[i];
  }
  result<T>(): T { return this.root as T; }
}
