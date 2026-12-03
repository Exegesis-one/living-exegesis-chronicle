import { useEffect, useRef, useState } from 'react';
import { territoryOf, type Territory } from '@/lib/native-territory';
import { cropFromPack } from '@/lib/view-load';
import { sceneryOf, sceneryBuild } from '@/lib/territory-scenery';
import { nativeConcepts } from '@/lib/native-civilization';
import { rockExpression } from '@/lib/landscape-material';
import { ISO, VIEW, BLOCKS, BLOCK, isometricTiles, isometricTileSteps, isoPoint, passageBetween, spriteStep, type IsoTile } from '@/lib/isometric-scene';
import { plotsAround } from '@/lib/tended-fields';
import { hasAccess } from '@/lib/native-ecology';
import { WEAR, tripsOf, wearGrid } from '@/lib/worn-paths';
import { organismSprites, personSprites, type Sprite } from '@/lib/isometric-sprites';
import { earthHumanSprites, HEADINGS } from '@/lib/earth-human-sprites';
import { paintWall, paintLip, paintFall } from '@/lib/iso-wall-art';
import { paintPlant } from '@/lib/iso-tree-art';
import { buildPhenotypes } from '@/lib/organism-phenotype';
import { PIXEL, pixelate, bakeIsometricLayer, composeIsometricDepth } from '@/lib/cached-isometric-layer';
import { buildingPlan, paintIsometricBuilding } from '@/lib/isometric-architecture';
import { builderTechniques, techRoots, homeWealth } from '@/lib/building-grammar';
import { problemsAt } from '@/lib/native-technique';
import { phenotypeOf } from '@/lib/organism-phenotype';
import { organismPigment } from '@/lib/organism-expression';
import { USE } from '@/lib/native-uses';
import { paintIsometricProp } from '@/lib/isometric-props';
import { tileMarks } from '@/lib/tile-history';
import { FULL_REVEAL } from '@/lib/territory-motion';
import { COL, drawPlaces } from './IsoTerrain';
import { SETTLEMENT_ZOOM, FRAME_SPAN } from '@/lib/settlement-opening';
import { sceneReferent } from './scene-inquiry';
import { addPigmentStops, pigmentCss, pigmentTone } from '@/lib/color-gradation';
import { leadingAct } from '@/lib/work-route';
import { alongSchedule, scheduleOf, type Leg, type Doing } from '@/lib/day-schedule';
import { groundAtPoint, keyboardDirection, moveOnGround, nearestDry, walkingRoute, type ExplorationRef, type ExplorationState, type WorldPoint, walkBlocked } from '@/lib/player-navigation';
import type { TerritoryViewProps } from './TerritoryView';

