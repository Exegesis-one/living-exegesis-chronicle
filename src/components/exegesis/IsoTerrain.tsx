import { useFrameUpdates, useFrameLatest } from '@/hooks/use-frame-updates';
import { useEffect, useMemo, useRef, useState } from 'react';
import { looksOf, lookAt, type Appearance } from '@/lib/native-appearance';
import type { NativeCivilization } from '@/lib/native-civilization';
import { unpackDetail, type Detail } from '@/lib/terrain-detail';
import { hostHolds, hostInit, hostMap } from '@/lib/world-host';
import { GlobeTerrain } from './GlobeTerrain';
import { personPlateOf } from '@/lib/native-person-plate';
import type { WoodblockPlate } from '@/lib/person-woodblock';
import { paintWoodblock } from '@/lib/paint-woodblock';
import { installWheelLock } from '@/lib/wheel-lock';
installWheelLock();
import { TerritoryList } from './TerritoryList';
import { TerritoryView } from './TerritoryView';
import { describeShelter, type Shelter } from '@/lib/native-shelter';
import { Button } from '@/components/ui/button';

/** The world's tile map (scripts/bake-worlds.ts, ALL=1 writes /worlds/map-<seed>.json), drawn isometrically. Read-only: nothing here is evidence, it is a view of the baked ground. */
export interface Snap { w: number; h: number; seaLevel: number; covers: string[]; layers: string[]; height: number[]; cover: number[]; river: number[]; cliff: number[]; strata: number[]; sea: number[]; wet: number[]; temp: number[]; rain: number[];
  sites: { id: string; tx: number; ty: number; name?: string }[]; people: { id: string; site: string; tx: number; ty: number }[] }
export const COL: Record<string, [number, number, number]> = { sea: [40, 84, 140], ice: [235, 240, 245], tundra: [150, 160, 140], boreal: [40, 90, 70], forest: [50, 120, 55], grass: [130, 170, 70], steppe: [180, 170, 95], shrub: [150, 140, 80], savanna: [190, 170, 70], rainforest: [15, 90, 40], desert: [220, 195, 130], saltflat: [235, 230, 220], rock: [120, 115, 110], alpine: [190, 190, 200], wetland: [70, 130, 150], barrens: [70, 60, 60] };
export const SPR = 2.3; // sprites are drawn larger than a tile so people and shelters read at the same zoom as the ground
export const shade = (c: [number, number, number], k: number) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;

