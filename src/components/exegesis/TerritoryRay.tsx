import { useFrameUpdates } from '@/hooks/use-frame-updates';
import { useEffect, useRef, useState } from 'react';
import { installWheelLock } from '@/lib/wheel-lock';
installWheelLock();
import { Button } from '@/components/ui/button';
import { describeShelter } from '@/lib/native-shelter';
import { territoryOf, type Territory } from '@/lib/native-territory';
import { COL, drawPlaces, type Folk, type Stand, type Snap } from './IsoTerrain';
import type { NativeCivilization } from '@/lib/native-civilization';
import { sceneryOf } from '@/lib/territory-scenery';
import { organismDrawing } from '@/lib/organism-drawing';
import { terrainFocus, standingCamera, terrainHeight, terrainCameraRig, type TerrainCamera } from '@/lib/terrain-focus';

/** One territory seen from the ground up: made when you arrive (native-territory.ts, in a worker), drawn as a true 3D heightfield with the sun's shadows, the people and shelters standing on it.
 * One finger turns the view round the place, pinch or wheel moves in and out, two fingers tilt. */
interface Cam extends TerrainCamera {}
const Z = 34; // height exaggeration: one unit of height is this many tiles
const FAR = 320;

export function TerritoryRay({ map, world, tx, ty, stands, folk, personId, onPerson, onBack, onInquire, compact, groundEntry }: { map: Snap; world?: NativeCivilization; tx: number; ty: number; stands: Stand[]; folk: Folk[]; personId?: string; onPerson?: (id: string) => void; onBack: () => void; onInquire?: ((id: string) => void) | undefined; compact?: boolean | undefined; groundEntry?:boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), off = useRef<HTMLCanvasElement | null>(null);
  const [t, setT] = useState<Territory | null>(null), [cam, setCam] = useState<Cam>({ yaw: 0.6, tilt: 0.7, dist: 170 }), [tip, setTip] = useState(''), [busy, setBusy] = useState(true);
  const dragCam = useFrameUpdates(setCam);
  const seed = world?.descent.seed ?? 0, pointers = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef(0), moved = useRef(0);
  const lit = useRef<{ col: Uint32Array; sh: Float32Array } | null>(null), shapes = useRef<{ id: string; x: number; y: number }[]>([]);

  useEffect(() => {
    let live = true; setBusy(true); setT(null);
    const coarse = { w: map.w, h: map.h, seaLevel: map.seaLevel, covers: map.covers, layers: map.layers, height: map.height, cover: map.cover, river: map.river, cliff: map.cliff, strata: map.strata, sea: map.sea, temp: (map as unknown as { temp: number[] }).temp, rain: (map as unknown as { rain: number[] }).rain };
    const done = (x: Territory) => { if (live) { setT(x); setBusy(false); if(groundEntry)setCam(c=>standingCamera(c,(tx+.5-x.x0)*x.S,(ty+.5-x.y0)*x.S)); } };
    if (typeof Worker === 'undefined') { setTimeout(() => done(territoryOf(coarse, seed, tx, ty)), 0); return () => { live = false; }; }
    let w: Worker; try { w = new Worker(new URL('../../lib/territory-worker.ts', import.meta.url), { type: 'module' }); } catch { setTimeout(() => done(territoryOf(coarse, seed, tx, ty)), 0); return () => { live = false; }; }
    w.onmessage = (e: MessageEvent<{ t: Territory }>) => { done(e.data.t); w.terminate(); };
    w.onerror = () => { w.terminate(); setTimeout(() => done(territoryOf(coarse, seed, tx, ty)), 0); };
    w.postMessage({ id: 1, coarse, seed, cx: tx, cy: ty, span: 3, n: 192 });
    return () => { live = false; w.terminate(); };
  }, [map, seed, tx, ty]);

  // Colour and sun for every tile, once per territory.
  useEffect(() => {
    if (!t) return; const n = t.n, col = new Uint32Array(n * n), sh = new Float32Array(n * n), h = t.height, S = t.S;
    const g = (x: number, y: number) => h[Math.max(0, Math.min(n - 1, y)) * n + Math.max(0, Math.min(n - 1, x))]!;
    const sx = -0.62, sy = -0.5, sl = Math.hypot(sx, sy), dx = sx / sl, dy = sy / sl; // the sun is toward the north-west, about 40 degrees up
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, cn = t.covers[t.cover[k]!] ?? 'rock', base = COL[cn] ?? [90, 90, 90], gr = 0.9 + 0.2 * (((Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 0) % 1000) / 1000;
      let c: [number, number, number] = [base[0] * gr, base[1] * gr, base[2] * gr];
      if (t.sea[k]) { const d = Math.max(0, Math.min(1, (t.seaLevel - h[k]!) * 6)); c = [30 + 14 * (1 - d), 78 + 28 * (1 - d), 130 + 30 * (1 - d)]; }
      else if (t.river[k]) c = [70, 130, 205];
      else if (t.cliff[k]) c = [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7];
      // light from the slope, then shadow from anything higher toward the sun
      const nx = (g(i - 1, j) - g(i + 1, j)) * Z * 0.5, ny = (g(i, j - 1) - g(i, j + 1)) * Z * 0.5, nl = Math.hypot(nx, ny, 1), diff = Math.max(0, (nx * -dx * -1 + ny * -dy * -1 + 0.8) / nl) ;
      let shadow = 1, rh = h[k]! * Z; if (!t.sea[k]) for (let s = 1; s <= 48; s++) { const xx = Math.round(i + dx * s), yy = Math.round(j + dy * s); if (xx < 0 || yy < 0 || xx >= n || yy >= n) break; if (h[yy * n + xx]! * Z > rh + s * 0.8) { shadow = 0.45; break; } }
      const k2 = (0.35 + 0.75 * diff) * (t.sea[k] ? 1 : shadow); sh[k] = k2;
      col[k] = (255 << 24) | (Math.min(255, c[2] * k2) << 16) | (Math.min(255, c[1] * k2) << 8) | Math.min(255, c[0] * k2);
    }
    lit.current = { col, sh }; void S;
  }, [t]);

  useEffect(() => {
    const cv = ref.current, L = lit.current; if (!cv || !t || !L) return; const ctx = cv.getContext('2d'); if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sc = 0.6, ow = Math.max(1, Math.round(W * sc)), oh = Math.max(1, Math.round(H * sc)); if (!off.current) off.current = document.createElement('canvas'); const oc = off.current; oc.width = ow; oc.height = oh; const octx = oc.getContext('2d'); if (!octx) return;
    const img = octx.createImageData(ow, oh), out = new Uint32Array(img.data.buffer), depth = new Float32Array(ow * oh).fill(1e9), n = t.n, h = t.height;
    const sky0 = [150, 190, 235], sky1 = [214, 226, 240]; const focal = ow * 0.9, horizon = oh / 2 - Math.tan(cam.tilt) * focal; // the eye looks at the centre of the territory, so the horizon rides up as it tilts down
    for (let y = 0; y < oh; y++) { const f = Math.max(0, Math.min(1, y / Math.max(1, Math.max(horizon, oh * 0.5)))), r = sky0[0]! + (sky1[0]! - sky0[0]!) * f, g = sky0[1]! + (sky1[1]! - sky0[1]!) * f, b = sky0[2]! + (sky1[2]! - sky0[2]!) * f; const px = (255 << 24) | (b << 16) | (g << 8) | r; for (let x = 0; x < ow; x++) out[y * ow + x] = px; }
    // The eye circles the centre of the territory.
    const ground=(x:number,z:number)=>terrainHeight(n,h,x,z,Z),rig=terrainCameraRig(cam,n,ground),ex=rig.eyeX,ey=rig.eyeZ,eyeH=rig.eyeY,dx=rig.target[0]-ex,dz=rig.target[2]-ey,len=Math.hypot(dx,dz),fx=dx/len,fy=dz/len;
    const top = new Int32Array(ow).fill(oh);
    for (let z = 1; z < FAR; z += 1 + z / 90) {
      const fog = Math.min(1, z / FAR), fogr = 214, fogg = 226, fogb = 240;
      for (let c = 0; c < ow; c++) {
        const a = (c / ow - 0.5) * 1.2, rx = fx - fy * a, ry = fy + fx * a, mx = ex + rx * z, my = ey + ry * z; // ray direction widens toward the sides
        let col: number, hh: number;
        if (mx < 0 || my < 0 || mx >= n - 1 || my >= n - 1) { hh = t.seaLevel * Z; col = (255 << 24) | (140 << 16) | (95 << 8) | 55; if (z > 4) { /* beyond the territory is not drawn */ continue; } }
        else { const k = (my | 0) * n + (mx | 0), fx0 = mx - (mx | 0), fy0 = my - (my | 0); hh = (h[k]! * (1 - fx0) * (1 - fy0) + h[k + 1]! * fx0 * (1 - fy0) + h[k + n]! * (1 - fx0) * fy0 + h[k + n + 1]! * fx0 * fy0) * Z; if (t.sea[k]) hh = (t.seaLevel - 0.002) * Z; col = L.col[k]!; }
        const ys = ((eyeH - hh) / z) * focal + horizon; if (ys >= top[c]!) continue;
        const r = (col & 255) * (1 - fog) + fogr * fog, g = ((col >> 8) & 255) * (1 - fog) + fogg * fog, b = ((col >> 16) & 255) * (1 - fog) + fogb * fog, px = (255 << 24) | (b << 16) | (g << 8) | r;
        for (let y = Math.max(0, Math.floor(ys)); y < top[c]!; y++) { out[y * ow + c] = px; depth[y * ow + c] = z; } top[c] = Math.max(0, Math.floor(ys));
      }
    }
    octx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(oc, 0, 0, W, H);
    if(world) {
      const tile=(a:{tx:number;ty:number})=>({gx:(a.tx+.5-t.x0)*t.S,gz:(a.ty+.5-t.y0)*t.S});
      const anchors=folk.map(q=>({...tile(q),siteId:world.people.find(p=>p.id===q.id)?.siteId}));
      const props=sceneryOf(world,map.w,t,anchors,ground,t.seaLevel*Z);
      for(const prop of [...props].sort((a,b)=>b.gz-a.gz)) {
        if(!prop.organism)continue;
        const rx=prop.gx-ex,ry=prop.gz-ey,zc=rx*fx+ry*fy,side=rx*-fy+ry*fx;if(zc<2)continue;
        const sx=ow*(.5+side/(zc*1.2)),sy=(eyeH-ground(prop.gx,prop.gz))/zc*focal+horizon;
        if(sx<0||sx>=ow||sy<0||sy>=oh)continue;
        const terrainDepth=depth[Math.round(sy)*ow+Math.round(sx)]??0;if(terrainDepth<zc-3)continue;
        const drawing=organismDrawing(prop.organism),s0=focal/zc/sc*prop.s/10,base=prop.kind==='beast'?24:46;
        ctx.save();ctx.translate(sx/sc,sy/sc);ctx.scale(s0,s0);ctx.translate(0,-base);
        ctx.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();ctx.lineWidth=.4;
        for(const cut of drawing.cuts) {if(prop.fruit===false&&cut.kind.startsWith('fruit:'))continue;ctx.fillStyle=`rgb(${drawing.pigment.map(v=>v*(cut.ink==='support'?.7:cut.ink==='eye'?.2:1)).join(' ')})`;const path=new Path2D(cut.d);ctx.fill(path);ctx.stroke(path);}
        ctx.restore();
      }
    }
    // People and shelters: placed at their coarse tile's centre, tested against the ground in front of them.
    const proj = (tx2: number, ty2: number): [number, number, number] | null => {
      const gx = (tx2 + 0.5 - t.x0) * t.S, gy = (ty2 + 0.5 - t.y0) * t.S; if (gx < 0 || gy < 0 || gx >= n || gy >= n) return null;
      const rx = gx - ex, ry = gy - ey, zc = rx * fx + ry * fy, side = rx * -fy + ry * fx; if (zc < 2) return null;
      const hh = ground(gx, gy), sx = ow * (0.5 + side / (zc * 1.2)), sy = ((eyeH - hh) / zc) * focal + horizon, d = depth[Math.max(0, Math.min(oh - 1, Math.round(sy))) * ow + Math.max(0, Math.min(ow - 1, Math.round(sx)))]!;
      if (d < zc - 3) return null; return [sx / sc, sy / sc, zc];
    };
    const keep = (a: { tx: number; ty: number }) => proj(a.tx, a.ty) !== null;
    const base = (x: number, y: number): [number, number] => { const p = proj(x, y); return p ? [p[0], p[1]] : [-99, -99]; };
    const zOf = (x: number, y: number) => proj(x, y)?.[2] ?? 0;
    const k = 0.55 * (W / 1100) * (150 / cam.dist);
    shapes.current = folk.filter(keep).map(q => { const p = proj(q.tx, q.ty)!; return { id: q.id, x: p[0], y: p[1] }; });
    drawPlaces(ctx, stands.filter(s => keep(s.shelter)), folk.filter(keep), personId, base, k, (x, y) => -zOf(x, y));
  }, [t, cam, stands, folk, personId, world, map]);

  const dist = () => { const [a, b] = [...pointers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  return <div className="w-full">
    <canvas ref={ref} aria-label="Territory" className="territory-surface h-[34rem] w-full touch-none cursor-grab rounded border border-ink bg-[#d6e2f0]"
      data-camera-mode={cam.standing?'standing':'survey'}
      onDoubleClick={e=>{e.preventDefault();const cv=ref.current;if(!cv||!t)return;const rect=cv.getBoundingClientRect(),ground=(x:number,z:number)=>terrainHeight(t.n,t.height,x,z,Z),rig=terrainCameraRig(cam,t.n,ground),dx=rig.target[0]-rig.eyeX,dz=rig.target[2]-rig.eyeZ,len=Math.hypot(dx,dz),fx=dx/len,fz=dz/len,focal=rect.width*.9,horizon=rect.height/2-Math.tan(cam.tilt)*focal;const spot=terrainFocus(t.n,e.clientX-rect.left,e.clientY-rect.top,(x,z)=>{const rx=x-rig.eyeX,rz=z-rig.eyeZ,d=rx*fx+rz*fz;if(d<2)return null;return [rect.width*(.5+(rx*-fz+rz*fx)/(d*1.2)),(rig.eyeY-ground(x,z))/d*focal+horizon,d];},(x,z)=>{const distance=Math.hypot(x-rig.eyeX,z-rig.eyeZ);for(let step=1;step<distance;step++){const u=step/distance;if(ground(rig.eyeX+(x-rig.eyeX)*u,rig.eyeZ+(z-rig.eyeZ)*u)>rig.eyeY+(ground(x,z)-rig.eyeY)*u+.4)return false;}return true;});if(spot)setCam(c=>standingCamera(c,spot.gx,spot.gz));}}
      onPointerDown={e => { (e.target as HTMLElement).setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = 0; pinch.current = dist(); }}
      onPointerMove={e => { const last = pointers.current.get(e.pointerId); if (!last) return; pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size >= 2) { const d = dist(); if (pinch.current > 0 && d > 0) { const f = d / pinch.current; dragCam(c => ({ ...c, dist: Math.min(300, Math.max(30, c.dist / f)) })); } pinch.current = d; moved.current += 99; return; }
        const dx = e.clientX - last.x, dy = e.clientY - last.y; moved.current += Math.abs(dx) + Math.abs(dy); dragCam(c => ({ ...c, yaw: c.yaw - dx * 0.006, tilt: Math.max(c.standing?-1.2:0.05, Math.min(1.2, c.tilt + dy * 0.004)) })); }}
      onPointerUp={e => { const was = pointers.current.size; pointers.current.delete(e.pointerId); pinch.current = 0;
        if (was === 1 && moved.current < 6) { const r = ref.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = '', bd = 26 ** 2; for (const s of shapes.current) { const d = (s.x - x) ** 2 + (s.y - 6 - y) ** 2; if (d < bd) { bd = d; best = s.id; } }
          if (best) { onPerson?.(best); const q = folk.find(f => f.id === best); setTip(`${q?.name ?? ''}${q?.home ? ` · lives in a ${describeShelter(q.home)}` : ''}`); } } }}
      onPointerCancel={e => { pointers.current.delete(e.pointerId); pinch.current = 0; }}
      data-wheel-zoom onWheel={e => setCam(c => ({ ...c, dist: Math.min(300, Math.max(30, c.dist * (e.deltaY < 0 ? 0.9 : 1.1))) }))} />
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <Button variant="ghost" onClick={onBack}>Back to the globe</Button>
      <span className="min-w-0 truncate opacity-80">{busy ? 'Making this ground…' : compact ? '' : tip}</span>
    </div>
  </div>;
}
