import { useFrameUpdates } from '@/hooks/use-frame-updates';
import { useEffect, useMemo, useRef, useState } from 'react';
import { installWheelLock } from '@/lib/wheel-lock';
installWheelLock();
import { ArrowLeft, Maximize } from 'lucide-react';
import { sceneReferent } from './scene-inquiry';
import { nativeConcepts } from '@/lib/native-civilization';
import type { Prop } from '@/lib/territory-scenery';
import { Button } from '@/components/ui/button';
import { describeShelter } from '@/lib/native-shelter';
import { territoryOf, type Territory } from '@/lib/native-territory';
import { createTerritoryGL, shadeTerritory, ZV, type Cam } from '@/lib/territory-gl';
import { buildModels, type Models } from '@/lib/territory-models';
import { personBodyPlanOf } from '@/lib/native-bodyplan';
import { reproductiveMorphology } from '@/lib/reproductive-morphology';
import { portraitState } from '@/lib/native-portrait-state';
import { sceneryOf, workOf } from '@/lib/territory-scenery';
import { COL, type Folk, type Stand, type Snap } from './IsoTerrain';
import { TerritoryRay } from './TerritoryRay';
import type { NativeCivilization } from '@/lib/native-civilization';
import { terrainFocus, clearStandingCamera, terrainHeight, tiledTerrainHeight, terrainCameraRig } from '@/lib/terrain-focus';
import type { Reveal } from '@/lib/territory-motion';

/** One territory seen from the ground up: made when you arrive (native-territory.ts, in a worker), drawn as a 3D mesh on the graphics card (territory-gl.ts) with the people and shelters standing on it.
 * One finger turns the view round the place, up and down tilts it, pinch or wheel moves in and out. Without WebGL the older CPU view (TerritoryRay) is used. */
interface Props { map: Snap; world?: NativeCivilization; tx: number; ty: number; stands: Stand[]; folk: Folk[]; personId?: string; onPerson?: (id: string) => void; onBack: () => void; onInquire?: ((id: string) => void) | undefined; compact?: boolean | undefined; groundEntry?: boolean; /** Used for the ground's fine detail when the world itself has not arrived yet. */ seed?: number; /** Opening only: how much of the recorded land, water, life and settlement is shown; the camera drifts slowly round and controls are hidden. */ reveal?: Reveal }

export function TerritoryView(p: Props) {
  const ok = useMemo(() => { try { return !!document.createElement('canvas').getContext('webgl'); } catch { return false; } }, []);
  return ok ? <TerritoryGL {...p} /> : p.reveal ? <div className="genesis-waiting" role="status">This device cannot draw the land in 3D.</div> : <TerritoryRay {...p} />;
}