/** The fine ground saved beside a world (scripts/bake-detail.ts), when there is one; the globe falls back to the coarse map without it. */
export function useDetail(seed: number | undefined) {
  const [d, setD] = useState<Detail | null>(null);
  useEffect(() => { let live = true; setD(null); if (seed === undefined || typeof DecompressionStream === 'undefined') return;
    fetch(`/worlds/detail-${seed}.map`).then(async r => { if (!r.ok || !r.body) return null; const buf = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip') as unknown as TransformStream<Uint8Array, Uint8Array>)).arrayBuffer()); return unpackDetail(buf); })
      .then(x => { if (live && x) setD(x); }).catch(() => {}); return () => { live = false; }; }, [seed]);
  return d;
}
/** The world's tile map: the baked file if this seed has one, else made from the world itself in the background worker (a world generated on this page). */
export function useWorldMap(seed: number, world?: NativeCivilization) {
  const [map, setMap] = useState<Snap | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`/worlds/map-${seed}.json`).then(r => r.ok ? r.json() : null).catch(() => null).then(async j => {
      if (!live) return; if (j) { setMap(j as Snap); return; }
      if (!world) return; try { if (!hostHolds(world) && !(await hostInit(world))) return; const m = await hostMap<Snap>(); if (live && m) setMap(m); } catch { /* no map: the old atlas stays */ }
    });
    return () => { live = false; };
  }, [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  return map;
}

/** The people and what they have made, as the world recorded them: shelters appear when first lived in and gain a windbreak, wall, roof, hearth at the ticks the records give. Homes are where people live now. */
export interface Stand { shelter: Shelter; features: string[] }
export interface Folk { id: string; name: string; tx: number; ty: number; home?: Shelter; /** how they look at this tick (native-appearance.ts) */ app?: Appearance; plate?: WoodblockPlate }
/** Records kept by someone who lives in this shelter, as of tick t (native-keeps.ts): shown as a prop standing by the door. */
const keepsAt = (w: NativeCivilization, shelterId: string, t: number): string[] => [...new Set((w.keeps ?? []).filter(k => k.tick <= t && w.people.find(p => p.id === k.by)?.home === shelterId).map(k => `keep:${k.medium}`))];
const stateAt = (w: NativeCivilization, t: number) => {
  const when = new Map<string, number>(); for (const r of w.records) if (r.process.includes(' made at a ')) when.set(r.id, r.step);
  const out: Stand[] = []; for (const s of Object.values(w.shelters?.at ?? {})) { if (s.since > t) continue; out.push({ shelter: s, features: [...s.features.filter(f => (when.get(`${s.id}:${f}`) ?? 0) <= t), ...keepsAt(w, s.id, t)] }); }
  return out;
};
/** Draws the places and people the same way on the flat view and the globe: `base` gives a tile's ground point on screen, `k` the size of one tile there, `depth` orders far to near. */
export function drawPlaces(ctx: CanvasRenderingContext2D, stands: Stand[], folk: Folk[], personId: string | undefined, base: (tx: number, ty: number) => [number, number], k: number, depth: (tx: number, ty: number) => number) {
    // Places first, back to front, so nearer ones cover farther.
  const order = [...stands].sort((a, b) => depth(a.shelter.tx, a.shelter.ty) - depth(b.shelter.tx, b.shelter.ty));
  for (const { shelter: sl, features } of order) {
    const [x, y] = base(sl.tx, sl.ty), u = k * SPR, has = (f: string) => features.includes(f);
    if (sl.kind === 'overhang') { ctx.fillStyle = '#55504a'; ctx.beginPath(); ctx.moveTo(x - 5 * u, y); ctx.lineTo(x - 4 * u, y - 5 * u); ctx.lineTo(x + 6 * u, y - 3.5 * u); ctx.lineTo(x + 5 * u, y); ctx.fill(); ctx.fillStyle = '#17140f'; ctx.fillRect(x - 3 * u, y - 2.6 * u, 7 * u, 2.6 * u); }
    else if (sl.kind === 'cave') { ctx.fillStyle = '#6d675f'; ctx.beginPath(); ctx.moveTo(x - 6 * u, y); ctx.lineTo(x - 3 * u, y - 7 * u); ctx.lineTo(x + 4 * u, y - 7 * u); ctx.lineTo(x + 6 * u, y); ctx.fill(); ctx.fillStyle = '#0b0a08'; ctx.beginPath(); ctx.ellipse(x, y - 1.8 * u, 2.6 * u, 3.4 * u, 0, 0, 7); ctx.fill(); }
    else if (sl.kind === 'hollow') { ctx.fillStyle = '#4a3a28'; ctx.fillRect(x - 1.7 * u, y - 7 * u, 3.4 * u, 7 * u); ctx.fillStyle = '#2f6b34'; ctx.beginPath(); ctx.arc(x, y - 8.5 * u, 4.2 * u, 0, 7); ctx.fill(); ctx.fillStyle = '#0b0a08'; ctx.fillRect(x - 0.7 * u, y - 3.6 * u, 1.4 * u, 2 * u); }
    else if (sl.kind === 'burrow') { ctx.fillStyle = '#7a5f3c'; ctx.beginPath(); ctx.ellipse(x, y - 0.8 * u, 4 * u, 2.2 * u, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#0b0a08'; ctx.beginPath(); ctx.arc(x, y - 0.8 * u, 1 * u, 0, 7); ctx.fill(); }
    else if (sl.kind === 'thicket') { ctx.fillStyle = '#3d6a2c'; for (const [dx, dy] of [[-2, 0], [1.5, -1], [0, -2.6]] as const) { ctx.beginPath(); ctx.arc(x + dx * u, y + dy * u - 1.5 * u, 2.4 * u, 0, 7); ctx.fill(); } }
    else if (!has('wall') && !has('roof')) { ctx.strokeStyle = '#7c6a4a'; ctx.lineWidth = Math.max(1, u * 0.7); ctx.beginPath(); ctx.moveTo(x - 4 * u, y - 0.5 * u); ctx.lineTo(x - 2 * u, y - 3 * u); ctx.lineTo(x + 1 * u, y - 0.8 * u); ctx.lineTo(x + 3 * u, y - 3.2 * u); ctx.stroke(); }
    // What has been made over the place, in the order it was made.
    if (sl.kind !== 'built' && has('windbreak')) { ctx.strokeStyle = '#7c6a4a'; ctx.lineWidth = Math.max(1, u * 0.7); ctx.beginPath(); ctx.moveTo(x - 7 * u, y + 0.5 * u); ctx.lineTo(x + 7 * u, y + 0.5 * u); ctx.stroke(); }
    if (has('bedding')) { ctx.fillStyle = '#d9c98a'; ctx.beginPath(); ctx.ellipse(x, y + 1.2 * u, 3.2 * u, 1.2 * u, 0, 0, 7); ctx.fill(); }
    if (has('wall')) { const stone = sl.materials.includes('stone'); ctx.fillStyle = stone ? '#8a8479' : '#8c6a3f'; ctx.fillRect(x - 4.5 * u, y - 5 * u, 9 * u, 5 * u); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x + 0.5 * u, y - 3.2 * u, 2 * u, 3.2 * u); }
    if (has('roof')) { ctx.fillStyle = sl.materials.includes('thatch') ? '#b99a4e' : '#6b4f33'; ctx.beginPath(); ctx.moveTo(x - 6 * u, y - 5 * u); ctx.lineTo(x, y - 10 * u); ctx.lineTo(x + 6 * u, y - 5 * u); ctx.fill(); }
    // A hall is wider, with a ridge post at each gable; a workshop has an open lean-to and a work post out front.
    if (sl.kind === 'hall') { ctx.fillStyle = sl.materials.includes('stone') ? '#8a8479' : '#8c6a3f'; ctx.fillRect(x - 8 * u, y - 6 * u, 16 * u, 6 * u); ctx.fillStyle = sl.materials.includes('thatch') ? '#b99a4e' : '#6b4f33'; ctx.beginPath(); ctx.moveTo(x - 10 * u, y - 6 * u); ctx.lineTo(x - 7 * u, y - 12 * u); ctx.lineTo(x + 7 * u, y - 12 * u); ctx.lineTo(x + 10 * u, y - 6 * u); ctx.fill(); ctx.fillStyle = '#17140f'; ctx.fillRect(x - 1.5 * u, y - 3.5 * u, 3 * u, 3.5 * u); ctx.strokeStyle = '#3b2c1c'; ctx.lineWidth = Math.max(1, u * 0.6); ctx.beginPath(); ctx.moveTo(x - 7 * u, y - 12 * u); ctx.lineTo(x - 7 * u, y - 14 * u); ctx.moveTo(x + 7 * u, y - 12 * u); ctx.lineTo(x + 7 * u, y - 14 * u); ctx.stroke(); }
    if (sl.kind === 'workshop') { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - 4.5 * u, y - 4.2 * u, 4 * u, 4.2 * u); ctx.strokeStyle = '#3b2c1c'; ctx.lineWidth = Math.max(1, u * 0.6); ctx.beginPath(); ctx.moveTo(x + 7 * u, y + 0.5 * u); ctx.lineTo(x + 7 * u, y - 4 * u); ctx.moveTo(x + 5.5 * u, y - 3 * u); ctx.lineTo(x + 8.5 * u, y - 3 * u); ctx.stroke(); }
    if (has('hearth')) { ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.arc(x + 6 * u, y + 0.4 * u, 1.3 * u, 0, 7); ctx.fill(); }
  }
  // People stand in front of their own door; several at one place stand side by side.
  const seen = new Map<string, number>();
  for (const q of folk) {
    const key = `${q.tx}:${q.ty}`, c = seen.get(key) ?? 0; seen.set(key, c + 1);
    const [x0, y0] = base(q.tx, q.ty), u = k * SPR, x = x0 + (c % 4 - 1.5) * 3 * u + (q.home ? 0 : 0), y = y0 + 2.2 * u + Math.floor(c / 4) * 2.4 * u, me = q.id === personId;
    if (me) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y - 3 * u, 4 * u, 0, 7); ctx.stroke(); }
    drawFigure(ctx, x, y, u, q.plate);
  }
}

