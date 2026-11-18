// Lossless shrink of a baked world's file: the flora fields are tile-indexed objects that are mostly zeros ({"0":0,"1":0,...}); stored sparse they lose most of their bytes.
// pack() runs only when a snapshot is written, unpack() when one is read; the world in memory is exactly what it was.
type Dense = Record<string, number>;
const SPARSE = '$sparse';
const isDense = (v: unknown): v is Dense => !!v && typeof v === 'object' && !Array.isArray(v) && (SPARSE in (v as object) ? false : true);
const sparse = (d: Dense) => { const v: Dense = {}; let n = 0; for (const k in d) { n++; if (d[k] !== 0) v[k] = d[k]!; } return { [SPARSE]: n, v }; };
const dense = (s: { [SPARSE]: number; v: Dense }) => { const d: Dense = {}; for (let i = 0; i < s[SPARSE]; i++) d[i] = 0; return Object.assign(d, s.v); };
const isSparse = (x: unknown): x is { [SPARSE]: number; v: Dense } => !!x && typeof x === 'object' && SPARSE in (x as object);
const keysOf = (f: Record<string, unknown>) => ['litter', 'ab', 'fruit', 'seed'].filter(k => f[k] && typeof f[k] === 'object');
/** Only objects whose keys are exactly 0..n-1 in order are packed, so unpacking restores the same keys in the same order. */
const sequential = (d: Dense) => { let i = 0; for (const k in d) { if (k !== String(i++)) return false; } return true; };
const mapTiles = (f: Record<string, any>, fn: (d: any) => any, test: (x: any) => boolean) => { for (const k of keysOf(f)) { const f1 = f[k]; if (test(f1)) f[k] = fn(f1); else for (const s in f1) if (test(f1[s])) f1[s] = fn(f1[s]); } };
export function packWorld<T extends { flora?: unknown }>(w: T): T {
  const f = w.flora as Record<string, any> | undefined; if (!f) return w;
  const flora = { ...f }; for (const k of keysOf(flora)) flora[k] = { ...flora[k] };
  mapTiles(flora, sparse, x => isDense(x) && !isSparse(x) && typeof Object.values(x)[0] === 'number' && sequential(x) && Object.keys(x).length > 64);
  return { ...w, flora };
}
export function unpackWorld<T extends { flora?: unknown }>(w: T): T {
  const f = w.flora as Record<string, any> | undefined; if (!f) return w;
  mapTiles(f, dense, isSparse); return w;
}
