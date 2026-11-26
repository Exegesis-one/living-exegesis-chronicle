import { useFrameUpdates } from '@/hooks/use-frame-updates';
import { useEffect, useMemo, useRef, useState } from 'react';
import { installWheelLock } from '@/lib/wheel-lock';
installWheelLock();
import { Button } from '@/components/ui/button';
import { describeShelter } from '@/lib/native-shelter';
import { SPR, drawPlaces, type TerrainProps } from './IsoTerrain';
import { buildTexture } from '@/lib/terrain-texture';
import { unpackDetail } from '@/lib/terrain-detail';

/** The world's tile map wrapped on a sphere (columns are longitude, rows latitude) and turned by hand. Read-only: a view of the baked ground.
 * One finger turns the globe, two fingers pinch to zoom, the wheel zooms; the people and shelters stand on it as they do on the flat view. */
interface View { yaw: number; pitch: number; zoom: number }
const TAU = Math.PI * 2;

interface Pieces { size: number; chunk: number; per: number; apron: number; scale: number }
interface Piece { w: number; h: number; px: Uint32Array }
const PIECE_TEX = 2; // texels to a fine tile in a loaded piece
const PIECE_ZOOM = 3; // pieces are fetched once the globe is zoomed this far in

/** The globe is the map: it shows the whole world from a coarse picture, and when you zoom toward a territory the finer pieces covering what is in view are fetched and drawn over it, so only what is looked at is ever loaded. */
export function GlobeTerrain({ map, world, personId, onPerson, stands, folk, detail, onEnter }: TerrainProps) {
  const seed = world?.descent.seed;
  const [pieces, setPieces] = useState<Pieces | null>(null), have = useRef(new Map<number, Piece | 'loading'>()), [haveTick, setHaveTick] = useState(0), flight = useRef(0);
  useEffect(() => { let live = true; have.current.clear(); setPieces(null); if (seed === undefined) return;
    fetch(`/worlds/detail-${seed}/index.json`).then(r => r.ok ? r.json() : null).then(x => { if (live && x) setPieces(x as Pieces); }).catch(() => {}); return () => { live = false; }; }, [seed]);
  const ref = useRef<HTMLCanvasElement>(null), tapTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>()=>{if(tapTimer.current)clearTimeout(tapTimer.current);},[]);
  const [view, setView] = useState<View>({ yaw: 0, pitch: 0.35, zoom: 1 }), [tip, setTip] = useState('');
  const dragView = useFrameUpdates(setView);
  const pointers = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef(0), moved = useRef(0);
  const n = map.w, m = map.h, off = useRef<HTMLCanvasElement | null>(null), [fine, setFine] = useState(true);
  const tex = useMemo(() => detail ? buildTexture(detail, 3, 1, detail.scale) : buildTexture(map), [map, detail]);
  // Which pieces the view needs: the ones under the visible patch around its centre.
  useEffect(() => {
    if (!pieces || seed === undefined || view.zoom < PIECE_ZOOM) return;
    const th = Math.asin(Math.min(1, 1.15 / view.zoom)), lat0 = view.pitch, lo = Math.max(-Math.PI / 2, lat0 - th), hi = Math.min(Math.PI / 2, lat0 + th), half = Math.min(Math.PI, th / Math.max(0.15, Math.cos(Math.max(Math.abs(lo), Math.abs(hi)))));
    const want: number[] = [], v0 = Math.floor((Math.PI / 2 - hi) / Math.PI * pieces.per), v1 = Math.min(pieces.per - 1, Math.floor((Math.PI / 2 - lo) / Math.PI * pieces.per)), u0 = Math.floor((view.yaw - half + Math.PI) / TAU * pieces.per), u1 = Math.floor((view.yaw + half + Math.PI) / TAU * pieces.per);
    for (let cy = Math.max(0, v0); cy <= v1; cy++) for (let cx = u0; cx <= u1; cx++) want.push(cy * pieces.per + (((cx % pieces.per) + pieces.per) % pieces.per));
    let live = true; const todo = want.filter(k => !have.current.has(k)).slice(0, 6);
    (async () => { for (const k of todo) { if (!live) return; have.current.set(k, 'loading'); const cx = k % pieces.per, cy = (k / pieces.per) | 0;
      try { const r = await fetch(`/worlds/detail-${seed}/c${cx}_${cy}.map`); if (!r.ok || !r.body) { have.current.delete(k); continue; }
        const d = unpackDetail(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip') as unknown as TransformStream<Uint8Array, Uint8Array>)).arrayBuffer()));
        await new Promise(res => setTimeout(res, 0)); // let the page breathe between pieces
        const x0 = cx * pieces.chunk - d.ox, y0 = cy * pieces.chunk - d.oy, t = buildTexture(d, PIECE_TEX, 1, pieces.scale, { ox: d.ox, oy: d.oy, wrap: false, x0, y0, w: Math.min(pieces.chunk, pieces.size - cx * pieces.chunk), h: Math.min(pieces.chunk, pieces.size - cy * pieces.chunk) });
        have.current.set(k, { w: t.w, h: t.h, px: t.px }); setHaveTick(x => x + 1);
      } catch { have.current.delete(k); } } })();
    return () => { live = false; for (const [k, v] of have.current) if (v === 'loading') have.current.delete(k); };
  }, [pieces, seed, view.yaw, view.pitch, view.zoom]);
  // Moving draws coarse; a moment after it stops the globe is drawn smooth.
  useEffect(() => { setFine(false); const t = setTimeout(() => setFine(true), 140); return () => clearTimeout(t); }, [view]);

  // A tile corner (cx, cy in tile units) on the unit sphere, raised by the ground's height, turned by the view.
  const point = (cx: number, cy: number, rad: number, v: View): [number, number, number] => {
    const lon = (cx / n) * TAU - Math.PI, lat = Math.PI / 2 - (cy / m) * Math.PI, cl = Math.cos(lat);
    const x0 = cl * Math.sin(lon - v.yaw), y0 = Math.sin(lat), z0 = cl * Math.cos(lon - v.yaw);
    const cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
    return [rad * x0, rad * (y0 * cp - z0 * sp), rad * (y0 * sp + z0 * cp)];
  };
  const radiusAt = (_idx: number) => 1;
  const geometry = (W: number, H: number, v: View) => { const R = Math.min(W, H) * 0.46 * v.zoom; return { R, cx: W / 2, cy: H / 2 }; };

  useEffect(() => {
    const cv = ref.current; if (!cv) return; const ctx = cv.getContext('2d'); if (!ctx) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0c0f16'; ctx.fillRect(0, 0, W, H);
    const { R, cx, cy } = geometry(W, H, view), P = (x: number, y: number, z: number): [number, number] => [cx + x * R, cy - y * R];
    // Every pixel of the disc looks up the fine ground picture (terrain-texture.ts): coarse while the globe is moving, smooth once it rests.
    const sc = fine ? Math.min(dpr, 1.5) : 0.5, ow = Math.max(1, Math.ceil(W * sc)), oh = Math.max(1, Math.ceil(H * sc));
    if (!off.current) off.current = document.createElement('canvas'); const oc = off.current; oc.width = ow; oc.height = oh; const octx = oc.getContext('2d'); if (!octx) return;
    const img = octx.createImageData(ow, oh), out = new Uint32Array(img.data.buffer), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch), tw = tex.w, th = tex.h, src = tex.px;
    const rr = R * sc, ccx = cx * sc, ccy = cy * sc, inv = 1 / rr, grid: (Piece | undefined)[] | null = pieces && view.zoom >= PIECE_ZOOM ? Array.from({ length: pieces.per * pieces.per }, (_, k) => { const v = have.current.get(k); return v && v !== 'loading' ? v : undefined; }) : null;
    const pc = pieces?.chunk ?? 1, pp = pieces?.per ?? 1, psz = pieces?.size ?? 1;
    for (let y = 0; y < oh; y++) { const ny = (ccy - y) * inv, y2 = ny * ny; if (y2 >= 1) continue;
      const xs = Math.sqrt(1 - y2), x0 = Math.max(0, Math.floor(ccx - xs * rr)), x1 = Math.min(ow - 1, Math.ceil(ccx + xs * rr));
      for (let x = x0; x <= x1; x++) { const nx = (x - ccx) * inv, r2 = nx * nx + y2; if (r2 >= 1) continue;
        const nz = Math.sqrt(1 - r2), ya = ny * cp + nz * sp, za = -ny * sp + nz * cp, lon = Math.atan2(nx, za) + view.yaw, lat = Math.asin(ya > 1 ? 1 : ya < -1 ? -1 : ya);
        let fu = ((lon + Math.PI) / TAU) * tw; fu -= Math.floor(fu / tw) * tw; const fv = Math.min(th - 1, Math.max(0, (Math.PI / 2 - lat) / Math.PI * th));
        let r: number, g: number, b: number, hit: Piece | undefined, pu = 0, pv = 0;
        if (grid) { const gu = fu / tw * psz, gv = fv / th * psz, ci = Math.min(pp - 1, (gu / pc) | 0), cj = Math.min(pp - 1, (gv / pc) | 0); hit = grid[cj * pp + ci]; if (hit) { pu = (gu - ci * pc) * PIECE_TEX; pv = (gv - cj * pc) * PIECE_TEX; } }
        if (hit) { const u0 = pu - 0.5, v0 = pv - 0.5, xi = Math.floor(u0), yi = Math.floor(v0), tx = u0 - xi, ty = v0 - yi, xa = Math.max(0, Math.min(hit.w - 1, xi)), xb = Math.max(0, Math.min(hit.w - 1, xi + 1)), ya0 = Math.max(0, Math.min(hit.h - 1, yi)), yb = Math.max(0, Math.min(hit.h - 1, yi + 1)), spx = hit.px;
          const p00 = spx[ya0 * hit.w + xa]!, p10 = spx[ya0 * hit.w + xb]!, p01 = spx[yb * hit.w + xa]!, p11 = spx[yb * hit.w + xb]!, w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
          r = (p00 & 255) * w00 + (p10 & 255) * w10 + (p01 & 255) * w01 + (p11 & 255) * w11; g = ((p00 >> 8) & 255) * w00 + ((p10 >> 8) & 255) * w10 + ((p01 >> 8) & 255) * w01 + ((p11 >> 8) & 255) * w11; b = ((p00 >> 16) & 255) * w00 + ((p10 >> 16) & 255) * w10 + ((p01 >> 16) & 255) * w01 + ((p11 >> 16) & 255) * w11;
        } else if (fine) { const u0 = fu - 0.5, v0 = fv - 0.5, xi = Math.floor(u0), yi = Math.floor(v0), tx = u0 - xi, ty = v0 - yi, xa = ((xi % tw) + tw) % tw, xb = (xa + 1) % tw, ya0 = Math.max(0, yi), yb = Math.min(th - 1, yi + 1);
          const p00 = src[ya0 * tw + xa]!, p10 = src[ya0 * tw + xb]!, p01 = src[yb * tw + xa]!, p11 = src[yb * tw + xb]!, w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
          r = (p00 & 255) * w00 + (p10 & 255) * w10 + (p01 & 255) * w01 + (p11 & 255) * w11; g = ((p00 >> 8) & 255) * w00 + ((p10 >> 8) & 255) * w10 + ((p01 >> 8) & 255) * w01 + ((p11 >> 8) & 255) * w11; b = ((p00 >> 16) & 255) * w00 + ((p10 >> 16) & 255) * w10 + ((p01 >> 16) & 255) * w01 + ((p11 >> 16) & 255) * w11;
        } else { const p0 = src[Math.floor(fv) * tw + Math.floor(fu)]!; r = p0 & 255; g = (p0 >> 8) & 255; b = (p0 >> 16) & 255; }
        // The sun sits up and to the left of the viewer; the limb darkens.
        const sun = Math.max(0, -0.35 * nx + 0.45 * ny + 0.82 * nz), k = (0.5 + 0.62 * sun) * (0.55 + 0.45 * Math.pow(nz, 0.45));
        out[y * ow + x] = (255 << 24) | (Math.min(255, b * k) << 16) | (Math.min(255, g * k) << 8) | Math.min(255, r * k);
      } }
    octx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(oc, 0, 0, W, H);
    const halo = ctx.createRadialGradient(cx, cy, R * 0.97, cx, cy, R * 1.07); halo.addColorStop(0, 'rgba(120,170,255,.28)'); halo.addColorStop(1, 'rgba(120,170,255,0)'); ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.07, 0, 7); ctx.fill();
    // Places and people: only those on the near side, standing upright on the ground at their tile.
    const base = (tx: number, ty: number): [number, number] => { const p = point(tx + 0.5, ty + 0.5, radiusAt(ty * n + tx), view); return P(...p); };
    const near = (q: { tx: number; ty: number }) => point(q.tx + 0.5, q.ty + 0.5, 1, view)[2] > 0.08;
    const tilePx = R * TAU / n; // one tile at the middle of the globe
    drawPlaces(ctx, stands.filter(x => near(x.shelter)), folk.filter(near), personId, base, tilePx / 14, (tx, ty) => point(tx + 0.5, ty + 0.5, 1, view)[2]);
  }, [map, view, world, stands, folk, personId, tex, fine, pieces, haveTick]); // eslint-disable-line react-hooks/exhaustive-deps

  // Turn the globe to face the people, close enough to read them.
  const faceFolk = () => {
    const pts = [...folk, ...stands.map(x => x.shelter)]; if (!pts.length) { setView({ yaw: 0, pitch: 0.35, zoom: 1 }); return; }
    // Average on the sphere so a settlement straddling the seam still lands in the right place.
    let sx = 0, sy = 0, sz = 0; for (const q of pts) { const lon = ((q.tx + 0.5) / n) * TAU - Math.PI, lat = Math.PI / 2 - ((q.ty + 0.5) / m) * Math.PI; sx += Math.cos(lat) * Math.sin(lon); sy += Math.sin(lat); sz += Math.cos(lat) * Math.cos(lon); }
    setView({ yaw: Math.atan2(sx, sz), pitch: Math.atan2(sy, Math.hypot(sx, sz)), zoom: 3.5 });
  };
  const focused = useRef('');
  useEffect(() => { if (world && folk.length && focused.current !== `${map.w}`) { focused.current = `${map.w}`; faceFolk(); } }, [world, folk.length, map]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fly the view to a spot (longitude, latitude) and in toward it.
  const flyTo = (lon: number, lat: number, zoom: number) => {
    const from = { ...view }, dl = ((lon - from.yaw + 3 * Math.PI) % TAU) - Math.PI, t0 = performance.now(), id = ++flight.current;
    const step = (now: number) => { if (id !== flight.current) return; const t = Math.min(1, (now - t0) / 650), e = t * t * (3 - 2 * t);
      setView({ yaw: from.yaw + dl * e, pitch: from.pitch + (Math.max(-1.45, Math.min(1.45, lat)) - from.pitch) * e, zoom: from.zoom * Math.pow(zoom / from.zoom, e) }); if (t < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const tap = (e: React.PointerEvent) => {
    const cv = ref.current; if (!cv || !world) return; const r = cv.getBoundingClientRect(), { R, cx, cy } = geometry(r.width, r.height, view), sx = e.clientX - r.left, sy = e.clientY - r.top, u = (R * TAU / n / 14) * SPR;
    const spot = (tx: number, ty: number): [number, number] => { const p = point(tx + 0.5, ty + 0.5, radiusAt(ty * n + tx), view); return [cx + p[0] * R, cy - p[1] * R]; };
    const seen = new Map<string, number>(); let bestP = '', bd = 18 ** 2;
    for (const q of folk) { if (point(q.tx + 0.5, q.ty + 0.5, 1, view)[2] < 0.08) continue; const key = `${q.tx}:${q.ty}`, c = seen.get(key) ?? 0; seen.set(key, c + 1); const [x0, y0] = spot(q.tx, q.ty), x = x0 + (c % 4 - 1.5) * 3 * u, y = y0 + 2.2 * u + Math.floor(c / 4) * 2.4 * u - 2.6 * u, d = (x - sx) ** 2 + (y - sy) ** 2; if (d < bd) { bd = d; bestP = q.id; } }
    if (bestP) { onPerson?.(bestP); const q = folk.find(x => x.id === bestP); setTip(`${q?.name ?? ''}${q?.home ? ` · lives in a ${describeShelter(q.home)}` : ''}`); return; }
    let best: (typeof stands)[number] | undefined, bs = 22 ** 2; for (const st of stands) { if (point(st.shelter.tx + 0.5, st.shelter.ty + 0.5, 1, view)[2] < 0.08) continue; const [x, y] = spot(st.shelter.tx, st.shelter.ty), d = (x - sx) ** 2 + (y - 4 * u - sy) ** 2; if (d < bs) { bs = d; best = st; } }
    if (best) { const live = folk.filter(q => q.home?.id === best!.shelter.id).map(q => q.name); setTip(`${describeShelter({ ...best.shelter, features: best.features })} · since ${best.shelter.since}${live.length ? ` · ${live.join(', ')}` : ''}`); return; }
    // Nothing there but ground: go and look at that territory.
    const nx = (sx - cx) / R, ny = (cy - sy) / R, r2 = nx * nx + ny * ny; if (r2 >= 1) return;
    const nz = Math.sqrt(1 - r2), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch), ya = ny * cp + nz * sp, za = -ny * sp + nz * cp;
    flyTo(Math.atan2(nx, za) + view.yaw, Math.asin(Math.max(-1, Math.min(1, ya))), Math.max(view.zoom, pieces ? 8 : 5));
  };

  const dist = () => { const [a, b] = [...pointers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  return <div className="w-full">
    <canvas ref={ref} aria-label="Globe" className="h-[34rem] w-full touch-none cursor-grab rounded border border-ink bg-[#0c0f16]"
      onDoubleClick={e=>{e.preventDefault();if(tapTimer.current)clearTimeout(tapTimer.current);flight.current++;const cv=ref.current;if(!cv)return;const r=cv.getBoundingClientRect(),{R,cx,cy}=geometry(r.width,r.height,view),nx=(e.clientX-r.left-cx)/R,ny=(cy-e.clientY+r.top)/R,r2=nx*nx+ny*ny;if(r2>=1)return;const nz=Math.sqrt(1-r2),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch),ya=ny*cp+nz*sp,za=-ny*sp+nz*cp;const lon=Math.atan2(nx,za)+view.yaw,lat=Math.asin(Math.max(-1,Math.min(1,ya)));if(onEnter)onEnter(Math.floor(((lon+Math.PI)/TAU%1+1)%1*n),Math.max(0,Math.min(m-1,Math.floor((Math.PI/2-lat)/Math.PI*m))));else flyTo(lon,lat,Math.min(30,view.zoom*1.8));}}
      onPointerDown={e => { (e.target as HTMLElement).setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = 0; pinch.current = dist(); }}
      onPointerMove={e => {
        const last = pointers.current.get(e.pointerId); if (!last) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); const cv = ref.current; if (!cv) return;
        if (pointers.current.size >= 2) { const d = dist(); if (pinch.current > 0 && d > 0) { const f = d / pinch.current; dragView(v => ({ ...v, zoom: Math.min(30, Math.max(0.7, v.zoom * f)) })); } pinch.current = d; moved.current += 99; return; }
        const { R } = geometry(cv.clientWidth, cv.clientHeight, view), dx = e.clientX - last.x, dy = e.clientY - last.y; moved.current += Math.abs(dx) + Math.abs(dy);
        // Dragging moves the surface under the finger: the grab point follows it.
        flight.current++; dragView(v => ({ ...v, yaw: v.yaw - dx / R / Math.max(0.2, Math.cos(v.pitch)), pitch: Math.max(-1.45, Math.min(1.45, v.pitch + dy / R)) }));
      }}
      onPointerUp={e => { const was = pointers.current.size; pointers.current.delete(e.pointerId); pinch.current = 0; if (was === 1 && moved.current < 6) {if(tapTimer.current)clearTimeout(tapTimer.current);tapTimer.current=setTimeout(()=>tap(e),260);} }}
      onPointerCancel={e => { pointers.current.delete(e.pointerId); pinch.current = 0; }}
      data-wheel-zoom onWheel={e => setView(v => ({ ...v, zoom: Math.min(30, Math.max(0.7, v.zoom * (e.deltaY < 0 ? 1.12 : 0.89))) }))} />
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <Button variant="ghost" onClick={() => setView({ yaw: view.yaw, pitch: 0.35, zoom: 1 })}>Whole globe</Button>
      {world && <Button variant="ghost" onClick={faceFolk}>People</Button>}
      {onEnter && view.zoom >= 5 && <Button variant="ghost" onClick={() => onEnter(Math.max(0, Math.min(n - 1, Math.floor((((view.yaw + Math.PI) / TAU) % 1 + 1) % 1 * n))), Math.max(0, Math.min(m - 1, Math.floor((Math.PI / 2 - view.pitch) / Math.PI * m))))}>Walk this ground</Button>}
      <span className="min-w-0 truncate opacity-80">{tip || 'Drag to turn · pinch to zoom · tap the ground to go there'}</span>
    </div>
  </div>;
}