const figurePrints = new WeakMap<WoodblockPlate, HTMLCanvasElement>();
/** Cache the real body plan once, not a stock human stamped every frame. */
export function drawFigure(ctx: CanvasRenderingContext2D, x: number, y: number, u: number, plate: WoodblockPlate | undefined) {
  if (!plate) return;
  let sprite = figurePrints.get(plate);
  if (!sprite) {
    sprite = document.createElement('canvas'); sprite.width = 112; sprite.height = 144;
    const brush = sprite.getContext('2d'); if (!brush) return;
    paintWoodblock(brush, 112, 144, plate);
    figurePrints.set(plate, sprite);
  }
  ctx.drawImage(sprite, x - 3.1 * u, y - 7 * u, 6.2 * u, 7.8 * u);
}

/** What stood and who lived there at tick T, from the world record. */
export function usePlaces(map: Snap, world: NativeCivilization | undefined, T: number) {
  const stands: Stand[] = useMemo(() => world ? stateAt(world, T) : [], [world, T]);
  const folk: Folk[] = useMemo(() => {
    if (!world) return [];
    const looks = looksOf(world, map as unknown as { w: number; temp: number[]; sites: { id: string; tx: number; ty: number }[] }), sh = new Map(stands.map(x => [x.shelter.id, x.shelter])), site = new Map(map.sites.map(x => [x.id, x]));
    return world.people.filter(p => (p.bornAt ?? 0) <= T && (p.diedAt === undefined || p.diedAt > T)).flatMap(p => {
      const home: Shelter | undefined = p.home ? sh.get(p.home) : undefined, at: { tx: number; ty: number } | undefined = home ?? site.get(p.siteId); if (!at) return [];
      const plate = personPlateOf(world, p, looks.get(p.id), T);
      return [{ id: p.id, name: p.name, tx: at.tx, ty: at.ty, ...(plate ? { plate } : {}), app: lookAt(p, looks.get(p.id), T), ...(home ? { home } : {}) }];
    });
  }, [world, stands, map, T]);
  return { stands, folk };
}

