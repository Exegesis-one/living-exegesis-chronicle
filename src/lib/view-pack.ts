// A baked view pack: the whole-world watershed (the costly part of every crop), saved once per world by scripts/bake-view.ts so the browser never builds it.
// Layout: 4-byte header length, JSON header, then the arrays in the order named by the header. Pure bytes, no canvas.
import type { Territory } from './native-territory';
const F32 = ['height', 'water'] as const, U8 = ['sea', 'river', 'cliff', 'cover', 'strata'] as const;
export function packView(t: Territory): Uint8Array {
  const N = t.n * t.n, head = JSON.stringify({ n: t.n, span: t.span, S: t.S, x0: t.x0, y0: t.y0, seaLevel: t.seaLevel, covers: t.covers, layers: t.layers ?? [] }), hb = new TextEncoder().encode(head);
  const pad = (4 + hb.length) % 4 ? 4 - (4 + hb.length) % 4 : 0, off = 4 + hb.length + pad, out = new Uint8Array(off + N * (4 * F32.length + U8.length)), dv = new DataView(out.buffer);
  dv.setUint32(0, hb.length + pad, true); out.set(hb, 4); out.fill(32, 4 + hb.length, 4 + hb.length + pad);
  let at = off; for (const k of F32) { out.set(new Uint8Array((t[k] as Float32Array).buffer, 0, N * 4), at); at += N * 4; }
  for (const k of U8) { out.set((t[k] ?? new Uint8Array(N)) as Uint8Array, at); at += N; }
  return out;
}
export function unpackView(buf: Uint8Array): Territory {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), hl = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + hl)).trim()) as { n: number; span: number; S: number; x0: number; y0: number; seaLevel: number; covers: string[]; layers: string[] };
  const N = h.n * h.n; let at = 4 + hl; const f = (): Float32Array => { const a = new Float32Array(N); new Uint8Array(a.buffer).set(buf.subarray(at, at + N * 4)); at += N * 4; return a; }, u = (): Uint8Array => { const a = buf.slice(at, at + N); at += N; return a; };
  const height = f(), water = f(), sea = u(), river = u(), cliff = u(), cover = u(), strata = u();
  return { n: h.n, span: h.span, S: h.S, x0: h.x0, y0: h.y0, seaLevel: h.seaLevel, height, sea, river, cliff, cover, covers: h.covers, water, strata, layers: h.layers };
}