function TerritoryGL({ map, world, seed: seedHint, tx, ty, stands, folk, personId, onPerson, onBack, onInquire, compact, groundEntry, reveal }: Props) {
  const revealRef = useRef(reveal); revealRef.current = reveal; const [ready, setReady] = useState(false);
  const glRef = useRef<HTMLCanvasElement>(null), overlay = useRef<HTMLCanvasElement>(null), renderer = useRef<ReturnType<typeof createTerritoryGL>>(null);
  const [t, setT] = useState<Territory | null>(null), [cam, setCam] = useState<Cam>({ yaw: 0.6, tilt: 0.62, dist: 210 }), [tip, setTip] = useState(''), [busy, setBusy] = useState(true), [size, setSize] = useState(0);
  const dragCam = useFrameUpdates(setCam);
  const seed = world?.descent.seed ?? seedHint ?? 0, pointers = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef(0), moved = useRef(0), shapes = useRef<{ id: string; kind: 'person' | 'place' | 'thing'; x: number; y: number; r: number }[]>([]);

  // The ground to make: wide enough to hold the people who live round the place that was chosen (they spread over several coarse tiles), centred on them.
  const frame = useMemo(() => {
    let x0 = tx, x1 = tx, y0 = ty, y1 = ty; const near = (a: { tx: number; ty: number }) => Math.abs(a.tx - tx) <= 7 && Math.abs(a.ty - ty) <= 7;
    for (const q of folk) if (near(q)) { x0 = Math.min(x0, q.tx); x1 = Math.max(x1, q.tx); y0 = Math.min(y0, q.ty); y1 = Math.max(y1, q.ty); }
    for (const q of stands) if (near(q.shelter)) { x0 = Math.min(x0, q.shelter.tx); x1 = Math.max(x1, q.shelter.tx); y0 = Math.min(y0, q.shelter.ty); y1 = Math.max(y1, q.shelter.ty); }
    return { cx: Math.round((x0 + x1) / 2), cy: Math.round((y0 + y1) / 2), span: Math.max(4, Math.min(10, Math.max(x1 - x0, y1 - y0) + 3)) };
  }, [tx, ty]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let live = true; setBusy(true); setT(null); framed.current = false;
    const coarse = { w: map.w, h: map.h, seaLevel: map.seaLevel, covers: map.covers, layers: map.layers, height: map.height, cover: map.cover, river: map.river, cliff: map.cliff, strata: map.strata, sea: map.sea, temp: (map as unknown as { temp: number[] }).temp, rain: (map as unknown as { rain: number[] }).rain };
    const done = (x: Territory) => { if (live) { setT(x); setBusy(false); } };
    if (typeof Worker === 'undefined') { setTimeout(() => done(territoryOf(coarse, seed, frame.cx, frame.cy, { n: 256, span: frame.span })), 0); return () => { live = false; }; }
    let w: Worker; try { w = new Worker(new URL('../../lib/territory-worker.ts', import.meta.url), { type: 'module' }); } catch { setTimeout(() => done(territoryOf(coarse, seed, frame.cx, frame.cy, { n: 256, span: frame.span })), 0); return () => { live = false; }; }
    w.onmessage = (e: MessageEvent<{ t: Territory }>) => { done(e.data.t); w.terminate(); };
    w.onerror = () => { w.terminate(); setTimeout(() => done(territoryOf(coarse, seed, frame.cx, frame.cy, { n: 256, span: frame.span })), 0); };
    w.postMessage({ id: 1, coarse, seed, cx: frame.cx, cy: frame.cy, span: frame.span, n: 256 });
    return () => { live = false; w.terminate(); };
  }, [map, seed, frame]);

  // Size the canvases to the box, now and when it changes.
  useEffect(() => { const el = glRef.current; if (!el) return; const ro = new ResizeObserver(() => setSize(el.clientWidth * 1000 + el.clientHeight)); ro.observe(el); setSize(el.clientWidth * 1000 + el.clientHeight); return () => ro.disconnect(); }, []);

  // The mesh and its colours, once per territory.
  useEffect(() => {
    const cv = glRef.current; if (!cv || !t) return; if (!renderer.current) renderer.current = createTerritoryGL(cv); renderer.current?.load(t, shadeTerritory(t, COL));
    setCam(c => ({ ...c })); // draw it
  }, [t]);

  // The ground's height and colour under any point, for standing things on it.
  const field = useMemo(() => {
    if (!t) return null; const n = t.n, h = t.height, colours = shadeTerritory(t, COL);
    const ground = (gx:number,gz:number)=>tiledTerrainHeight(n,h,gx,gz,ZV);
    const groundCol = (gx: number, gz: number): [number, number, number] => { const k = Math.max(0, Math.min(n - 1, Math.round(gz))) * n + Math.max(0, Math.min(n - 1, Math.round(gx))); return [colours[k * 4]!, colours[k * 4 + 1]!, colours[k * 4 + 2]!]; };
    return { ground, groundCol };
  }, [t]);
  const scenery = useRef<Prop[]>([]);
  const models = useRef<Models | null>(null), framed = useRef(false);
  useEffect(() => {
    const R = renderer.current; if (!R || !t || !field) return;
    const tile = (a: { tx: number; ty: number }) => ({ gx: (a.tx + 0.5 - t.x0) * t.S, gz: (a.ty + 0.5 - t.y0) * t.S }), anchors = world ? stands.map(p => ({ ...tile(p.shelter), siteId: world.people.find(q => q.siteId && q.home === p.shelter.id)?.siteId })).concat(folk.map(q => ({ ...tile(q), siteId: world.people.find(o => o.id === q.id)?.siteId }))) : [], props = world ? sceneryOf(world, map.w, t, anchors, field.ground, t.seaLevel * ZV) : [];
    const mdl = buildModels(t, stands, folk.map(q => {
      const k = world ? workOf(world, q.id) : undefined, me = world?.people.find(p=>p.id===q.id), plan = world && me ? personBodyPlanOf(world,me) : undefined;
      const rm = world && me ? reproductiveMorphology(world,me) : null, state = world && me ? portraitState(world,me) : undefined;
      return {...q,...(k?{work:k}:{}),...(plan?{plan,show:{display:rm?.display??0,investment:rm?.investment??0,organ:rm?.organ,care:rm?.care,female:me?.sex==='female',aged:state?.aged??0,...(state?.tool?{tool:state.tool}:{})}}:{})};
    }), field.ground, t.seaLevel * ZV, field.groundCol, props); scenery.current = props; models.current = mdl; R.setModels(mdl.pos, mdl.col, mdl.count, mdl.mv);
    // First time here: look at where the people are, not at the middle of the map.
    const pts = mdl.people.length ? mdl.people : mdl.places;
    const me = personId ? mdl.people.find(q => q.id === personId) : undefined;
    if (groundEntry && !framed.current) { framed.current=true; setCam(c=>clearStandingCamera(c,(tx+.5-t.x0)*t.S,(ty+.5-t.y0)*t.S,field.ground,mdl.pos)); }
    else if (me && !framed.current) { framed.current = true; setCam(c => ({ ...c, fx: me.gx, fz: me.gz, dist: 34, tilt: 0.65, yaw: me.yaw + Math.PI })); setTip((() => { const q = folk.find(f => f.id === me.id); return q ? `${q.name}${q.home ? ` · lives in a ${describeShelter(q.home)}` : ''}` : ''; })()); } // facing them
    else if (pts.length && !framed.current) { framed.current = true; const fx = pts.reduce((a, q) => a + q.gx, 0) / pts.length, fz = pts.reduce((a, q) => a + q.gz, 0) / pts.length; setCam(c => ({ ...c, fx, fz, dist: 95 })); } else setCam(c => ({ ...c }));
  }, [t, field, stands, folk, personId]);

  useEffect(() => {
    const cv = glRef.current, ov = overlay.current, R = renderer.current, M = models.current; if (!cv || !ov || !t || !R || !field) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    if (ov.width !== Math.round(W * dpr) || ov.height !== Math.round(H * dpr)) { ov.width = Math.round(W * dpr); ov.height = Math.round(H * dpr); }
    const now = performance.now() / 1000, shown = reveal ? { ...cam, yaw: cam.yaw + now * 0.025 } : cam, view = R.draw(shown, W, H, now, reveal), ctx = ov.getContext('2d'); if (!view || !ctx) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    shapes.current = []; if (!M) return; if (!ready) setReady(true); if (reveal) return;
    // Where each person and place is on the screen, for tapping; the chosen person is ringed.
    for (const q of M.people) { const head = view.project(q.gx, q.gy + 3, q.gz), foot = view.project(q.gx, q.gy, q.gz); if (!head || !foot || !view.visible(q.gx, q.gz)) continue; shapes.current.push({ id: q.id, kind: 'person', x: head[0], y: head[1], r: Math.max(10, (foot[1] - head[1]) * 0.9) });
      if (q.id === personId) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(foot[0], foot[1], Math.max(6, (foot[1] - head[1]) * 0.5), Math.max(3, (foot[1] - head[1]) * 0.2), 0, 0, 7); ctx.stroke(); } }
    for (const q of M.places) { const c = view.project(q.gx, q.gy, q.gz); if (c && view.visible(q.gx, q.gz)) shapes.current.push({ id: q.id, kind: 'place', x: c[0], y: c[1], r: Math.max(16, 520 / Math.max(1, view.eyeDist) * 5) }); }
    if (world) {
      const ids = [...nativeConcepts(world).keys()].sort((a, b) => b.length - a.length);
      for (const q of scenery.current) {
        // Cosmetic instance seeds retain their lineage prefix; resolve it without creating new lore.
        const ref = sceneReferent(q.seed, ids);
        const c = view.project(q.gx, field.ground(q.gx, q.gz) + q.s * 2, q.gz);
        if (c && view.visible(q.gx, q.gz)) shapes.current.push({ id: ref, kind: 'thing', x: c[0], y: c[1], r: Math.max(10, 520 / Math.max(1, view.eyeDist) * q.s * 2) });
      }
    }

  }, [t, cam, stands, folk, personId, size, field, reveal]);

  // Keep the water running and the living things moving: redraw only the land (not the tap targets) about 30 times a second while the page is visible.
  const camNow = useRef(cam); camNow.current = cam;
  useEffect(() => {
    if (!t || typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return; const opening = !!revealRef.current;
    let raf = 0, last = 0;
    const loop = (now: number) => { raf = requestAnimationFrame(loop); if (document.hidden || now - last < 33) return; last = now; const cv = glRef.current, R = renderer.current; if (!cv || !R || !cv.clientWidth) return; const c = camNow.current; R.draw(opening ? { ...c, yaw: c.yaw + now / 1000 * 0.025 } : c, cv.clientWidth, cv.clientHeight, now / 1000, revealRef.current); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [t]);

  const dist = () => { const [a, b] = [...pointers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  return <div className="w-full">
    <div className={`territory-surface relative w-full touch-none overflow-hidden ${reveal ? 'iso-opening-surface' : 'h-[34rem] cursor-grab rounded border border-ink'} bg-background`} data-scene-ready={ready ? '1' : undefined}
      data-camera-distance={cam.dist} data-focus-x={cam.fx} data-focus-z={cam.fz} data-camera-mode={cam.standing?'standing':'survey'} data-eye-height={t&&field?terrainCameraRig(cam,t.n,field.ground).eyeY:undefined} data-ground-height={t&&field?terrainCameraRig(cam,t.n,field.ground).floor:undefined}
      onDoubleClick={e=>{e.preventDefault();if(reveal)return;const cv=glRef.current,R=renderer.current,M=models.current;if(!cv||!R||!M||!t||!field)return;const rect=cv.getBoundingClientRect(),view=R.draw(cam,rect.width,rect.height);if(!view)return;const spot=terrainFocus(t.n,e.clientX-rect.left,e.clientY-rect.top,(x,z)=>view.project(x,field.ground(x,z),z),view.navigable);if(spot)setCam(c=>clearStandingCamera(c,spot.gx,spot.gz,field.ground,M.pos));}}
      onPointerDown={e => { if (reveal) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = 0; pinch.current = dist(); }}
      onPointerMove={e => { const last = pointers.current.get(e.pointerId); if (!last) return; pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size >= 2) { const d = dist(); if (pinch.current > 0 && d > 0) { const f = d / pinch.current; dragCam(c => ({ ...c, dist: Math.min(420, Math.max(25, c.dist / f)) })); } pinch.current = d; moved.current += 99; return; }
        const dx = e.clientX - last.x, dy = e.clientY - last.y; moved.current += Math.abs(dx) + Math.abs(dy); dragCam(c => ({ ...c, yaw: c.yaw - dx * 0.006, tilt: Math.max(c.standing?-1.2:0.04, Math.min(1.45, c.tilt + dy * 0.004)) })); }}
      onPointerUp={e => { const was = pointers.current.size; pointers.current.delete(e.pointerId); pinch.current = 0;
        if (was === 1 && moved.current < 6) { const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best: (typeof shapes.current)[number] | undefined, bd = Infinity;
          for (const q of shapes.current) { const d = Math.hypot(q.x - x, q.y - y); if (d < q.r * (q.kind === 'person' ? 1 : 1.4) && d - (q.kind === 'person' ? 100 : 0) < bd) { bd = d - (q.kind === 'person' ? 100 : 0); best = q; } }
          if (best) {
            const selected = best;
            const M = models.current, hit = selected.kind === 'person' ? M?.people.find(q => q.id === selected.id) : selected.kind === 'place' ? M?.places.find(q => q.id === selected.id) : undefined;
            if (hit && !cam.standing) setCam(c => ({ ...c, fx: hit.gx, fz: hit.gz, dist: Math.min(c.dist, selected.kind === 'person' ? 34 : 50) }));
            if (selected.kind === 'person') onPerson?.(selected.id);
            else onInquire?.(selected.id);
          }
        }
      }}

      onPointerCancel={e => { pointers.current.delete(e.pointerId); pinch.current = 0; }}
      data-wheel-zoom onWheel={e => reveal ? undefined : setCam(c => ({ ...c, dist: Math.min(420, Math.max(25, c.dist * (e.deltaY < 0 ? 0.9 : 1.1))) }))}>
      <canvas ref={glRef} aria-label="Territory" className="absolute inset-0 h-full w-full" />
      <canvas ref={overlay} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
    {reveal ? (busy && <span role="status" className="iso-opening-status">Shaping this ground…</span>) : <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <Button variant="ghost" size="icon" title="Back to the globe" aria-label="Back to the globe" onClick={onBack}><ArrowLeft size={17} /></Button><Button variant="ghost" size="icon" title="Whole ground" aria-label="Whole ground" onClick={() => setCam(c => ({ yaw: c.yaw, tilt: 0.62, dist: 210 }))}><Maximize size={17} /></Button>
      {busy && <span role="status">Making this ground…</span>}{!compact && !busy && <span className="min-w-0 truncate opacity-80">{tip}</span>}

    </div>}
  </div>;
}