/** The busiest settlement on the light map, so the game opens standing on that ground rather than on the whole globe. */
function busiestSpot(map: Snap): { tx: number; ty: number; standing: boolean } | null {
  const pts: { tx: number; ty: number }[] = map.people.length ? map.people : map.sites; if (!pts.length) return null;
  let best = pts, top = 0;
  for (const q of pts) { const near = pts.filter(o => Math.abs(o.tx - q.tx) + Math.abs(o.ty - q.ty) <= 12); if (near.length > top) { top = near.length; best = near; } }
  return { tx: Math.round(best.reduce((a, q) => a + q.tx, 0) / best.length), ty: Math.round(best.reduce((a, q) => a + q.ty, 0) / best.length), standing: true };
}

/** The terrain view: a globe (turn it with one finger, pinch to zoom) or the flat isometric ground, with the same people, shelters and time slider. */
export function IsoTerrain({ map, world, personId, onPerson, onInquire, compact = false }: { map: Snap; world?: NativeCivilization; personId?: string; onPerson?: (id: string) => void; onInquire?: (id: string) => void; compact?: boolean }) {
  const [tick, setTick] = useState<number | null>(null), T = tick ?? world?.ticks ?? 0, [flat, setFlat] = useState(false), [place, setPlace] = useState<{ tx: number; ty: number; standing?:boolean } | null>(() => busiestSpot(map));
  const { stands, folk } = usePlaces(map, world, T), detail = useDetail(world?.descent.seed);
  // Opens close in on the most populated settlement, so only that ground has to load; "Whole world" widens it again.
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (!world) return; const key = personId ?? ''; if (opened.current === key) return; const pts: { tx: number; ty: number }[] = folk.length ? folk : stands.map(x => x.shelter); if (!pts.length) return;
    opened.current = key; const first = personId ? folk.find(q => q.id === personId) : undefined;
    if (first) { setPlace({ tx: first.tx, ty: first.ty, standing: true }); return; } // the person already chosen (at the start, the eldest) is the ground to open on
    let best = pts, top = 0;
    for (const q of pts) { const near = pts.filter(o => Math.abs(o.tx - q.tx) + Math.abs(o.ty - q.ty) <= 12); if (near.length > top) { top = near.length; best = near; } }
    setPlace({ tx: Math.round(best.reduce((a, q) => a + q.tx, 0) / best.length), ty: Math.round(best.reduce((a, q) => a + q.ty, 0) / best.length), standing: true });
  }, [world, folk, stands, personId]);
  const props = { onEnter: (tx: number, ty: number) => setPlace({ tx, ty, standing:true }), map, stands, folk, ...(detail ? { detail } : {}), ...(world ? { world } : {}), ...(personId ? { personId } : {}), ...(onPerson ? { onPerson } : {}) };
  return <div className="w-full">
    {place ? <TerritoryView groundEntry={place.standing??false} map={map} {...(world ? { world } : {})} tx={place.tx} ty={place.ty} stands={stands} folk={folk} {...(personId ? { personId } : {})} {...(onPerson ? { onPerson } : {})} onInquire={onInquire} compact={compact} onBack={() => setPlace(null)} /> : flat ? <FlatTerrain {...props} /> : <GlobeTerrain {...props} />}
    {!place && <div className="flex flex-wrap items-start gap-2"><Button variant="ghost" onClick={() => setFlat(f => !f)}>{flat ? 'Globe' : 'Flat'}</Button><TerritoryList map={map} onEnter={(tx, ty) => setPlace({ tx, ty })} /></div>}
    {!compact && world && world.ticks > 0 && <label className="mt-2 flex items-center gap-3 text-sm"><span className="whitespace-nowrap">Tick {T}</span>
      <input type="range" min={0} max={world.ticks} step={Math.max(1, Math.round(world.ticks / 400))} value={T} onChange={e => setTick(Number(e.target.value) >= world.ticks ? null : Number(e.target.value))} className="w-full" aria-label="Time" /></label>}
  </div>;
}