type Box = { x: number; y: number; w: number; h: number };
type Raster = { image: HTMLCanvasElement; x: number; y: number; w: number; h: number };
type Layer = Box & { depth: number; paint: (ctx: CanvasRenderingContext2D) => void; /** a picture already made and shared (the tile kit), so no canvas is built for this layer */ ready?: Raster; /** names a picture that depends on nothing but this text, so it is made once and reused wherever and whenever the same thing is drawn again (neighbouring screens share most of their plants) */ key?: string; id?: string; kind?: 'thing' | 'place'; waterTile?: IsoTile };
type CachedLayer = Omit<Layer, 'paint' | 'ready'> & { image: HTMLCanvasElement };
type Walker = { id: string; person: boolean; gx: number; gz: number; height: number; phase: number; frames: Sprite[]; legs?: Leg[]; home?: WorldPoint };
type PlayerArt = Omit<Walker, 'gx' | 'gz'>;
type Scene = { t: Territory; tiles: IsoTile[]; grid: Map<string, IsoTile>; layers: CachedLayer[]; walkers: Walker[]; playerArt?: PlayerArt; box: Box; ground: (x: number, z: number) => number; point: (x: number, z: number) => [number, number] };
/** How close (scene units) something must be to the walker to be highlighted for investigation. */
const REACH = 70;
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const rgb = (c: readonly number[], k = 1) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(' ')})`;
const PLAY_COVER_COLORS: Record<string, [number, number, number]> = {
  sea: [30, 92, 139], ice: [202, 222, 215], tundra: [120, 151, 107], boreal: [30, 112, 63],
  forest: [42, 137, 61], grass: [138, 190, 64], steppe: [183, 170, 75], shrub: [111, 154, 62],
  savanna: [206, 156, 67], rainforest: [25, 110, 62], desert: [211, 151, 91], saltflat: [215, 207, 178],
  rock: [76, 82, 100], alpine: [164, 181, 194], wetland: [32, 139, 145], barrens: [70, 62, 71],
};
const playStone = (color: readonly number[]) => [color[0]! * .62 + 12, color[1]! * .7 + 17, color[2]! * .82 + 31];
const polygon = (pts: readonly (readonly number[])[]) => { const p = new Path2D(); pts.forEach((q, i) => { if (i) p.lineTo(q[0] ?? 0, q[1] ?? 0); else p.moveTo(q[0] ?? 0, q[1] ?? 0); }); p.closePath(); return p; };
/** Block view on unless the address says blocks=0 (the older flat-topped view). */
if (typeof location !== 'undefined') BLOCKS.on = !/[?&]blocks=0\b/.test(location.search);
/** A small mark over someone who has stopped to do something, so what they are at can be read: tools (work), a flame (cooking), two heads (calling on someone), a heart (family). */
function paintDoing(ctx: CanvasRenderingContext2D, doing: Doing, x: number, y: number, paper: string, ink: string, red: string) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.7, 1.7); ctx.translate(-x, -y); ctx.lineWidth = 1.4; ctx.strokeStyle = ink; ctx.fillStyle = paper; ctx.beginPath(); ctx.arc(x, y - 5, 7, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = doing === 'cook' ? '#e07a1f' : red; ctx.strokeStyle = ink; ctx.lineWidth = 1;
  if (doing === 'cook') { ctx.beginPath(); ctx.moveTo(x, y - 11); ctx.quadraticCurveTo(x + 4.5, y - 6, x + 2, y - 2); ctx.quadraticCurveTo(x, y - 3.5, x - 2, y - 2); ctx.quadraticCurveTo(x - 4.5, y - 6, x, y - 11); ctx.fill(); ctx.stroke(); }
  else if (doing === 'family') { ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.bezierCurveTo(x - 6, y - 6, x - 3, y - 11, x, y - 8); ctx.bezierCurveTo(x + 3, y - 11, x + 6, y - 6, x, y - 2); ctx.fill(); ctx.stroke(); }
  else if (doing === 'visit') { for (const dx of [-2.6, 2.6]) { ctx.beginPath(); ctx.arc(x + dx, y - 7, 1.8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + dx, y - 3, 2.4, Math.PI, 0); ctx.fill(); } }
  else { ctx.beginPath(); ctx.moveTo(x - 3.5, y - 2); ctx.lineTo(x + 3, y - 9); ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 1, y - 10); ctx.lineTo(x + 5, y - 8); ctx.lineTo(x + 3, y - 6); ctx.fill(); }
  ctx.restore();
}
const depthOf = (gx: number, gz: number) => BLOCKS.on ? (gx + gz) / ISO.stride : gz / ISO.stride;
const diamond = (x: number, y: number, pad = 0) => { const p = new Path2D(); if (BLOCKS.on) { p.moveTo(x, y - BLOCK.hh - pad); p.lineTo(x + BLOCK.hw + pad * 2, y); p.lineTo(x, y + BLOCK.hh + pad); p.lineTo(x - BLOCK.hw - pad * 2, y); p.closePath(); return p; } p.roundRect(x - VIEW.tile / 2 - pad, y - VIEW.depth / 2 - pad, VIEW.tile + pad * 2, VIEW.depth + pad * 2, 3); return p; };
const phaseOf = (id: string) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296 * Math.PI * 2; };
/** Ground tiles made so far, shared by every tile and every crop that draws the same thing: a world has a few hundred kinds of tile, not one per square. */
const tileKit = new Map<string, Raster>();
const chunky = (frames: Sprite[]): Sprite[] => PIXEL.on ? frames.map(f => ({ ...f, image: pixelate(f.image, PIXEL.small, true) })) : frames;
const facingCache = new Map<number, Sprite[]>();
/** The walker drawn facing one of HEADINGS ways, made once each and kept. */
const facingFrames = (d: number): Sprite[] => { let f = facingCache.get(d); if (!f) { f = chunky(earthHumanSprites(d)); facingCache.set(d, f); } return f; };
/** Ground units a second at full pace (the first version crossed 6, which felt slow once the view was zoomed out). */
const WALK_SPEED = 15;
/** Ground units walked for each change of foot: two poses, a calm gait rather than a flicker. */
const STRIDE = 3.5;
const WALK_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);

/** Scenery is rasterized once per scene. Each bitmap and walker composites once
 * in depth order: no vector repainting or moving overlap masks. */
/** Pictures made once and kept (see Layer.key). */
const layerMemo = new Map<string, { image: HTMLCanvasElement; dx: number; dy: number; w: number; h: number }>();
/** Prebaked crops, shared across mounts: a crop is computed once per world and reused. */
const crops = new Map<string, Promise<Territory>>();
function bakeCrop(coarse: TerritoryViewProps['map'], seed: number, cx: number, cy: number, span: number): Promise<Territory> {
  const key = `${seed}:${coarse.w}:${cx}:${cy}:${span}`, hit = crops.get(key); if (hit) return hit;
  const job = cropFromPack(coarse, seed, cx, cy, span).then(baked => baked ?? new Promise<Territory>((resolve, reject) => {
    const local = () => { try { resolve(territoryOf(coarse, seed, cx, cy, { span, n: span * 12 })); } catch (e) { reject(e); } };
    try {
      const worker = new Worker(new URL('../../lib/territory-worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<{ t: Territory }>) => { resolve(e.data.t); worker.terminate(); };
      worker.onerror = () => { worker.terminate(); local(); };
      worker.postMessage({ id: 1, coarse, seed, cx, cy, span, n: span * 12 });
    } catch { local(); }
  }));
  job.catch(() => crops.delete(key));
  if (crops.size > 48) crops.delete(crops.keys().next().value!);
  crops.set(key, job); return job;
}
export function SpriteTerrain({ map, world, seed: hint, tx, ty, stands, folk, personId, onPerson, onInquire, compact, reveal, full, paused = false, walkFirst = false, onWalk, exploration: sharedExploration }: TerritoryViewProps) {
  const cv = useRef<HTMLCanvasElement>(null), scene = useRef<Scene | null>(null), aheadScenes = useRef<{ deps: unknown[]; scenes: Map<string, Scene>; asked: Set<string>; busy: boolean }>({ deps: [], scenes: new Map(), asked: new Set(), busy: false }), aheadReq = useRef<((cx: number, cy: number) => void) | null>(null);
  const [terrain, setTerrain] = useState<Territory | null>(null), [ready, setReady] = useState(false), [error, setError] = useState(false);
  // The nearest thing within reach of the walker: highlighted, and opened by tapping it or the Investigate button (phones have no right-click).
  const [near, setNear] = useState<{ id: string; person: boolean } | null>(null), nearRef = useRef<{ id: string; person: boolean } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 }), [frame, setFrame] = useState({ cx: tx, cy: ty, span: FRAME_SPAN });
  const localExploration = useRef<ExplorationState | null>(null);
  const player: ExplorationRef = sharedExploration ?? localExploration;
  const lastSeen = useRef(new Map<string, { x: number; flip: boolean }>()), targets = useRef<(Box & { id: string; person: boolean })[]>([]), camera = useRef({ zoom: SETTLEMENT_ZOOM, x: 0, y: 0 });
  const walkCb = useRef(onWalk); walkCb.current = onWalk; const keys = useRef(new Set<string>()), tap = useRef<{ x: number; y: number } | null>(null), shifting = useRef(false), walking = useRef(false), facing = useRef(1), heading = useRef(0), stuck = useRef(0), replans = useRef(0), stride = useRef(0);
  const selected = useRef(personId); selected.current = personId;
  const seed = world?.descent.seed ?? hint ?? 0;
  const layersShown = reveal ?? FULL_REVEAL;
  // Quantize the opening's drawing changes, not its historical clock.
  const stage = Object.values(layersShown).map(v => Math.round(v * 12)).join(':');

  useEffect(() => {
    if (player.current && player.current.seed !== seed) player.current = null;
    if (reveal && !player.current) setFrame({ cx: tx, cy: ty, span: FRAME_SPAN });
  }, [seed, tx, ty, reveal, player]);

  useEffect(() => {
    let live = true;
    if (!terrain || terrain.span !== frame.span || Math.abs(terrain.x0 + terrain.span / 2 - .5 - frame.cx) > .01 || Math.abs(terrain.y0 + terrain.span / 2 - .5 - frame.cy) > .01) {
      if (!terrain) { setReady(false); setError(false); }
      shifting.current = true;
    }
    const done = (t: Territory) => { if (live) { setTerrain(t); shifting.current = false; } };
    const coarse = { ...map };
    const bake = (cx: number, cy: number) => bakeCrop(coarse, seed, cx, cy, frame.span);
    bake(frame.cx, frame.cy).then(done, () => { if (live) setError(true); shifting.current = false; });
    // Prebake the neighbouring crops in the background so walking past an edge swaps instantly: one at a time, with a pause between, so the page never freezes (eight at once did).
    const step = frame.span / 4, ring = ([[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]] as const).map(([dx, dy]) => [frame.cx + dx * step, frame.cy + dy * step] as const).filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < map.w && ny < map.h);
    void (async () => { for (const [nx, ny] of ring) { if (!live) return; await new Promise(r => setTimeout(r, 180)); if (!live) return; await bake(nx, ny).catch(() => {}); } })();
    return () => { live = false; };
  }, [map, seed, frame]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const el = cv.current; if (!el) return; const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => ro.disconnect(); }, []);

  useEffect(() => {
    if (reveal || paused) { keys.current.clear(); return; }
    const down = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const key = e.key.toLowerCase(); if (!WALK_KEYS.has(key)) return;
      keys.current.add(key); e.preventDefault(); walkCb.current?.();
    };
    const up = (e: KeyboardEvent) => { keys.current.delete(e.key.toLowerCase()); };
    const clear = () => keys.current.clear();
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', clear);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', clear); clear(); };
  }, [reveal, paused]);

  useEffect(() => {
    if (!terrain) return;
    const scope = cv.current?.closest('[data-play-screen]') ?? document.documentElement;
    const css = getComputedStyle(scope), token = (name: string) => css.getPropertyValue(name).trim();
    const ink = token('--ink'), paper = token('--paper'), water = token('--toca-water'), deep = token('--indigo');
    const buildingPalette = { ink, paper, wall: token('--toca-wall'), wallShade: token('--toca-wall-shade'), wood: token('--toca-wood'), woodDark: token('--toca-wood-dark'), mustard: token('--toca-mustard'), teal: token('--toca-teal'), vermilion: token('--vermilion') };
    const propPalette = { ink, paper, wood: buildingPalette.wood, woodDark: buildingPalette.woodDark, stone: buildingPalette.wallShade, water, fire: token('--toca-fire'), mustard: buildingPalette.mustard };
    let deadline = 0;
    const build = function* (terrain: Territory, ahead: boolean): Generator<void, Scene | null> {
    let tiles: IsoTile[] = []; { const it = isometricTileSteps(terrain); let r = it.next(); while (!r.done) { if (performance.now() > deadline) yield; r = it.next(); } tiles = r.value; }
    const grid = new Map(tiles.map(q => [`${q.i}:${q.j}`, q])), side = terrain.n / ISO.stride;
    // Standing in a stream he stands on its surface (not on the bed under it), so the water in front of him never covers his feet.
    const ground = (x: number, z: number) => { const q = grid.get(`${Math.max(0, Math.min(side - 1, Math.floor(x / ISO.stride)))}:${Math.max(0, Math.min(side - 1, Math.floor(z / ISO.stride)))}`); return (q ? Math.max(q.z, Number.isFinite(q.water) ? q.water : -Infinity) : 0) * layersShown.land; };
    const point = (x: number, z: number) => isoPoint(x / ISO.stride, z / ISO.stride, ground(x, z));
    const layers: Layer[] = [], walkers: Walker[] = [], kitTheme = [seed, ink, paper, water, deep, token('--toca-wood'), token('--toca-wood-dark'), token('--vermilion')].join('~');
    const cellOf = (sh: { tx: number; ty: number }): [number, number] => [Math.floor((sh.tx + .5 - terrain.x0) * terrain.S / ISO.stride), Math.floor((sh.ty + .5 - terrain.y0) * terrain.S / ISO.stride)];
    yield;
    const worn = world ? wearGrid(side, (i, j) => grid.get(`${i}:${j}`)?.z ?? 0, (i, j) => Number.isFinite(grid.get(`${i}:${j}`)?.water),
      tripsOf(world, stands.map(st => st.shelter)).map(t => ({ a: cellOf(t.from), b: cellOf(t.to), users: t.users })), ISO.terrace) : new Map();
    yield;
    const fields = new Map((world ? plotsAround(stands.filter(st => !['workshop', 'hall'].includes(st.shelter.kind)).map(st => {
      const rs = world.people.filter(p => p.diedAt === undefined && p.home === st.shelter.id), site = rs[0]?.siteId ?? '';
      return { cell: cellOf(st.shelter), residents: rs.length, tends: !!site && hasAccess(world, site, 'tending' as never), channels: !!site && hasAccess(world, site, 'channel' as never) };
    }), side, (i, j) => grid.get(`${i}:${j}`)?.z ?? 0,
      (i, j) => !grid.has(`${i}:${j}`) || Number.isFinite(grid.get(`${i}:${j}`)?.water), (i, j) => (worn.get(`${i}:${j}`)?.wear ?? 0) >= WEAR.trail, ISO.terrace) : []).map(p => [`${p.i}:${p.j}`, p]));
    for (const q of tiles) {
      if (performance.now() > deadline) yield;
      // Sea of Stars style 3/4 view: a square top and, when the row in front is
      // lower, one solid south-facing wall of coursed stone. Display only.
      const L = BLOCKS.on ? BLOCK.lift : VIEW.lift, T = VIEW.tile, D = VIEW.depth;
      const z = q.z * layersShown.land, x0 = q.i * T, y0 = Math.round((q.j * D - z * L) / 3) * 3, x = x0 + T / 2, y = y0 + D / 2; // on the 3-pixel art grid, so every tile's pixels line up
      const coverColor = (cover: string) => walkFirst ? PLAY_COVER_COLORS[cover] ?? COL[cover] : COL[cover];
      const ownColor = coverColor(q.cover) ?? COL['rock'] ?? [120, 120, 120];
      const at = (di: number, dj: number) => grid.get(`${q.i + di}:${q.j + dj}`);
      const neighbours = [q, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([di, dj]) => { const n = at(di ?? 0, dj ?? 0); return n && !Number.isFinite(n.water) && Math.abs(n.z - q.z) <= ISO.plateau ? [n] : []; })];
      const color = ownColor.map((v, c) => Math.round((v * .65 + neighbours.reduce((s, n) => s + (coverColor(n.cover)?.[c] ?? v), 0) / neighbours.length * .35) / 8) * 8);
      const mineral = world ? rockExpression(world.descent.pav, q.layer, q.river ? .8 : .2) : null;
      const rockColor = mineral?.color ? walkFirst ? playStone(mineral.color) : mineral.color : color;
      const rock = rockColor.map(v => Math.round(v / 8) * 8);
      const zOf = (n: IsoTile | undefined) => (n ? Math.max(n.z, Number.isFinite(n.water) ? n.water : -Infinity) : Math.min(-18, q.z)) * layersShown.land;
      const hasWater = Number.isFinite(q.water) && layersShown.water > 0;
      const liquid = hasWater ? Math.max(z, q.water * layersShown.land) : z, lift = Math.round((liquid - z) * L / 3) * 3, ly = y0 - lift;
      const drop = Math.round(Math.max(0, (liquid - zOf(at(0, 1))) * L) / 3) * 3, north = Math.round(Math.max(0, (zOf(at(0, -1)) - liquid) * L) / 3) * 3;
      const dropR = Math.round(Math.max(0, (liquid - zOf(at(1, 0))) * L) / 3) * 3, bk = BLOCKS.on, eastLow = zOf(at(1, 0)) < liquid - 1, westLow = zOf(at(-1, 0)) < liquid - 1;
      const variant = Math.floor(phaseOf(`${seed}:${q.gx}:${q.gz}`) / 6.283 * 6), R = (k: number) => phaseOf(`${seed}:v${variant}:${k}`) / 6.283;
      const soft = q.cover !== 'rock' && q.cover !== 'sand';
      const path = worn.get(`${q.i}:${q.j}`), plot = fields.get(`${q.i}:${q.j}`);
      const paint = (ctx: CanvasRenderingContext2D) => {
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        // South wall: coursed blocks, lit top edge, dark mortar, deepening toward the foot.
        if (drop > .5 && !bk) {
          const fy = ly + D, u = PIXEL.on ? PIXEL.px : 1, wkey = `${seed}:v${variant}`;
          paintWall(ctx, { x0, fy, T, drop, rock, top: color, soft, key: wkey, eastLow, westLow, ink, u });
          if (hasWater && q.river && drop > 8) paintFall(ctx, x0, fy, T, drop, [70, 150, 190], wkey, u);
          // Worn routes cut steps, ramps or a ladder into the wall.
          const nb = at(0, 1), there = nb && worn.get(`${nb.i}:${nb.j}`);
          if (nb && layersShown.settle > 0 && (path?.wear ?? 0) >= WEAR.trail && (there?.wear ?? 0) >= WEAR.trail && !Number.isFinite(nb.water)) {
            const kind = passageBetween(q, nb), sx = x0 + T * .22, sw = T * .56;
            ctx.globalAlpha = layersShown.settle;
            if (kind === 'climb') {
              ctx.strokeStyle = token('--toca-wood-dark'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sx + 3, fy - 2); ctx.lineTo(sx + 3, fy + drop); ctx.moveTo(sx + sw - 3, fy - 2); ctx.lineTo(sx + sw - 3, fy + drop);
              for (let v = 3; v < drop; v += 5) { ctx.moveTo(sx + 3, fy + v); ctx.lineTo(sx + sw - 3, fy + v); } ctx.stroke();
            } else {
              const n = kind === 'ramp' ? 1 : Math.max(2, Math.round(drop / 5));
              for (let s = 0; s < n; s++) {
                const v0 = s * drop / n, v1 = (s + 1) * drop / n;
                ctx.fillStyle = rgb(rock, 1.18); ctx.fillRect(sx, fy + v0, sw, (v1 - v0) * .5);
                ctx.fillStyle = rgb(rock, .7); ctx.fillRect(sx, fy + v0 + (v1 - v0) * .5, sw, (v1 - v0) * .5);
              }
              ctx.strokeStyle = `color-mix(in srgb, ${ink} 60%, transparent)`; ctx.lineWidth = .8; ctx.strokeRect(sx, fy, sw, drop);
            }
            ctx.globalAlpha = 1;
          }
        }
        if (hasWater) {
          const blue = ctx.createLinearGradient(0, ly, 0, ly + D);
          blue.addColorStop(0, `color-mix(in srgb, ${water} 88%, ${paper})`); blue.addColorStop(1, `color-mix(in srgb, ${water} 70%, ${deep})`);
          ctx.globalAlpha = layersShown.water; ctx.fillStyle = blue; ctx.fillRect(x0 - 1, ly - 1, T + 2, D + 2);
          ctx.fillStyle = 'rgb(255 255 255 / .12)'; ctx.fillRect(x0, ly, T, Math.max(2, D * .16));
          if (north > 0) { const sh = ctx.createLinearGradient(0, ly, 0, ly + D * .5); sh.addColorStop(0, `color-mix(in srgb, ${deep} 55%, transparent)`); sh.addColorStop(1, 'transparent'); ctx.fillStyle = sh; ctx.fillRect(x0, ly, T, D * .5); }
          for (let r = 0; r < (q.river ? 3 : 2); r++) {
            const px = x0 + R(r + 70) * T, py = ly + R(r + 80) * D, len = 5 + R(r + 90) * 8;
            ctx.strokeStyle = 'rgb(255 255 255 / .88)'; ctx.lineWidth = q.river ? 1.5 : 1.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(px - len / 2, py); ctx.quadraticCurveTo(px, py - 1.5, px + len / 2, py); ctx.stroke();
          }
          // Foam where water meets land.
          ctx.strokeStyle = `color-mix(in srgb, ${paper} 85%, ${water})`; ctx.lineWidth = 1.6;
          for (const [di, dj, ax, ay, bx, by] of [[0, -1, 0, 0, T, 0], [-1, 0, 0, 0, 0, D], [1, 0, T, 0, T, D], [0, 1, 0, D, T, D]] as const) {
            const n = at(di, dj); if (!n || Number.isFinite(n.water)) continue;
            ctx.beginPath(); ctx.moveTo(x0 + ax, ly + ay + (dj === -1 ? 1 : dj === 1 ? -1 : 0)); ctx.lineTo(x0 + bx, ly + by + (dj === -1 ? 1 : dj === 1 ? -1 : 0)); ctx.stroke();
          }
          ctx.globalAlpha = 1;
          return;
        }
        // Ground top: graded fill with clustered mottling, not a flat swatch.
        const wash = ctx.createLinearGradient(0, ly + D / 2 - 800, 0, ly + D / 2 + 800); addPigmentStops(wash, color, .5); ctx.fillStyle = wash; ctx.fillRect(x0 - 1, ly - 1, T + 2, D + 2);
        ctx.save(); ctx.beginPath(); ctx.rect(x0 - 1, ly - 1, T + 2, D + 2); ctx.clip();
        for (let b = 0; b < 5; b++) { ctx.fillStyle = pigmentCss(color, R(b + 40) > .5 ? .1 : .9, .9); ctx.globalAlpha = .28; ctx.beginPath(); ctx.ellipse(x0 + R(b) * T, ly + R(b + 9) * D, 4 + R(b + 3) * 6, 2.5 + R(b + 5) * 3, 0, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
        // Shade cast by a higher row behind.
        if (north > 0) { const sh = ctx.createLinearGradient(0, ly, 0, ly + D * .55); sh.addColorStop(0, `color-mix(in srgb, ${ink} 32%, transparent)`); sh.addColorStop(1, 'transparent'); ctx.fillStyle = sh; ctx.fillRect(x0, ly, T, D * .55); }
        if (path && path.wear >= WEAR.trail && layersShown.settle > 0) {
          const road = path.wear >= WEAR.road; ctx.globalAlpha = layersShown.settle;
          const conn = (di: number, dj: number) => (worn.get(`${q.i + di}:${q.j + dj}`)?.wear ?? 0) >= WEAR.trail;
          const m = road ? 2 : 5, base = road ? rgb(rock, 1.05) : token('--toca-wood');
          const shape = new Path2D(); shape.roundRect(x0 + (conn(-1, 0) ? -1 : m), ly + (conn(0, -1) ? -1 : m), T + 2 - (conn(-1, 0) ? 0 : m) - (conn(1, 0) ? 0 : m) - (conn(-1, 0) ? 1 : 0) + (conn(1, 0) ? 0 : -1), D + 2 - (conn(0, -1) ? 0 : m) - (conn(0, 1) ? 0 : m) - (conn(0, -1) ? 1 : 0) + (conn(0, 1) ? 0 : -1), road ? 2 : 6);
          ctx.fillStyle = base; ctx.fill(shape);
          if (road) { ctx.save(); ctx.clip(shape); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const sx = x0 + c * T / 4 + (r % 2) * T / 8, sy = ly + r * D / 4; ctx.fillStyle = rgb(rock, .9 + phaseOf(`c:${q.gx}:${q.gz}:${r}:${c}`) / 6.283 * .3); ctx.beginPath(); ctx.roundRect(sx + .6, sy + .6, T / 4 - 1.2, D / 4 - 1.2, 1.5); ctx.fill(); ctx.fillStyle = rgb(rock, 1.3); ctx.fillRect(sx + 1.2, sy + .8, T / 4 - 2.4, .8); } ctx.restore(); }
          else { ctx.fillStyle = `color-mix(in srgb, ${ink} 18%, transparent)`; for (let b = 0; b < 3; b++) { ctx.beginPath(); ctx.ellipse(x0 + T * (.25 + R(b + 100) * .5), ly + D * (.25 + R(b + 110) * .5), 1.2, .8, 0, 0, 7); ctx.fill(); } }
          ctx.globalAlpha = 1;
        } else if (plot && layersShown.settle > 0) {
          ctx.fillStyle = `color-mix(in srgb, ${token('--toca-wood')} 80%, ${ink})`; ctx.fillRect(x0 + 1, ly + 1, T - 2, D - 2);
          for (let r = 0; r < 4; r++) { const ry = ly + 3 + r * (D - 4) / 4; ctx.fillStyle = `color-mix(in srgb, ${token('--toca-wood-dark')} 85%, ${ink})`; ctx.fillRect(x0 + 2, ry + 2.5, T - 4, 1.5); ctx.fillStyle = pigmentCss(COL['grass'] ?? color, .3, .8); for (let c = 0; c < 5; c++) { ctx.beginPath(); ctx.arc(x0 + 4 + c * (T - 8) / 4, ry + 1.5, 1.6, 0, 7); ctx.fill(); } }
          if (plot.ditch) { ctx.fillStyle = water; ctx.fillRect(x0, ly + D - 2.5, T, 2.5); }
        } else if (soft) {
          for (let b = 0; b < 4; b++) {
            const px = x0 + 3 + R(b + 20) * (T - 6), py = ly + 4 + R(b + 30) * (D - 5), h = 3 + R(b + 50) * 2.5;
            ctx.strokeStyle = pigmentCss(color, .95, 1.1); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(px - 2, py - h * .6); ctx.lineTo(px, py); ctx.lineTo(px + .3, py - h); ctx.moveTo(px, py); ctx.lineTo(px + 2.2, py - h * .65); ctx.stroke();
            ctx.strokeStyle = pigmentCss(color, .05, 1.1); ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(px + .3, py - h); ctx.lineTo(px + .2, py - h * .5); ctx.stroke();
          }
          if (R(77) > .86) { const fx = x0 + R(78) * T, fy2 = ly + R(79) * D; ctx.fillStyle = R(80) > .5 ? token('--vermilion') : paper; for (let p = 0; p < 4; p++) { ctx.beginPath(); ctx.arc(fx + Math.cos(p * 1.57) * 1.3, fy2 + Math.sin(p * 1.57) * 1.3, 1, 0, 7); ctx.fill(); } ctx.fillStyle = token('--toca-mustard'); ctx.beginPath(); ctx.arc(fx, fy2, .8, 0, 7); ctx.fill(); }
        } else {
          for (let b = 0; b < 3; b++) { const px = x0 + R(b + 20) * T, py = ly + R(b + 30) * D; ctx.fillStyle = rgb(rock, .6); ctx.beginPath(); ctx.ellipse(px + .6, py + .8, 2, 1.2, 0, 0, 7); ctx.fill(); ctx.fillStyle = pigmentCss(rock, R(b + 60), .7); ctx.beginPath(); ctx.ellipse(px, py, 1.8, 1.1, 0, 0, 7); ctx.fill(); }
        }
        const glint = phaseOf(`${seed}:glint:${q.gx}:${q.gz}`) / 6.283;
        if (soft && glint < .12) {
          const px = x0 + T * (.2 + phaseOf(`${seed}:glint-x:${q.gx}:${q.gz}`) / 10.472), py = ly + D * (.2 + phaseOf(`${seed}:glint-y:${q.gx}:${q.gz}`) / 10.472);
          ctx.globalAlpha = .48; ctx.strokeStyle = 'rgb(255 255 255 / .9)'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(px - 2, py); ctx.quadraticCurveTo(px, py - 1.3, px + 3, py); ctx.stroke(); ctx.globalAlpha = 1;
        }
        ctx.restore();
        // Turf lip overhanging a lower edge, plus side rims.
        if (drop > .5 && !bk) {
          if (soft) paintLip(ctx, x0, ly + D, T, color, `${seed}:v${variant}`, PIXEL.on ? PIXEL.px : 1);
          else { ctx.fillStyle = rgb(rock, 1.2); ctx.fillRect(x0, ly + D - 1.5, T, 2.5); }
        }
        if (westLow) { ctx.fillStyle = `color-mix(in srgb, ${paper} 30%, transparent)`; ctx.fillRect(x0, ly, 1.2, D); }
        if (eastLow) { ctx.fillStyle = `color-mix(in srgb, ${ink} 35%, transparent)`; ctx.fillRect(x0 + T - 1.6, ly, 1.6, D); }
      };
      void x; void y;
      // Everything the picture depends on, as a key: tiles with the same key are one picture (shared), drawn once.
      const pw = path && path.wear >= WEAR.trail && layersShown.settle > 0 ? (path.wear >= WEAR.road ? 2 : 1) : 0;
      const bits = (f: (di: number, dj: number) => boolean) => ([[-1, 0], [0, -1], [1, 0], [0, 1]] as const).reduce((a, [di, dj], k) => a | (f(di, dj) ? 1 << k : 0), 0);
      const connBits = bits((di, dj) => (worn.get(`${q.i + di}:${q.j + dj}`)?.wear ?? 0) >= WEAR.trail), foamBits = bits((di, dj) => { const n = at(di, dj); return !!n && !Number.isFinite(n.water); });
      const nbS = at(0, 1), thereS = nbS && worn.get(`${nbS.i}:${nbS.j}`), stepKind = drop > .5 && nbS && layersShown.settle > 0 && pw && (thereS?.wear ?? 0) >= WEAR.trail && !Number.isFinite(nbS.water) ? passageBetween(q, nbS) : '';
      const sig = [kitTheme, bk ? `block${dropR}` : '', color.join(), rock.join(), drop, lift, north > 0 ? 1 : 0, eastLow ? 1 : 0, westLow ? 1 : 0, hasWater ? 1 : 0, q.river ? 1 : 0, soft ? 1 : 0, pw, connBits, foamBits, stepKind, plot ? (plot.ditch ? 2 : 1) : 0, variant, layersShown.settle.toFixed(2), layersShown.water.toFixed(2), layersShown.land.toFixed(2)].join('|');
      let img = tileKit.get(sig);
      if (bk) {
        // A block: two faces (stone courses under a turf lip, or glass for water) below a diamond top. The flat tile picture above is laid onto the diamond, so everything it paints (paths, furrows, foam) follows.
        const Hl = BLOCK.base + drop, Hr = BLOCK.base + dropR, hw = BLOCK.hw, hh = BLOCK.hh, u = PIXEL.on ? PIXEL.px : 1, wkey = `${seed}:v${variant}`;
        const block = (c2: CanvasRenderingContext2D) => {
          for (const side of [0, 1] as const) {
            const H = side ? Hr : Hl; c2.save(); c2.transform(1, side ? -.5 : .5, 0, 1, side ? 0 : -hw, side ? hh : 0);
            if (hasWater) { const g = c2.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `color-mix(in srgb, ${water} 80%, ${paper})`); g.addColorStop(1, `color-mix(in srgb, ${water} 60%, ${deep})`); c2.fillStyle = g; c2.fillRect(0, 0, hw, H); }
            else paintWall(c2, { x0: 0, fy: 0, T: hw, drop: H, rock, top: color, soft, key: wkey + side, eastLow: false, westLow: false, ink, u });
            if (side) { c2.fillStyle = `color-mix(in srgb, ${ink} 30%, transparent)`; c2.fillRect(0, 0, hw, H); }
            c2.restore();
          }
          c2.save(); c2.translate(0, -hh); c2.transform(1, .5, -1, .5, 0, 0); c2.scale(1, hw / D); c2.translate(-x0, -ly); c2.beginPath(); c2.rect(x0, ly, T, D); c2.clip(); paint(c2); c2.restore();
          // Things growing on the top, upright (the flat picture above is laid on the diamond, so its blades lie down): tufts and pebbles, in the ground's own colours.
          if (!hasWater) for (let b = 0; b < (soft ? 8 : 4); b++) {
            const a = 3 + R(b + 100) * 18, bb = 3 + R(b + 110) * 18, px = a - bb, py = (a + bb) / 2 - hh;
            if (soft) for (const [shade, dx] of [[.95, 0], [.05, .9]] as const) { c2.strokeStyle = pigmentCss(color, shade, 1.15); c2.lineWidth = shade > .5 ? 1.8 : 1.4; c2.beginPath(); for (let k = -1; k <= 1; k++) { c2.moveTo(px + k * 2 + dx, py); c2.lineTo(px + k * 3.6 + dx, py - 5 - R(b + 120 + k) * 4); } c2.stroke(); }
            if (soft && b === 0 && R(150) > .55) { c2.fillStyle = R(151) > .5 ? token('--vermilion') : paper; for (let f = 0; f < 4; f++) { c2.beginPath(); c2.arc(px + Math.cos(f * 1.57) * 2.2, py - 7 + Math.sin(f * 1.57) * 1.4, 1.3, 0, 7); c2.fill(); } c2.fillStyle = token('--toca-mustard'); c2.fillRect(px - .6, py - 7.6, 1.4, 1.4); }
            else { c2.fillStyle = rgb(rock, .85); c2.beginPath(); c2.ellipse(px, py, 2.2 + R(b + 130) * 2, 1.3 + R(b + 140), 0, 0, 7); c2.fill(); c2.strokeStyle = rgb(rock, .45); c2.lineWidth = .8; c2.stroke(); }
          }
          // The top's edges: lit on the two far sides, dark on the two near ones, so each block reads as its own.
          c2.lineWidth = 1; c2.lineJoin = 'round';
          c2.strokeStyle = `color-mix(in srgb, ${paper} 38%, transparent)`; c2.beginPath(); c2.moveTo(-hw + .5, 0); c2.lineTo(0, -hh + .5); c2.lineTo(hw - .5, 0); c2.stroke();
          c2.strokeStyle = `color-mix(in srgb, ${ink} 30%, transparent)`; c2.beginPath(); c2.moveTo(-hw + .5, .5); c2.lineTo(0, hh - .5); c2.lineTo(hw - .5, .5); c2.stroke();
        };
        if (!img) { const r = bakeIsometricLayer({ x: -hw - 2, y: -hh - 2, w: 2 * hw + 4, h: 2 * hh + Math.max(Hl, Hr) + 6 }, block, { px: PIXEL.px, outline: false }); if (r) { img = r; tileKit.set(sig, r); } }
        const cx = (q.i - q.j) * hw, cy = Math.round(((q.i + q.j + 1) * hh - liquid * L) / 3) * 3;
        if (img) layers.push({ x: cx + img.x, y: cy + img.y, w: img.w, h: img.h, depth: q.i + q.j, ready: img, ...(hasWater ? { waterTile: q } : {}), paint });
        continue;
      }
      if (!img) { const r = bakeIsometricLayer({ x: -2, y: -2, w: T + 4, h: D + drop + 6 }, c2 => { c2.translate(-x0, -ly); paint(c2); }, { px: PIXEL.px, outline: false }); if (r) { img = r; tileKit.set(sig, r); } }
      if (img) layers.push({ x: x0 + img.x, y: ly + img.y, w: img.w, h: img.h, depth: q.j, ready: img, ...(hasWater ? { waterTile: q } : {}), paint });
    }
    const tile = (a: { tx: number; ty: number }) => ({ gx: (a.tx + .5 - terrain.x0) * terrain.S, gz: (a.ty + .5 - terrain.y0) * terrain.S });
    const anchors = world ? [...stands.map(s => ({ ...tile(s.shelter), siteId: world.people.find(p => p.home === s.shelter.id)?.siteId })), ...folk.map(f => ({ ...tile(f), siteId: world.people.find(p => p.id === f.id)?.siteId }))] : [];
    const physical = (x: number, z: number) => (ground(x, z) / ISO.relief + terrain.seaLevel) * 34;
    yield;
    // The world's phenotype tree is read once per world (cached); its first read is long, so it runs here in slices rather than inside sceneryOf in one go.
    if (world) { const ph = buildPhenotypes(world); for (let r = ph.next(); !r.done; r = ph.next()) if (performance.now() > deadline) yield; }
    yield;
    let props: ReturnType<typeof sceneryOf> = [];
    if (world) { const sc = sceneryBuild(world, map.w, terrain, anchors, physical, terrain.seaLevel * 34); let r = sc.next(); while (!r.done) { if (performance.now() > deadline) yield; r = sc.next(); } props = r.value; }
    const ids = world ? [...nativeConcepts(world).keys()].sort((a, b) => b.length - a.length) : [];
    for (const q of props) {
      if (performance.now() > deadline) yield;
      const [x, y] = point(q.gx, q.gz), depth = depthOf(q.gx, q.gz);
      if (q.kind === 'tree' || q.kind === 'bush' || q.kind === 'tuft') {
        // Plants are bold lobed shapes in their lineage's own colour (iso-tree-art.ts), sized by the plant; the lineage's phenotype still sets colour and size.
        if (layersShown.plants <= 0) continue;
        if (q.kind === 'tuft') continue; // grass flecks were flourishes, not things
        const k = q.s * layersShown.plants * 1.4, w = (q.kind === 'tree' ? 34 : 26) * Math.max(.6, k) + 8, h = (q.kind === 'tree' ? 62 : 34) * Math.max(.6, k) + 8;
        layers.push({ x: x - w / 2, y: y - h, w, h: h + 6, depth, id: sceneReferent(q.seed, ids), kind: 'thing', key: `plant:${q.kind}:${q.seed}:${k.toFixed(3)}:${q.col}`, paint: ctx => paintPlant(ctx, q.kind as 'tree' | 'bush' | 'tuft', x, y, k, q.col, q.seed) });
      } else if (q.organism) {
        const frames = chunky(organismSprites(q.organism, ink, paper)), aspect = frames[0]?.aspect ?? 1, height = Math.min((q.kind === 'beast' ? 28 : 36 + Math.min(24, Math.log2(1 + q.organism.height) * 8)) * q.s, (q.kind === 'beast' ? 48 : 40 + q.s * 12) / Math.max(.1, aspect));
        if (q.kind === 'beast') { if (layersShown.animals > 0) walkers.push({ id: sceneReferent(q.seed, ids), person: false, gx: q.gx, gz: q.gz, height: height * layersShown.animals, phase: phaseOf(q.seed), frames }); continue; }
        const sprite = frames[0]; if (!sprite || layersShown.plants <= 0) continue; const h = height * layersShown.plants, w = h * sprite.aspect;
        layers.push({ x: x - w / 2, y: y - h, w, h, depth, id: sceneReferent(q.seed, ids), kind: 'thing', paint: ctx => { { ctx.globalAlpha = .18; ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(x, y, w * .35, 3, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } ctx.drawImage(sprite.image, x - w / 2, y - h, w, h); } });
      } else if (q.kind === 'rock') {
        const h = 16 * q.s, w = 22 * q.s, c = q.rock?.color ?? q.col, laminated = q.rock?.form === 'laminated';
        layers.push({ x: x - w / 2 - 2, y: y - h - 2, w: w + 4, h: h + 6, depth, id: q.seed, kind: 'thing', paint: ctx => {
          // Solid boulder: cast shadow, rounded mass, lit crown, dark underside, ink rim.
          ctx.fillStyle = `color-mix(in srgb, ${ink} 30%, transparent)`; ctx.beginPath(); ctx.ellipse(x + 2, y + 1, w * .55, 3.5, 0, 0, 7); ctx.fill();
          const body = new Path2D(); body.moveTo(x - w / 2, y); body.bezierCurveTo(x - w * .58, y - h * .6, x - w * .25, y - h * 1.05, x + w * .08, y - h); body.bezierCurveTo(x + w * .5, y - h * .95, x + w * .6, y - h * .35, x + w / 2, y); body.closePath();
          const g = ctx.createLinearGradient(x - w / 2, y - h, x + w / 3, y); g.addColorStop(0, rgb(c, 1.35)); g.addColorStop(.45, rgb(c, 1)); g.addColorStop(1, rgb(c, .55)); ctx.fillStyle = g; ctx.fill(body);
          ctx.save(); ctx.clip(body);
          ctx.fillStyle = rgb(c, .5); ctx.beginPath(); ctx.ellipse(x + w * .1, y + h * .1, w * .6, h * .35, 0, 0, 7); ctx.fill();
          ctx.fillStyle = rgb(c, 1.55); ctx.globalAlpha = .7; ctx.beginPath(); ctx.ellipse(x - w * .15, y - h * .78, w * .22, h * .12, -.3, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
          ctx.strokeStyle = rgb(c, .55); ctx.lineWidth = .9;
          if (laminated) for (let b = 4; b < h; b += 4) { ctx.beginPath(); ctx.moveTo(x - w / 2, y - b); ctx.quadraticCurveTo(x, y - b - 1.5, x + w / 2, y - b + 1); ctx.stroke(); }
          else { ctx.beginPath(); ctx.moveTo(x + w * .05, y - h * .95); ctx.lineTo(x + w * .12, y - h * .55); ctx.lineTo(x + w * .3, y - h * .3); ctx.stroke(); }
          ctx.restore(); ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.stroke(body);
        } });
      } else if (layersShown.settle > 0) {
        const big = 1.7, h = 28 * q.s * big, w = 28 * q.s * big;
        layers.push({ x: x - w / 2, y: y - h, w, h, depth, id: sceneReferent(q.seed, ids), kind: 'thing', paint: ctx => paintIsometricProp(ctx, q.kind, x, y, q.s * big * layersShown.settle, { ...propPalette, stone: rgb(q.col, .95) }) });
      }
    }
    yield;
    if (layersShown.settle > 0) for (const stand of stands) {
      const { gx, gz } = tile(stand.shelter); if (gx < 0 || gz < 0 || gx >= terrain.n || gz >= terrain.n) continue;
      const grounds = world ? { problems: problemsAt(map, stand.shelter.tx, stand.shelter.ty), techniques: builderTechniques(world, stand.shelter), roots: techRoots(world), ...(homeWealth(world)[stand.shelter.id] !== undefined ? { wealth: homeWealth(world)[stand.shelter.id]! } : {}), atTick: stand.tick ?? world.ticks } : undefined;
      const [x, y] = point(gx, gz), u = layersShown.settle * 1.18, plan = buildingPlan(stand.shelter, stand.features, grounds);
      const layer = map.layers[map.strata[stand.shelter.ty * map.w + stand.shelter.tx] ?? 0] ?? 'soil';
      const mineral = world ? rockExpression(world.descent.pav, layer, map.wet[stand.shelter.ty * map.w + stand.shelter.tx] ?? .3) : undefined;
      const wallColor = mineral ? walkFirst ? playStone(mineral.color) : mineral.color : undefined;
      const palette = { ...buildingPalette, ...(wallColor ? { wall: rgb(wallColor, 1.15), wallShade: rgb(wallColor, .65) } : {}) };
      // Recolour only substances actually recorded from a biological source,
      // never whatever happens to grow beside the building today.
      for (const source of world?.uses ?? []) {
        if (!stand.shelter.materials.includes(`${source.use}:${source.ref}`)) continue;
        const ph = world ? phenotypeOf(world, source.ref) : undefined; if (!ph) continue;
        const pigment = organismPigment(ph), material = USE[source.use].builds;
        if (material === 'wood') { palette.wood = rgb(pigment, .9); palette.woodDark = rgb(pigment, .5); }
        if (material === 'stone' || material === 'clay') { palette.wall = rgb(pigment, 1.1); palette.wallShade = rgb(pigment, .6); }
        if (material === 'thatch' || material === 'fibre') palette.mustard = rgb(pigment, .95);
      }
      const bw = (plan.awning ? 108 : 94) * plan.width * u, bh = (plan.wallHeight + plan.roofHeight + (plan.chimney ? 30 : 14)) * u;
      layers.push({ x: x - bw / 2, y: y - bh, w: bw, h: bh + 12 * u, depth: depthOf(gx, gz), id: stand.shelter.id, kind: 'place', paint: ctx => {
        if (!stand.features.includes('wall')) { drawPlaces(ctx, [stand], [], undefined, () => [x, y], 2 * u, () => 0); return; }
        paintIsometricBuilding(ctx, x, y, u, stand.shelter, stand.features, palette, grounds);
      } });
    }
    // What residents actually made, lying where it is kept (tile-history.ts).
    if (world && layersShown.settle > 0) for (const m of tileMarks(world, stands[0]?.tick ?? world.ticks)) {
      const gx = (m.tx + .5 + m.ox - terrain.x0) * terrain.S, gz = (m.ty + .5 + m.oy - terrain.y0) * terrain.S; if (gx < 0 || gz < 0 || gx >= terrain.n || gz >= terrain.n) continue;
      const [x, y] = point(gx, gz), sc = 1.9 * layersShown.settle, w = 30 * sc, h = 30 * sc;
      layers.push({ x: x - w / 2, y: y - h, w, h: h + 4, depth: depthOf(gx, gz) + .01, id: m.id, kind: 'thing', paint: ctx => paintIsometricProp(ctx, m.kind, x, y, sc, propPalette) });
    }
    const counts = new Map<string, number>();
    // Where each resident's door is, so a round can call on someone.
    const doors = new Map<string, WorldPoint>(); for (const f of folk) { const at = tile(f); if (f.plate && at.gx >= 0 && at.gz >= 0 && at.gx < terrain.n && at.gz < terrain.n) doors.set(f.id, { x: at.gx, y: at.gz }); }
    if (layersShown.settle > 0) for (const f of folk) {
      if (performance.now() > deadline) yield;
      if (!f.plate) continue; const at = tile(f); if (at.gx < 0 || at.gz < 0 || at.gx >= terrain.n || at.gz >= terrain.n) continue;
      const key = `${f.tx}:${f.ty}`, count = counts.get(key) ?? 0; counts.set(key, count + 1);
      const gx = at.gx + (count % 4 - 1.5) * 2, gz = at.gz + 2 + Math.floor(count / 4) * 2;
      const frames = chunky(personSprites(f.plate)), aspect = frames[0]?.aspect ?? 1;
      const person = world?.people.find(p => p.id === f.id), legs = world && person ? scheduleOf(world, person, tiles, { x: gx, y: gz }, doors) : [];
      walkers.push({ id: f.id, person: true, gx, gz, height: Math.min(38 + 12 * (f.app?.grown ?? 1), 64 / Math.max(.1, aspect)) * layersShown.settle, phase: phaseOf(f.id), frames, legs, home: { x: gx, y: gz } });
    }
    let playerArt: PlayerArt | undefined;
    if (world && !reveal && layersShown.settle > 0) {
      if (!ahead && player.current && !folk.some(f => f.id === player.current?.id)) player.current = null;
      if (!player.current && !ahead) {
        const candidates = walkers.filter(w => w.person);
        const focus = { x: (tx + .5) * terrain.S, y: (ty + .5) * terrain.S };
        candidates.sort((a, b) => {
          const da = (a.gx + terrain.x0 * terrain.S - focus.x) ** 2 + (a.gz + terrain.y0 * terrain.S - focus.y) ** 2;
          const db = (b.gx + terrain.x0 * terrain.S - focus.x) ** 2 + (b.gz + terrain.y0 * terrain.S - focus.y) ** 2;
          return da - db;
        });
        const chosen = candidates[0];
        if (chosen) {
          const dry = nearestDry(tiles, { x: chosen.gx, y: chosen.gz });
          const gx = (dry ? dry.gx + ISO.stride / 2 : chosen.gx) + terrain.x0 * terrain.S, gz = (dry ? dry.gz + ISO.stride / 2 : chosen.gz) + terrain.y0 * terrain.S;
          player.current = { seed, id: chosen.id, name: folk.find(f => f.id === chosen.id)?.name ?? chosen.id, gx, gz, route: [] };
        }
      }
      const current = player.current;
      if (current) {
        playerArt = { id: current.id, person: true, height: 52, phase: phaseOf(current.id), frames: chunky(earthHumanSprites()) };
      }
    }
    layers.sort((a, b) => a.depth - b.depth);
    const left = Math.floor(Math.min(...layers.map(q => q.x))) - 4, top = Math.floor(Math.min(...layers.map(q => q.y))) - 80, right = Math.ceil(Math.max(...layers.map(q => q.x + q.w))) + 4, bottom = Math.ceil(Math.max(...layers.map(q => q.y + q.h))) + 8;
    const cachedLayers: CachedLayer[] = [];
    const bakeOne = (layer: Layer) => {
      if (layer.ready) { const { paint: _p, ready, ...meta } = layer; cachedLayers.push({ ...meta, image: ready.image, w: ready.w, h: ready.h }); return; }
      const g = layer.kind ? PIXEL.small : PIXEL.px, memoKey = layer.key ? `${layer.key}:${((Math.floor(layer.x - 3) % g) + g) % g}:${((Math.floor(layer.y - 6) % g) + g) % g}` : undefined, memo = memoKey ? layerMemo.get(memoKey) : undefined;
      const raster = memo ? { image: memo.image, x: layer.x + memo.dx, y: layer.y + memo.dy, w: memo.w, h: memo.h } : bakeIsometricLayer(layer, layer.paint, { px: g, outline: !!layer.kind });
      if (raster && memoKey && !memo) { layerMemo.set(memoKey, { image: raster.image, dx: raster.x - layer.x, dy: raster.y - layer.y, w: raster.w, h: raster.h }); if (layerMemo.size > 9000) layerMemo.delete(layerMemo.keys().next().value!); }
      if (!raster) return;
      const { paint: _paint, ...metadata } = layer; cachedLayers.push({ ...metadata, ...raster });
    };
    for (const layer of layers) { if (performance.now() > deadline) yield; bakeOne(layer); }
    return { t: terrain, tiles, grid, layers: cachedLayers, walkers, ...(playerArt ? { playerArt } : {}), box: { x: left, y: top, w: right - left, h: bottom - top }, ground, point } as Scene;
    };
    const cache = aheadScenes.current, deps = [world, stands, folk, stage, tx, ty, reveal, player];
    if (cache.deps.length !== deps.length || deps.some((d, k) => d !== cache.deps[k])) { cache.deps = deps; cache.scenes.clear(); cache.asked.clear(); cache.busy = false; }
    const keyOf = (t: Territory) => `${t.x0}:${t.y0}:${t.span}`, usable = (s: Scene): Scene => ({ ...s, walkers: s.walkers.filter(w => w.id !== player.current?.id) });
    let cancelled = false, timer = 0, aheadKey = '';
    const drive = (gen: Generator<void, Scene | null>, done: (s: Scene | null) => void) => {
      const step = () => { if (cancelled) return; deadline = performance.now() + 8; const r = gen.next(); if (r.done) done(r.value); else timer = window.setTimeout(step, 0); };
      timer = window.setTimeout(step, 0); // never inside React's commit
    };
    const stored = cache.scenes.get(keyOf(terrain));
    if (stored) scene.current = usable(stored);
    else drive(build(terrain, false), s => { if (s) { cache.scenes.set(keyOf(terrain), s); scene.current = usable(s); } });
    // The next ground is built while he is still walking on this one, a slice at a time, so crossing the edge swaps a finished scene in.
    aheadReq.current = (cx: number, cy: number) => {
      const k = `${cx}:${cy}`; if (cancelled || cache.busy || cache.asked.has(k)) return; cache.asked.add(k); cache.busy = true; aheadKey = k;
      bakeCrop({ ...map }, seed, cx, cy, FRAME_SPAN).then(t => { if (cancelled) return; if (cache.scenes.has(keyOf(t))) { cache.busy = false; return; } drive(build(t, true), s => { cache.busy = false; aheadKey = ''; if (s) { cache.scenes.set(keyOf(t), s); while (cache.scenes.size > 4) cache.scenes.delete(cache.scenes.keys().next().value!); } }); }, () => { cache.busy = false; });
    };
    return () => { cancelled = true; window.clearTimeout(timer); aheadReq.current = null; if (aheadKey) { cache.asked.delete(aheadKey); cache.busy = false; } };
  }, [terrain, world, stands, folk, stage, tx, ty, reveal, player, walkFirst]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const canvas = cv.current; if (!canvas || !size.w || !size.h) return; const ctx = canvas.getContext('2d'); if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5); canvas.width = Math.round(size.w * dpr); canvas.height = Math.round(size.h * dpr);
    const scope = canvas.closest('[data-play-screen]') ?? document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)'), css = getComputedStyle(scope), ink = css.getPropertyValue('--ink').trim(), paper = css.getPropertyValue('--paper').trim(), water = css.getPropertyValue('--toca-water').trim(), vermilion = css.getPropertyValue('--vermilion').trim();
    let raf = 0, last = -Infinity, light: CanvasGradient | undefined;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw); if (document.hidden || now - last < 1000 / 60 - 2) return; const dt = Math.min(.1, (now - (Number.isFinite(last) ? last : now - 16)) / 1000); last = now; // every frame the screen offers, up to 60 (a 30-frame gate on a 60 Hz screen skipped two frames in three)
      const s = scene.current; if (!s) return; const time = reduce.matches ? 0 : now / 1000, p = player.current;
      walking.current = false;
      if (p && s.playerArt && !reveal && !paused) {
        const allowed = (x: number, y: number) => {
          if (x < 0 || y < 0 || x >= map.w * s.t.S || y >= map.h * s.t.S) return null;
          const lx = x - s.t.x0 * s.t.S, ly = y - s.t.y0 * s.t.S, fromX = p.gx - s.t.x0 * s.t.S, fromY = p.gz - s.t.y0 * s.t.S;
          const q = s.grid.get(`${Math.floor(lx / ISO.stride)}:${Math.floor(ly / ISO.stride)}`), from = s.grid.get(`${Math.floor(fromX / ISO.stride)}:${Math.floor(fromY / ISO.stride)}`);
          if (!q || !from || walkBlocked(q)) return null;
          return passageBetween(from, q);
        };
        let direction = keyboardDirection(keys.current, BLOCKS.on);
        const step = WALK_SPEED * dt; // by the clock, not by the frame, so a slow frame never slows him
        let reach = Infinity; // when walking a route, never go further than the waypoint, so a step cannot carry him past it and back
        if (direction.x || direction.y) { p.route = []; stuck.current = 0; replans.current = 0; }
        else if (p.route.length) {
          let next = p.route[0];
          while (next && p.route.length > 0 && Math.hypot(next.x - p.gx, next.y - p.gz) < Math.max(.16, step * .6)) { p.route.shift(); next = p.route[0]; }
          if (next) { direction = { x: next.x - p.gx, y: next.y - p.gz }; reach = Math.hypot(direction.x, direction.y); }
        }
        if (direction.x || direction.y) {
          const magnitude = Math.hypot(direction.x, direction.y) || 1, ahead = allowed(p.gx + direction.x / magnitude * .6, p.gz + direction.y / magnitude * .6);
          const pace = ahead === 'climb' ? .45 : ahead === 'steps' ? .7 : 1;
          const before = { x: p.gx, y: p.gz }, result = moveOnGround(before, direction, Math.min(step * pace, reach), allowed);
          p.gx = result.point.x; p.gz = result.point.y; walking.current = result.moving;
          if (result.moving) {
            stuck.current = 0; stride.current += Math.hypot(result.point.x - before.x, result.point.y - before.y);
            const [sx, sy] = BLOCKS.on ? [(direction.x - direction.y) * BLOCK.hw, (direction.x + direction.y) * BLOCK.hh] : [direction.x * VIEW.tile, direction.y * VIEW.depth], turn = Math.atan2(-sx, sy); heading.current = ((Math.round(turn / (Math.PI * 2 / HEADINGS)) % HEADINGS) + HEADINGS) % HEADINGS; // the walker turns to the way it goes, as drawn on screen
          } else if (p.route.length && ++stuck.current >= 3) {
            // Blocked on the way to the tapped point: find a new way to it from here rather than stopping or pacing back and forth.
            const goal = p.route[p.route.length - 1]!, now = walkingRoute(s.tiles, { x: p.gx - s.t.x0 * s.t.S, y: p.gz - s.t.y0 * s.t.S }, { x: goal.x - s.t.x0 * s.t.S, y: goal.y - s.t.y0 * s.t.S });
            p.route = replans.current++ < 4 ? now.map(q => ({ x: q.x + s.t.x0 * s.t.S, y: q.y + s.t.y0 * s.t.S })) : []; stuck.current = 0; // a few tries, then he stops where he can go no nearer
          }
        } else walking.current = false;
        const lx = p.gx - s.t.x0 * s.t.S, ly = p.gz - s.t.y0 * s.t.S, margin = ISO.stride * 46; // a screen and more of ground beyond him, so the next crop is in place before its edge could show
        const edge = margin * 1.8, soon = lx < edge || ly < edge || lx > s.t.n - edge || ly > s.t.n - edge;
        if (soon && !shifting.current) { const cx = Math.max(0, Math.min(map.w - 1, Math.floor(p.gx / s.t.S))), cy = Math.max(0, Math.min(map.h - 1, Math.floor(p.gz / s.t.S))), q = FRAME_SPAN / 4, sx = Math.round(cx / q) * q, sy = Math.round(cy / q) * q; if (sx !== frame.cx || sy !== frame.cy) aheadReq.current?.(sx, sy); }
        if (!shifting.current && (lx < margin || ly < margin || lx > s.t.n - margin || ly > s.t.n - margin)) {
          const cx = Math.max(0, Math.min(map.w - 1, Math.floor(p.gx / s.t.S))), cy = Math.max(0, Math.min(map.h - 1, Math.floor(p.gz / s.t.S)));
          const q = FRAME_SPAN / 4, sx = Math.round(cx / q) * q, sy = Math.round(cy / q) * q; if (sx !== frame.cx || sy !== frame.cy) { shifting.current = true; setFrame({ cx: sx, cy: sy, span: FRAME_SPAN }); }
        }
        canvas.dataset['playerX'] = p.gx.toFixed(2); canvas.dataset['playerY'] = p.gz.toFixed(2); canvas.dataset['playerMoving'] = walking.current ? '1' : '0'; canvas.dataset['playerAppearance'] = 'earth-human'; canvas.dataset['renderer'] = 'single-pass-bitmaps';
      }
      const focus = p && s.playerArt && !reveal ? s.point(p.gx - s.t.x0 * s.t.S, p.gz - s.t.y0 * s.t.S) : s.point((tx + .5 - s.t.x0) * s.t.S, (ty + .5 - s.t.y0) * s.t.S), scale = SETTLEMENT_ZOOM;
      const ox = Math.round((size.w / 2 - focus[0] * scale) * dpr) / dpr, oy = Math.round((size.h * .62 - focus[1] * scale) * dpr) / dpr; camera.current = { zoom: scale, x: ox, y: oy };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size.w, size.h); ctx.save(); ctx.translate(ox, oy); ctx.scale(scale, scale); ctx.imageSmoothingEnabled = !PIXEL.on; ctx.imageSmoothingQuality = 'high';       if (p?.route.length && !reveal) {
        const destination = p.route.at(-1);
        if (destination) { const [x, y] = s.point(destination.x - s.t.x0 * s.t.S, destination.y - s.t.y0 * s.t.S); ctx.strokeStyle = vermilion; ctx.lineWidth = 1; ctx.globalAlpha = .75; ctx.stroke(diamond(x, y, -ISO.width * .22)); ctx.globalAlpha = 1; }
      }
      targets.current = [];
      type DrawWalker = { doing: Doing; flip: boolean; id: string; person: boolean; x: number; y: number; gx: number; gz: number; height: number; depth: number; sprite: Sprite; controlled: boolean };
      const moving: DrawWalker[] = s.walkers.flatMap(w => {
        const height = w.height, start = s.grid.get(`${Math.floor(w.gx / ISO.stride)}:${Math.floor(w.gz / ISO.stride)}`), swimming = !w.person && Number.isFinite(start?.water), allowed = (x: number, z: number) => {
          const q = s.grid.get(`${Math.floor(x / ISO.stride)}:${Math.floor(z / ISO.stride)}`); if (!q || Number.isFinite(q.water) !== swimming || !start) return false;
          const way = passageBetween(start, q); return way === 'level' || way === 'ramp' || (w.person && way === 'steps');
        };
        const [gx, gz, doing] = w.legs?.length && w.home ? alongSchedule(w.home, w.legs, time, w.phase) : [...spriteStep(w.gx, w.gz, time, w.phase, allowed), 'walk'] as [number, number, Doing], [x, y] = s.point(gx, gz);
        // Turned the way he goes on the screen (the figures are drawn front-on, so a leftward walker is mirrored), and held there while he stands.
        const seen = lastSeen.current.get(w.id), dx = seen ? x - seen.x : 0, flip = Math.abs(dx) > .02 ? dx < 0 : seen?.flip ?? false; lastSeen.current.set(w.id, { x, flip });
        const dwelling = doing !== 'walk' && doing !== 'rest', sprite = doing === 'rest' ? w.frames[0] : w.frames[Math.floor(time * (dwelling ? 1.5 : 4) + w.phase) % w.frames.length] ?? w.frames[0];
        return sprite ? [{ id: w.id, person: w.person, gx, gz, x, y, height, depth: depthOf(gx, gz), sprite, controlled: false, doing, flip }] : [];
      });
      if (p && s.playerArt && !reveal) {
        const gx = p.gx - s.t.x0 * s.t.S, gz = p.gz - s.t.y0 * s.t.S, [x, y] = s.point(gx, gz), art = s.playerArt;
        const turned = facingFrames(heading.current), sprite = turned[walking.current ? (Math.floor(stride.current / STRIDE) % 2 ? 1 : 3) : 0] ?? art.frames[0];
        if (sprite) moving.push({ id: p.id, person: true, gx, gz, x, y, height: art.height * 1.3, depth: depthOf(gx, gz) + .01, sprite, controlled: true, doing: walking.current ? 'walk' : 'rest', flip: false });
      }
      moving.sort((a, b) => a.depth - b.depth);
      const view = { x: -ox / scale, y: -oy / scale, w: size.w / scale, h: size.h / scale };
      const drawScenery = (layer: CachedLayer) => {
        if (!overlaps(layer, view)) return;
        ctx.drawImage(layer.image, layer.x, layer.y);
      };
      composeIsometricDepth(s.layers, moving, drawScenery, w => {
        const width = w.height * w.sprite.aspect, snap = (v: number) => Math.round(v * scale * dpr) / (scale * dpr), box = { x: snap(w.x - width / 2), y: snap(w.y - w.height), w: width, h: w.height };
        if (!overlaps(box, view)) return;
        ctx.globalAlpha = w.controlled ? .38 : .22; ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(w.x, w.y, width * (w.controlled ? .42 : .3), w.controlled ? 4.5 : 3, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        if (w.id === selected.current || w.controlled) { ctx.strokeStyle = w.controlled ? vermilion : paper; ctx.lineWidth = w.controlled ? 1.7 : 2; ctx.beginPath(); ctx.ellipse(w.x, w.y, width * .5, 5, 0, 0, 7); ctx.stroke(); }
        ctx.save(); if (w.flip) { ctx.translate(box.x * 2 + box.w, 0); ctx.scale(-1, 1); } ctx.drawImage(w.sprite.image, box.x, box.y, box.w, box.h); ctx.filter = 'none'; ctx.restore();
        if (w.person && !w.controlled && (w.doing === 'work' || w.doing === 'cook' || w.doing === 'visit' || w.doing === 'family')) paintDoing(ctx, w.doing, w.x, box.y - 6, paper, ink, vermilion);
        if (w.controlled) { ctx.font = '700 7px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = paper; ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.strokeText('YOU', w.x, box.y - 4); ctx.fillText('YOU', w.x, box.y - 4); }
        targets.current.push({ ...box, id: w.id, person: w.person });
      });
      // Never lost behind a wall, a roof or a tree: where anything in front covers him, he shows through, faint.
      const you = moving.find(w => w.controlled);
      if (you) {
        const width = you.height * you.sprite.aspect, body = { x: you.x - width / 2, y: you.y - you.height, w: width, h: you.height * .7 };
        if (s.layers.some(l => l.depth > you.depth && overlaps(l, body) && l.y < you.y - you.height * .3)) { ctx.globalAlpha = .5; ctx.drawImage(you.sprite.image, body.x, you.y - you.height, width, you.height); ctx.globalAlpha = 1; }
      }
      for (const layer of s.layers) if (layer.id) targets.current.push({ ...layer, id: layer.id, person: false });
      if (walkFirst && you) {
        let best: (typeof targets.current)[number] | undefined, bd = REACH;
        for (const q of targets.current) { if (q.id === you.id) continue; const d = Math.hypot(q.x + q.w / 2 - you.x, (q.y + q.h - you.y) * 1.6); if (d < bd || (best && !best.person && q.person && d < REACH)) { if (!best || q.person || !best.person) { best = q; bd = d; } } }
        if (best) {
          const pulse = .8 + .2 * Math.sin(time * 4);
          ctx.save(); ctx.strokeStyle = vermilion; ctx.lineWidth = 3; ctx.globalAlpha = pulse; ctx.setLineDash([5, 3]);
          ctx.beginPath(); ctx.ellipse(best.x + best.w / 2, best.y + best.h - 2, Math.max(10, best.w * .55), 6, 0, 0, 7); ctx.stroke();
          ctx.setLineDash([]); ctx.fillStyle = vermilion; ctx.beginPath(); const ax = best.x + best.w / 2, ay = best.y - 6 - 2 * Math.sin(time * 4); ctx.moveTo(ax - 7, ay - 10); ctx.lineTo(ax + 7, ay - 10); ctx.lineTo(ax, ay); ctx.closePath(); ctx.fill(); ctx.restore();
        }
        const next = best ? { id: best.id, person: best.person } : null;
        if (next?.id !== nearRef.current?.id) { nearRef.current = next; setNear(next); }
      }
      ctx.restore();
      // Static screen-space light: warm sun from the upper left, cool dusk at the
      // lower right, so the whole scene reads as one lit diorama.
      ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = light ??= (() => { const g = ctx.createLinearGradient(0, 0, size.w, size.h); g.addColorStop(0, walkFirst ? 'rgba(106,226,194,.35)' : 'rgba(255,214,150,.55)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(1, walkFirst ? 'rgba(244,111,105,.27)' : 'rgba(40,60,140,.45)'); return g; })(); ctx.fillRect(0, 0, size.w, size.h); ctx.globalCompositeOperation = 'source-over';
      if (!ready) setReady(true);
    };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, [ready, size, tx, ty, reveal, paused, stage, frame.cx, frame.cy, map.w, map.h, player, walkFirst]); // eslint-disable-line react-hooks/exhaustive-deps

  const walkTo = (scenePoint: WorldPoint) => {
    const s = scene.current, p = player.current; if (!s || !p || !s.playerArt || reveal) return;
    const start = { x: p.gx - s.t.x0 * s.t.S, y: p.gz - s.t.y0 * s.t.S };
    stuck.current = 0; replans.current = 0;
    p.route = walkingRoute(s.tiles, start, scenePoint).map(q => ({ x: q.x + s.t.x0 * s.t.S, y: q.y + s.t.y0 * s.t.S }));
  };
  return <div className={full ? 'h-full w-full' : 'w-full'}>
    <div className={`territory-surface relative w-full overflow-hidden touch-none bg-background ${reveal ? 'iso-opening-surface' : full ? 'h-full cursor-crosshair' : 'h-[max(34rem,calc(100svh-11rem))] border border-ink cursor-crosshair'}`} data-scene-ready={ready ? '1' : undefined} data-camera-mode="fixed-three-quarter" data-camera-zoom={SETTLEMENT_ZOOM} data-focus-x={tx} data-focus-y={ty} data-crop-x={frame.cx} data-crop-y={frame.cy} data-growth={stage} data-selected-person={personId} data-player-id={player.current?.id} data-sprite-count={scene.current?.walkers.length} data-static-count={scene.current?.layers.length}
      onPointerDown={e => { if (reveal || paused) return; e.currentTarget.setPointerCapture(e.pointerId); tap.current = { x: e.clientX, y: e.clientY }; cv.current?.focus({ preventScroll: true }); }}
      onPointerUp={e => {
        const start = tap.current; tap.current = null; if (!start || reveal || paused || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) return;
        const r = e.currentTarget.getBoundingClientRect(), c = camera.current, x = (e.clientX - r.left - c.x) / c.zoom, y = (e.clientY - r.top - c.y) / c.zoom;
        const hits = targets.current.filter(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h), hit = hits.find(q => q.person) ?? hits.at(-1);
        if (walkFirst) {
          // One click walks to the spot (the foot of whatever is there); right-click investigates it. Any click also closes what is open.
          if (e.button === 2) { if (hit) { if (player.current) player.current.route = []; if (hit.person) onPerson?.(hit.id); else onInquire?.(hit.id); } return; }
          if (hit && nearRef.current?.id === hit.id) { if (player.current) player.current.route = []; if (hit.person) onPerson?.(hit.id); else onInquire?.(hit.id); return; }
          walkCb.current?.(); const aim = hit ? { x: hit.x + hit.w / 2, y: hit.y + hit.h * 0.92 } : { x, y };
          const ground = groundAtPoint(scene.current?.tiles ?? [], aim.x, aim.y, layersShown.land) ?? groundAtPoint(scene.current?.tiles ?? [], x, y, layersShown.land); if (ground) walkTo(ground); return;
        }
        if (hit?.person) { onPerson?.(hit.id); return; }
        // A real scene referent opens its own record; empty ground is a walk target.
        if (hit) { onInquire?.(hit.id); return; }
        const ground = groundAtPoint(scene.current?.tiles ?? [], x, y, layersShown.land); if (ground) walkTo(ground);
      }}
      onContextMenu={e => { if (walkFirst) e.preventDefault(); }}
      onPointerCancel={() => { tap.current = null; }}>
      <canvas ref={cv} tabIndex={reveal ? undefined : 0} aria-label={reveal ? 'Illustrated isometric territory' : 'Walkable isometric world. Click ground or use WASD and arrow keys to walk.'} className="absolute inset-0 h-full w-full outline-none" />
      {(!ready || shifting.current) && <span role="status" className="absolute bottom-4 left-4 bg-background/85 px-2 py-1 text-sm text-foreground">{error ? 'This ground could not be drawn.' : shifting.current ? 'The next ground is taking shape…' : 'Shaping this ground…'}</span>}
      {walkFirst && near && !reveal && !paused && <button type="button" className="play-investigate" onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()}
        onClick={() => { if (player.current) player.current.route = []; if (near.person) onPerson?.(near.id); else onInquire?.(near.id); }}>{near.person ? 'Talk' : 'Investigate'}</button>}
    </div>
    {!reveal && !full && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
      <span>{player.current ? `You are ${player.current.name}.` : 'Finding someone for you to walk with…'}</span>
      <span className={compact ? 'text-xs' : ''}>Click or tap to walk · WASD / arrow keys</span>
    </div>}
  </div>;
}
