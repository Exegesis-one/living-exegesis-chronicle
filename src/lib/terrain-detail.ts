// The fine ground: the same world's tile map generated at a finer size (native-map.ts mapOf(w, size)) — the same geology, cells and climate, worn by the same
// erosion — so rivers, valleys and ridges have their real shapes. It is a derived view saved beside the world (scripts/bake-detail.ts); the simulation keeps its own
// coarser map, and a place at tile (tx, ty) there stands at (tx, ty) * scale in this one.
import type { TexMap } from './terrain-texture';
/** `ox, oy` is where this piece starts in the whole fine map (0, 0 for the whole), `gw, gh` the whole map's size. */
export interface Detail extends TexMap { scale: number; layers: string[]; strata: number[]; rain: number[]; ox: number; oy: number; gw: number; gh: number }
const HMAX = 1.2;
type Whole = { w: number; h: number; seaLevel: number; covers: readonly string[]; layers: readonly string[]; height: ArrayLike<number>; wet: ArrayLike<number>; temp: ArrayLike<number>; rain: ArrayLike<number>; cover: ArrayLike<number>; river: ArrayLike<number>; cliff: ArrayLike<number>; sea: ArrayLike<number>; strata: ArrayLike<number> };
/** The rectangle [x0, x0+w) x [y0, y0+h) of a whole fine map, as its own piece. */
export function cutDetail(m: Whole, x0: number, y0: number, w: number, h: number): Whole & { ox: number; oy: number; gw: number; gh: number } {
  const cut = <T extends ArrayLike<number>>(a: T) => { const out = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = a[(y0 + y) * m.w + x0 + x]!; return out; };
  return { w, h, seaLevel: m.seaLevel, covers: m.covers, layers: m.layers, height: cut(m.height), wet: cut(m.wet), temp: cut(m.temp), rain: cut(m.rain), cover: cut(m.cover), river: cut(m.river), cliff: cut(m.cliff), sea: cut(m.sea), strata: cut(m.strata), ox: x0, oy: y0, gw: m.w, gh: m.h };
}
export function packDetail(m: Whole & { ox?: number; oy?: number; gw?: number; gh?: number }, scale: number): Uint8Array {
  const N = m.w * m.h, head = new TextEncoder().encode(JSON.stringify({ w: m.w, h: m.h, seaLevel: m.seaLevel, covers: m.covers, layers: m.layers, scale, ox: m.ox ?? 0, oy: m.oy ?? 0, gw: m.gw ?? m.w, gh: m.gh ?? m.h })), pad = (4 - ((8 + head.length) % 4)) % 4, start = 8 + head.length + pad;
  const out = new Uint8Array(start + N * 2 + N * 8), dv = new DataView(out.buffer); dv.setUint32(0, 0x58545231); dv.setUint32(4, head.length); out.set(head, 8);
  const hs = new Uint16Array(out.buffer, start, N); for (let i = 0; i < N; i++) hs[i] = Math.round(Math.max(0, Math.min(HMAX, m.height[i]!)) / HMAX * 65535);
  const q = (a: ArrayLike<number>, o: number) => { for (let i = 0; i < N; i++) out[start + N * 2 + o * N + i] = Math.max(0, Math.min(255, Math.round(a[i]! * 255))); };
  const r = (a: ArrayLike<number>, o: number) => { for (let i = 0; i < N; i++) out[start + N * 2 + o * N + i] = a[i]!; };
  q(m.wet, 0); q(m.temp, 1); q(m.rain, 2); r(m.cover, 3); r(m.river, 4); r(m.cliff, 5); r(m.sea, 6); r(m.strata, 7);
  return out;
}
export function unpackDetail(buf: Uint8Array): Detail {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); if (dv.getUint32(0) !== 0x58545231) throw new Error('not a detail file');
  const hl = dv.getUint32(4), h = JSON.parse(new TextDecoder().decode(buf.subarray(8, 8 + hl))) as { w: number; h: number; seaLevel: number; covers: string[]; layers: string[]; scale: number; ox?: number; oy?: number; gw?: number; gh?: number }, N = h.w * h.h, start = 8 + hl + ((4 - ((8 + hl) % 4)) % 4);
  const hs = new Uint16Array(buf.buffer.slice(buf.byteOffset + start, buf.byteOffset + start + N * 2)), b = (o: number) => buf.subarray(start + N * 2 + o * N, start + N * 2 + (o + 1) * N);
  const f = (a: Uint8Array) => Array.from(a, v => v / 255);
  return { ...h, ox: h.ox ?? 0, oy: h.oy ?? 0, gw: h.gw ?? h.w, gh: h.gh ?? h.h, height: Array.from(hs, v => v / 65535 * HMAX), wet: f(b(0)), temp: f(b(1)), rain: f(b(2)), cover: Array.from(b(3)), river: Array.from(b(4)), cliff: Array.from(b(5)), sea: Array.from(b(6)), strata: Array.from(b(7)) };
}