export interface TerrainProps { map: Snap; world?: NativeCivilization; personId?: string; onPerson?: (id: string) => void; stands: Stand[]; folk: Folk[]; detail?: Detail; onEnter?: (tx: number, ty: number) => void }
function FlatTerrain({ map, world, personId, onPerson, stands, folk, onEnter }: TerrainProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState({ rot: 0, zoom: 1, ox: 0, oy: 0 }), [tip, setTip] = useState('');
  const panView = useFrameUpdates(setView);
  const drag = useRef<{ x: number; y: number } | null>(null), tapTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>()=>{if(tapTimer.current)clearTimeout(tapTimer.current);},[]);
  const n = map.w, TW = 14, TH = 7, Z = 110;
  // Zoom 1 fits the whole map in the canvas; the base of the map's diamond sits so the tallest ground is just inside the top.
  const frame = (W: number, H: number, zoom: number) => { const fit = Math.min(W / (n * TW * 1.04), H / ((n * TH + Z) * 1.04)), k = fit * zoom; return { k, top: (H - (n * TH + Z) * k) / 2 + Z * k }; };
  // Rotating by quarter turns changes which tile is drawn where; (i, j) are screen-grid coordinates, (x, y) the map's.
  const toMap = (i: number, j: number, rot: number): [number, number] => rot === 0 ? [i, j] : rot === 1 ? [j, n - 1 - i] : rot === 2 ? [n - 1 - i, n - 1 - j] : [n - 1 - j, i];
  const toGrid = (x: number, y: number, rot: number): [number, number] => rot === 0 ? [x, y] : rot === 1 ? [n - 1 - y, x] : rot === 2 ? [n - 1 - x, n - 1 - y] : [y, n - 1 - x];
  useEffect(() => {
    const cv = ref.current; if (!cv) return; const ctx = cv.getContext('2d'); if (!ctx) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#12161e'; ctx.fillRect(0, 0, W, H);
    const { k, top } = frame(W, H, view.zoom), px = (i: number, j: number, z: number): [number, number] => [W / 2 + view.ox + (i - j) * TW / 2 * k, top + view.oy + ((i + j) * TH / 2 - z) * k];
    const ground = (idx: number) => map.sea[idx] ? 0.1 * Z : map.height[idx]! * Z;
    for (let s = 0; s < 2 * n - 1; s++) for (let j = 0; j < n; j++) {
      const i = s - j; if (i < 0 || i >= n) continue;
      const [mx, my] = toMap(i, j, view.rot), idx = my * n + mx, z = ground(idx), c = COL[map.covers[map.cover[idx]!]!] ?? [90, 90, 90], lit = 0.78 + 0.45 * map.height[idx]!;
      const [x, y] = px(i, j, z), [, yb] = px(i, j, 0), hw = TW / 2 * k, hh = TH / 2 * k;
      ctx.fillStyle = shade(c, lit * 0.55); ctx.beginPath(); ctx.moveTo(x - hw, y + hh); ctx.lineTo(x, y + 2 * hh); ctx.lineTo(x, yb + 2 * hh); ctx.lineTo(x - hw, yb + hh); ctx.fill();
      ctx.fillStyle = shade(c, lit * 0.72); ctx.beginPath(); ctx.moveTo(x + hw, y + hh); ctx.lineTo(x, y + 2 * hh); ctx.lineTo(x, yb + 2 * hh); ctx.lineTo(x + hw, yb + hh); ctx.fill();
      ctx.fillStyle = map.river[idx] && !map.sea[idx] ? shade([70, 130, 200], 1) : shade(c, lit); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + hw, y + hh); ctx.lineTo(x, y + 2 * hh); ctx.lineTo(x - hw, y + hh); ctx.fill();
      if (map.cliff[idx] && !map.sea[idx]) { ctx.strokeStyle = 'rgba(20,20,24,.55)'; ctx.lineWidth = 1; ctx.stroke(); }
    }
    const mark = (tx: number, ty: number, r: number, fill: string) => { const [i, j] = toGrid(tx, ty, view.rot), [x, y] = px(i, j, ground(ty * n + tx) + 6), h = TH / 2 * k; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y + h, r * k, 0, 7); ctx.fill(); };
    const base = (tx: number, ty: number): [number, number] => { const [i, j] = toGrid(tx, ty, view.rot), [x, y] = px(i, j, ground(ty * n + tx)); return [x, y + TH / 2 * k]; };
    if (!world) { for (const st of map.sites) mark(st.tx, st.ty, 4.5, '#f05a4a'); for (const q of map.people) mark(q.tx, q.ty, 2, '#ffe35a'); return; }
    drawPlaces(ctx, stands, folk, personId, base, k, (tx, ty) => { const [i, j] = toGrid(tx, ty, view.rot); return i + j; });
  }, [map, view, world, stands, folk, personId]);
  // Opens on the people: the view centres on where they and their shelters are, close enough to read them.
  const focus = () => {
    const cv = ref.current; if (!cv) return; const pts = [...folk, ...stands.map(x => x.shelter)]; if (!pts.length) { setView({ rot: 0, zoom: 1, ox: 0, oy: 0 }); return; }
    const W = cv.clientWidth, H = cv.clientHeight, zoom = 4.5, { k, top } = frame(W, H, zoom), rot = view.rot;
    let si = 0, sj = 0, sz = 0; for (const q of pts) { const [i, j] = toGrid(q.tx, q.ty, rot); si += i; sj += j; sz += map.sea[q.ty * n + q.tx] ? 0.1 * Z : map.height[q.ty * n + q.tx]! * Z; }
    si /= pts.length; sj /= pts.length; sz /= pts.length;
    setView({ rot, zoom, ox: -(si - sj) * TW / 2 * k, oy: H / 2 - top - ((si + sj) * TH / 2 - sz) * k });
  };
  const focused = useRef('');
  useEffect(() => { if (world && focused.current !== `${map.w}:${folk.length > 0}`) { focused.current = `${map.w}:${folk.length > 0}`; focus(); } }, [world, folk.length, map]); // eslint-disable-line react-hooks/exhaustive-deps
  const moved = useRef(0);
  // A tap on a person selects them; a tap on a built or natural shelter says what it is and who lives there.
  const tap = (e: React.PointerEvent) => {
    const cv = ref.current; if (!cv || !world) return; const r = cv.getBoundingClientRect(), W = r.width, H = r.height, { k, top } = frame(W, H, view.zoom), u = k * SPR;
    const sx = e.clientX - r.left, sy = e.clientY - r.top, spot = (tx: number, ty: number): [number, number] => { const [i, j] = toGrid(tx, ty, view.rot), z = map.sea[ty * n + tx] ? 0.1 * Z : map.height[ty * n + tx]! * Z; return [W / 2 + view.ox + (i - j) * TW / 2 * k, top + view.oy + ((i + j) * TH / 2 - z) * k + TH / 2 * k]; };
    const seen = new Map<string, number>(); let bestP = '', bd = (14 * Math.max(1, k * 1.2)) ** 2;
    for (const q of folk) { const key = `${q.tx}:${q.ty}`, c = seen.get(key) ?? 0; seen.set(key, c + 1); const [x0, y0] = spot(q.tx, q.ty), x = x0 + (c % 4 - 1.5) * 3 * u, y = y0 + 2.2 * u + Math.floor(c / 4) * 2.4 * u - 2.6 * u, d = (x - sx) ** 2 + (y - sy) ** 2; if (d < bd) { bd = d; bestP = q.id; } }
    if (bestP) { onPerson?.(bestP); const q = folk.find(x => x.id === bestP); setTip(`${q?.name ?? ''}${q?.home ? ` · lives in a ${describeShelter(q.home)}` : ''}`); return; }
    let bestS: Stand | undefined, bs = (16 * Math.max(1, k * 1.2)) ** 2; for (const st of stands) { const [x, y] = spot(st.shelter.tx, st.shelter.ty), d = (x - sx) ** 2 + (y - 4 * u - sy) ** 2; if (d < bs) { bs = d; bestS = st; } }
    if (bestS) { const live = folk.filter(q => q.home?.id === bestS!.shelter.id).map(q => q.name); setTip(`${describeShelter({ ...bestS.shelter, features: bestS.features })} · since ${bestS.shelter.since}${live.length ? ` · ${live.join(', ')}` : ''}`); }
  };
  const pick = (e: { clientX: number; clientY: number }) => {
    const cv = ref.current; if (!cv) return; const r = cv.getBoundingClientRect(), W = r.width, H = r.height, { k, top } = frame(W, H, view.zoom);
    const sx = e.clientX - r.left - W / 2 - view.ox, sy = e.clientY - r.top - top - view.oy; let best = '', bd = 1e9;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [mx, my] = toMap(i, j, view.rot), idx = my * n + mx, z = map.sea[idx] ? 0.1 * Z : map.height[idx]! * Z, x = (i - j) * TW / 2 * k, y = ((i + j) * TH / 2 - z) * k + TH / 2 * k, d = (x - sx) ** 2 + (y - sy) ** 2 * 4;
      if (d < bd) { bd = d; best = `${map.covers[map.cover[idx]!]}${map.river[idx] && !map.sea[idx] ? ' · river' : ''}${map.cliff[idx] ? ' · cliff' : ''} · ${map.layers[map.strata[idx]!] ?? ''} · height ${(map.height[idx]! * 100) | 0}`; } }
    setTip(best);
  };
  const hover = useFrameLatest((clientX: number, clientY: number) => pick({ clientX, clientY }));
  return <div className="w-full">
    <canvas ref={ref} aria-label="Isometric terrain" className="h-[34rem] w-full touch-none cursor-grab rounded border border-ink bg-[#12161e]"
      onDoubleClick={e=>{e.preventDefault();if(tapTimer.current)clearTimeout(tapTimer.current);const cv=ref.current;if(!cv||!onEnter)return;const r=cv.getBoundingClientRect(),{k,top}=frame(r.width,r.height,view.zoom),sx=e.clientX-r.left,sy=e.clientY-r.top;let hit:{tx:number;ty:number}|undefined;
        // Frontmost diamond wins, in the same painter order as the map.
        for(let sum=0;sum<2*n-1;sum++)for(let j=0;j<n;j++){const i=sum-j;if(i<0||i>=n)continue;const [tx,ty]=toMap(i,j,view.rot),idx=ty*n+tx,z=map.sea[idx] ? .1*Z : (map.height[idx]??0)*Z,x=r.width/2+view.ox+(i-j)*TW/2*k,y=top+view.oy+((i+j)*TH/2-z)*k+TH/2*k;if(Math.abs(sx-x)/(TW/2*k)+Math.abs(sy-y)/(TH/2*k)<=1)hit={tx,ty};}
        if(hit)onEnter(hit.tx,hit.ty);}}
      onPointerDown={e => { moved.current = 0; drag.current = { x: e.clientX, y: e.clientY }; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={e => { if (drag.current) { const d = drag.current; drag.current = { x: e.clientX, y: e.clientY }; moved.current += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y); const ddx = e.clientX - d.x, ddy = e.clientY - d.y; panView(v => ({ ...v, ox: v.ox + ddx, oy: v.oy + ddy })); } else hover(e.clientX, e.clientY); }}
      onPointerUp={e => { drag.current = null; if (moved.current < 6) {if(tapTimer.current)clearTimeout(tapTimer.current);tapTimer.current=setTimeout(()=>tap(e),260);} }}
      data-wheel-zoom onWheel={e => setView(v => ({ ...v, zoom: Math.min(6, Math.max(0.6, v.zoom * (e.deltaY < 0 ? 1.1 : 0.9))) }))} />
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <Button variant="ghost" onClick={() => setView(v => ({ ...v, rot: (v.rot + 3) % 4 }))}>Turn left</Button>
      <Button variant="ghost" onClick={() => setView(v => ({ ...v, rot: (v.rot + 1) % 4 }))}>Turn right</Button>
      <Button variant="ghost" onClick={() => setView({ rot: 0, zoom: 1, ox: 0, oy: 0 })}>Whole world</Button>
      {world && <Button variant="ghost" onClick={focus}>People</Button>}
      <span className="min-w-0 truncate opacity-80">{tip}</span>
    </div>
  </div>;
}
