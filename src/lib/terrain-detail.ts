// The fine ground: the same world's tile map generated at a finer size (native-map.ts mapOf(w, size)) — the same geology, cells and climate, worn by the same
// erosion — so rivers, valleys and ridges have their real shapes. It is a derived view saved beside the world (scripts/bake-detail.ts); the simulation keeps its own
// coarser map, and a place at tile (tx, ty) there stands at (tx, ty) * scale in this one.
import type { TexMap } from './terrain-texture';
export interface Detail extends TexMap { scale: number; layers: string[]; strata: number[]; rain: number[] }
const HMAX = 1.2;
export function packDetail(m: { w: number; h: number; seaLevel: number; covers: readonly string[]; layers: readonly string[]; height: ArrayLike<number>; wet: ArrayLike<number>; temp: ArrayLike<number>; rain: ArrayLike<number>; cover: ArrayLike<number>; river: ArrayLike<number>; cliff: ArrayLike<number>; sea: ArrayLike<number>; strata: ArrayLike<number> }, scale: number): Uint8Array {
  const N = m.w * m.h, head = new TextEncoder().encode(JSON.stringify({ w: m.w, h: m.h, seaLevel: m.seaLevel, covers: m.covers, layers: m.layers, scale })), pad = (4 - ((8 + head.length) % 4)) % 4, start = 8 + head.length + pad;
  const out = new Uint8Array(start + N * 2 + N * 8), dv = new DataView(out.buffer); dv.setUint32(0, 0x58545231); dv.setUint32(4, head.length); out.set(head, 8);
  const hs = new Uint16Array(out.buffer, start, N); for (let i = 0; i < N; i++) hs[i] = Math.round(Math.max(0, Math.min(HMAX, m.height[i]!)) / HMAX * 65535);
  const q = (a: ArrayLike<number>, o: number) => { for (let i = 0; i < N; i++) out[start + N * 2 + o * N + i] = Math.max(0, Math.min(255, Math.round(a[i]! * 255))); };
  const r = (a: ArrayLike<number>, o: number) => { for (let i = 0; i < N; i++) out[start + N * 2 + o * N + i] = a[i]!; };
  q(m.wet, 0); q(m.temp, 1); q(m.rain, 2); r(m.cover, 3); r(m.river, 4); r(m.cliff, 5); r(m.sea, 6); r(m.strata, 7);
  return out;
}
export function unpackDetail(buf: Uint8Array): Detail {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); if (dv.getUint32(0) !== 0x58545231) throw new Error('not a detail file');
  const hl = dv.getUint32(4), h = JSON.parse(new TextDecoder().decode(buf.subarray(8, 8 + hl))) as { w: number; h: number; seaLevel: number; covers: string[]; layers: string[]; scale: number }, N = h.w * h.h, start = 8 + hl + ((4 - ((8 + hl) % 4)) % 4);
  const hs = new Uint16Array(buf.buffer.slice(buf.byteOffset + start, buf.byteOffset + start + N * 2)), b = (o: number) => buf.subarray(start + N * 2 + o * N, start + N * 2 + (o + 1) * N);
  const f = (a: Uint8Array) => Array.from(a, v => v / 255);
  return { ...h, height: Array.from(hs, v => v / 65535 * HMAX), wet: f(b(0)), temp: f(b(1)), rain: f(b(2)), cover: Array.from(b(3)), river: Array.from(b(4)), cliff: Array.from(b(5)), sea: Array.from(b(6)), strata: Array.from(b(7)) };
}
