import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { startFlow, type Flow } from '@/lib/primordial-flow';
import { planGeology, terrainAt, type GeoPlan } from '@/lib/geology';
import { bodyBubbles, bodyParts } from '@/lib/body-parts';
import { growCells, type BodyCell } from '@/lib/body-cells';
import { hash } from '@/lib/library';
import { aliveAt, canvasState, placeLineages, settlePolyhedral, signOf, type TrackRow, type Terrain } from '@/lib/world-canvas';
import type { GenesisFrame } from '@/lib/genesis-history';
import type { NativeCivilization } from '@/lib/native-civilization';
import { paletteOf } from '@/lib/world-palette';
import { geometryOf } from '@/lib/polyhedral-substrate';
import { viewAt } from '@/lib/iso';

import { cradleSignatures, inkFrameAt, replayInkEcology, pigmentToken } from '@/lib/ink-ecology';
import { InkEcology } from './InkEcology';
import { SettlementFigures } from './SettlementFigures';
import { SubstrateField, UP } from './SubstrateField';
import { GroundCanvas } from './GroundCanvas';
import { packedWorldOf } from '@/lib/polyhedral-tessellation';
import { polyPath, voronoi } from '@/lib/unified-substrate';
import { motifsOf } from '@/lib/cellular-patterns';

/** Each lineage's body, drawn once from its part ledger (body-parts.ts) and referenced by every individual of it, so a thousand plants cost a thousand <use>s. */
/** Bodies render as a Voronoi foam of their grown cells (the same tiling rule as ground and settlements), each tile kept inside its cell's reach. */
const foamCache = new WeakMap<BodyCell[], string[]>();
function foamOf(cells: BodyCell[]): string[] {
  const hit = foamCache.get(cells); if (hit) return hit;
  const out = cells.map((a, i) => { let poly = Array.from({ length: 8 }, (_, k) => ({ x: a.x + Math.cos(k * Math.PI / 4) * a.r * 1.3, y: a.y + Math.sin(k * Math.PI / 4) * a.r * 1.3 }));
    for (let j = 0; j < cells.length && poly.length; j++) { if (j === i) continue; const b = cells[j]; if (!b) continue; if (Math.hypot(b.x - a.x, b.y - a.y) > (a.r + b.r) * 1.3) continue; poly = voronoi([{ x: a.x, y: a.y }, { x: b.x, y: b.y }], poly)[0] ?? []; }
    return polyPath(poly); });
  foamCache.set(cells, out); return out;
}
const BodyDefs = React.memo(function BodyDefs({ bodies }: { bodies: { id: string; cells: BodyCell[] }[] }) {
  return <defs>{bodies.map(b => { const d = foamOf(b.cells); return <g key={b.id} id={`bb-${b.id}`}>{b.cells.map((x, i) => <path key={i} d={d[i]} fill={x.fill} stroke={x.stroke} strokeWidth={Math.max(0.3, x.r * 0.12)} fillOpacity={x.inner ? 1 : 0.85} />)}</g>; })}</defs>;});
const BASE: Record<string, number> = { harvester: 46, ingestor: 24, recycler: 6, microbe: 0, person: 40 };
type Cam = { x: number; y: number; width: number };

/** One persistent canvas for the whole descent: the camera pans and zooms, the scene never cuts. */
export function WorldCanvas({ seed, frames, index, paused, speed, world, prologue, onPrologueDone, resetKey, onTrack, onCaption, onLocalFrames, settled = false, quickPrologue = false, interact }: {
  seed: number; frames: GenesisFrame[]; index: number; paused: boolean; speed: number; world: NativeCivilization | null;
  prologue: boolean; onPrologueDone: () => void; resetKey: number; onTrack?: (rows: TrackRow[]) => void; onCaption?: (text: string) => void;
  onLocalFrames?: (signatures: string[]) => void;
  /** In the game itself the opening is already over: the same ground (settled from the same cascade) and its life, with the people on it. */
  settled?: boolean;
  quickPrologue?: boolean;
  interact?: { personId: string; onPerson: (id: string) => void; onRecord: (id: string) => void; groundOf: (siteId: string) => string | undefined; label: (text: string) => string };
}) {
  const bloomId = useId().replace(/:/g, '');
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => { const media = window.matchMedia('(prefers-reduced-motion: reduce)'); const update = () => setReducedMotion(media.matches); update(); media.addEventListener('change', update); return () => media.removeEventListener('change', update); }, []);
  const flow = useRef<Flow>(startFlow(seed)), [terrain, setTerrainRaw] = useState<Terrain | null>(null), [geo, setGeo] = useState<{ base: Terrain; plan: GeoPlan } | null>(null), smoothT = useRef(0);
  // The settled cells become ground; its geologic history (one landmass, then plates drifting or a hotspot lid, seas and rivers) is planned from the world's affordances and replayed over the land stage.
  const setTerrain = (base: Terrain | null) => { if (!base) { setGeo(null); setTerrainRaw(null); return; } const plan = planGeology(base, world?.descent.pav, seed); setGeo({ base, plan }); setTerrainRaw(terrainAt(base, plan, 1)); };
  const cam = useRef<Cam>({ x: 0, y: 0, width: 220 }), clock = useRef(0), done = useRef(false);
  const smoothG = useRef(-1), focusRef = useRef<Cam | null>(null);
  const geometry = useMemo(() => geometryOf(seed, world?.descent.pav, 90), [seed, world?.descent.pav]);
  const [, setTick] = useState(0);
  useEffect(() => {
    flow.current = startFlow(seed); smoothT.current = settled ? 1 : 0; done.current = settled; clock.current = 0;
    smoothG.current = settled ? 1e6 : -1; cam.current = { x: 0, y: 0, width: 240 }; focusRef.current = null;
    setTerrain(settlePolyhedral(geometry));
  }, [seed, resetKey, settled, geometry]);
  const base = canvasState(frames, prologue ? -1 : index), state = settled ? { ...base, stage: 'people' as const, land: 1, generation: Number.MAX_SAFE_INTEGER, lifeBegun: true } : base;
  const radiation = world?.descent.radiation;
  const placed = useMemo(() => terrain && radiation ? new Map([...placeLineages(terrain, radiation.nodes.filter(n => n.niche !== 'virus'), seed)].map(([id,p]) => { const h = Math.max(.25, (terrain.cells[p.cell]?.elev ?? 0) * 10); return [id, { ...p, x: p.x-h, y: p.y-h }]; })) : null, [terrain, radiation, seed]);
  const surfaceTerrain = useMemo(() => terrain ? { ...terrain, cells: terrain.cells.map(c => { const h = Math.max(.25, c.elev * 10); return { ...c, x: c.x - h, y: c.y - h, ...(c.poly ? { poly: c.poly.map(p => ({ x: p.x - h, y: p.y - h })) } : {}) }; }) } : null, [terrain]);
  const sitePos = useMemo(() => {
    const m = new Map<string, { x: number; y: number }>();
    if (!terrain || !world) return m;
    for (const [i, s] of world.sites.entries()) {
      const p = placed?.get(s.ecologyId), c = terrain.cells[(i * 37) % Math.max(1, terrain.cells.length)];
      m.set(s.id, p ? { x: p.x, y: p.y } : { x: c?.x ?? terrain.cx, y: c?.y ?? terrain.cy });
    }
    return m;
  }, [terrain, world, placed]);
  const ecology = useMemo(() => terrain && radiation ? replayInkEcology(terrain, radiation.nodes, seed, world?.descent.pav) : null, [terrain, radiation, seed, world?.descent.pav]);
  useEffect(() => { if (ecology && terrain) onLocalFrames?.(cradleSignatures(ecology, terrain)); }, [ecology, terrain, onLocalFrames]);
  // One stable cradle: the lens approaches its wet/mineral margin, never jumps to a random new lineage.
  const target = useMemo((): Cam | null => {
    if (!terrain) return null;
    const wide = { x: terrain.cx, y: terrain.cy, width: terrain.radius * 2.5 };

    const cradle = ecology?.cradle === undefined ? undefined : terrain.cells[ecology.cradle];
    // The opening ends at street level in the first settlement: the lens glides from the cradle down onto its dwellings and people.
    const first = world?.sites[0] && sitePos.get(world.sites[0].id);
    if ((settled || state.stage === 'people') && first) return { x: first.x, y: first.y, width: Math.max(terrain.radius * 0.42, 35) };
    if (!cradle) return wide;
    const progress = state.stage === 'land' ? state.land * 0.7 : 0.7 + 0.3 * Math.min(1, state.generation / 24);
    const eased = progress * progress * (3 - 2 * progress);
    return { x: wide.x + (cradle.x - wide.x) * eased, y: wide.y + (cradle.y - wide.y) * eased, width: wide.width + (Math.max(cradle.r * 4, terrain.radius * 0.32) - wide.width) * eased };
  }, [terrain, ecology, state.stage, state.land, state.generation, settled, world, sitePos]);
  const targetRef = useRef(target); targetRef.current = target;
  const maxGen = useMemo(() => Math.max(0, ...(radiation?.nodes ?? []).map(n => n.generation)) + 1, [radiation]);
  const landRef = useRef(1); landRef.current = state.land;
  const targetGen = useRef(-1); targetGen.current = state.stage === 'land' ? -1 : state.stage === 'life' ? state.generation : maxGen;
  useEffect(() => {
    if (paused) return;
    let last: number | undefined, req = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - (last ?? now)) / 1000) * speed; last = now; const cdt = dt / Math.max(1, speed) * Math.min(speed, 2);
      clock.current += cdt;
      if (!done.current) {
        // One short material settling beat, not a second replay of invisible bubble divisions.
        const duration = reducedMotion ? 0.15 : 2.4;
        smoothT.current = Math.min(0.18, clock.current / duration * 0.18);
        onCaption?.('Mineral relief, solvent basins and living margins');
        if (clock.current >= duration) { done.current = true; onPrologueDone(); }
      } else {
        const wantLand = settled ? 1 : 0.18 + landRef.current * 0.82;
        // Relief approaches each recorded beat smoothly without re-making its faces.
        smoothT.current += (wantLand - smoothT.current) * Math.min(1, cdt * 1.5);
        smoothG.current = targetGen.current;
        const t = targetRef.current;
        if (t) { if (settled && !focusRef.current) { cam.current = t; focusRef.current = t; } const k = reducedMotion ? 1 : 1 - Math.exp(-cdt * 0.32); cam.current = { x: cam.current.x + (t.x - cam.current.x) * k, y: cam.current.y + (t.y - cam.current.y) * k, width: cam.current.width + (t.width - cam.current.width) * k }; }
      }
      // Stop-motion matter needs only a gentle camera refresh, not a full SVG reconciliation at 60 Hz.
      if (now - lastPaint >= 66) { lastPaint = now; setTick(n => n + 1); }
      req = requestAnimationFrame(loop);
    };
    let lastPaint = 0;
    req = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(req);
  }, [paused, speed, onPrologueDone, onCaption, reducedMotion, quickPrologue]);

  const g = state.stage === 'land' ? -1 : Math.min(state.generation, maxGen);
  const ink = useMemo(() => ecology && g >= 0 ? inkFrameAt(ecology, g) : undefined, [ecology, g]);
  const life = useMemo(() => {
    const terrain = surfaceTerrain;
    if (!placed || !terrain || !ink) return null;
    const trails = [...placed.values()].filter(p => p.node.niche === 'ingestor' && aliveAt(p.node, g)).slice(0, 40).map(p => {
      const home = terrain.cells[p.cell]; if (!home) return null;
      const track = ink.tracks.find(t => t.from === home.id), destination = track ? terrain.cells[track.to] : undefined;
      const route = destination ? [home, destination] : [home];
      return { p, route, d: `M ${route.map(c => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' L ')}` };
    }).filter((t): t is NonNullable<typeof t> => t !== null);
    const plants = ink.patches.flatMap(p => {
      const n = placed.get(p.lineageId)?.node, cell = terrain.cells[p.cell]; if (!n || !cell || p.cover < 0.025) return [];
      const h = hash(p.id), x = cell.x + ((h % 100) / 100 - 0.5) * cell.r * 0.5, y = cell.y + (((h >>> 7) % 100) / 100 - 0.5) * cell.r * 0.5;
      return [{ id: p.id, nid: n.id, niche: n.niche, x, y, r: cell.r, s: cell.r * (0.35 + n.traits.size * 0.55) * Math.sqrt(p.cover), growth: Math.min(1, p.cover * 2), cls: '', color: pigmentToken(n, world?.descent.pav) }];
    });
    const held = new Map<string, number>();
    for (const p of ink.patches) if (p.cover > 0.01) held.set(p.lineageId, (held.get(p.lineageId) ?? 0) + 1);
    for (const t of trails) held.set(t.p.node.id, t.route.length);
    const rows: TrackRow[] = [...placed.values()].filter(p => p.node.generation <= g && (p.node.extinctAt === undefined || p.node.extinctAt > p.node.generation)).map(p => ({ node: p.node, id: p.node.id, niche: p.node.niche, generation: p.node.generation, cells: aliveAt(p.node, g) ? held.get(p.node.id) ?? 0 : 0, total: terrain.cells.length, fresh: g - p.node.generation < 3, gone: !aliveAt(p.node, g), sign: signOf(p.node) })).sort((a, b) => b.generation - a.generation);
    return { plants, trails, rows };
  }, [placed, surfaceTerrain, ink, g, world?.descent.pav]);
  const lifeRows = life?.rows;
  useEffect(() => { if (lifeRows && onTrack) onTrack(lifeRows); }, [lifeRows, onTrack]);

  const pal = useMemo(() => paletteOf(world?.descent.pav), [world?.descent.pav]);
  // How far the ground has worn: nothing at first, then the whole descent's worth, faster where the IAS lets things weather.
  const wear = (state.stage === 'land' ? 0 : Math.max(0, Math.min(1, (g + 1) / Math.max(1, maxGen)))) * pal.erosion;
  // The cutaway rises above the ground plane; centre the lens on its actual substrate height.
  // Plane shift: the opening is seen flat from straight overhead, and tilts into isometric relief as the land forms.
  const mu = 1;
  const { project, upright, matrix: ISO_MATRIX } = viewAt(mu);
  const voidK = settled ? 0 : !terrain ? Math.max(0, 1 - clock.current / 6) * 0.85 + 0.15 : state.stage === 'land' ? 0.15 * (1 - state.land) : 0;
  const focusCell = terrain?.cells.reduce<import('@/lib/world-canvas').TerrainCell | undefined>((best, cell) => !best || Math.hypot(cell.x - cam.current.x, cell.y - cam.current.y) < Math.hypot(best.x - cam.current.x, best.y - cam.current.y) ? cell : best, undefined);
  const f = flow.current, c = cam.current, vc = project(c.x, c.y, terrain && done.current ? (0.6 + (focusCell?.elev ?? 0) * 0.4) * 5 : 0), vw = c.width * 1.3, vh = vw * 0.66;
  const visible = (x: number, y: number, r = 0) => { const p = project(x, y); return Math.abs(p.sx - vc.sx) < vw / 2 + r && Math.abs(p.sy - vc.sy) < vh / 2 + r; };
  const land = terrain ? state.land : 0, sw = Math.max(0.15, c.width / 500);
  const view = useMemo(() => geo ? terrainAt(geo.base, geo.plan, Math.round(smoothT.current * 60) / 60) : null, [geo, Math.round(smoothT.current * 60)]);
  const packed = useMemo(() => packedWorldOf(seed, world?.descent.pav, 90), [seed, world?.descent.pav]);
  // Live positions/heights from the drifting terrain, so canvas walls sit under the SVG tops exactly.
  const live = useMemo(() => { const n = packed.count, xy = new Float32Array(n * 2), h = new Float32Array(n);
    for (let i = 0; i < n; i++) { const cell = view?.cells[i]; xy[i * 2] = cell?.x ?? packed.positions[i * 3]!; xy[i * 2 + 1] = cell?.y ?? packed.positions[i * 3 + 1]!; h[i] = Math.max(0.25, cell ? cell.elev * 10 : (packed.elevation[i]! / 65535) * 10 * smoothT.current); }
    return { xy, h }; }, [packed, view]);
  const groundProj = useMemo(() => (x: number, y: number, z = 0) => project(x - z * UP, y - z * UP), [project]);
  const motifs = useMemo(() => motifsOf(seed), [seed]), pid = `ws${bloomId}`;
  // Bodies are grown from cells (body-cells.ts) once per lineage, and only for lineages that have appeared by the shown generation.
  const bodyCache = useRef(new Map<string, { id: string; cells: BodyCell[] }>());
  const bodies = useMemo(() => { if (!radiation) return []; const byId = new Map(radiation.nodes.map(n => [n.id, n])), cache = bodyCache.current;
    // Draw instantiated bodies only; retaining ancestry does not require thousands of hidden SVG definitions.
    const want = [...new Set([...(life?.plants ?? []).map(p => p.nid), ...(life?.trails ?? []).map(t => t.p.node.id)])];
    for (const id of want) if (!cache.has(id)) { const n = byId.get(id); if (!n) continue; const ps = bodyParts(n, byId); cache.set(id, { id, cells: growCells(bodyBubbles(n, ps), ps, 36) }); }
    const sap = radiation.sapientId ? byId.get(radiation.sapientId) : undefined;
    if (sap && !cache.has('person') && state.stage === 'people') { const ps = bodyParts(sap, byId); cache.set('person', { id: 'person', cells: growCells(bodyBubbles(sap, ps, true), ps, 60) }); }
    return want.flatMap(id => { const body = cache.get(id); return body ? [body] : []; }).concat(cache.get('person') ? [cache.get('person')].filter((b): b is { id: string; cells: BodyCell[] } => b !== undefined) : []); }, [radiation, state.stage, life]);
  const ep = state.stage === 'people' ? world?.episodes.find(e => e.id === frames[index]?.id) : undefined;
  const time = settled ? clock.current : Math.max(0, g);
  const wvars = { '--wg0': pal.ground[0], '--wg1': pal.ground[1], '--wg2': pal.ground[2], '--wg3': pal.ground[3], '--wwater': pal.water, '--wmineral': pal.mineral, '--wmineral-dark': pal.mineralDark, '--wvoid': pal.void, '--wenergy': pal.energy, '--wflow': pal.flow, '--wstructure': pal.structure } as React.CSSProperties;
  return <svg data-stage={state.stage} data-cradle={ecology?.cradle} data-beat={g} style={wvars} className="genesis-plate world-canvas" viewBox={`${vc.sx - vw / 2} ${vc.sy - vh / 2} ${vw} ${vh}`} role="img"
    aria-label={view ? `World ${seed}: ${state.stage === 'land' ? 'ground and water forming' : state.stage === 'life' ? `living lineages, generation ${g}` : 'inhabited ground'}` : `Primordial matter: ${f.blobs.length} bodies, ${f.divisions} divisions`}>
    <rect x={vc.sx - vw} y={vc.sy - vh} width={vw * 2} height={vh * 2} fill="var(--wvoid)" style={{ opacity: voidK }} pointerEvents="none" />
    <defs><filter id={bloomId} x="-35%" y="-35%" width="170%" height="170%" colorInterpolationFilters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.16" numOctaves="2" seed={seed % 997} result="fibres" /><feDisplacementMap in="SourceGraphic" in2="fibres" scale="2.2" xChannelSelector="R" yChannelSelector="G" /><feGaussianBlur stdDeviation="0.28" /></filter></defs>
    {bodies.length > 0 && <BodyDefs bodies={bodies} />}
    <defs>{(Object.keys(motifs) as (keyof typeof motifs)[]).map(sys => { const m = motifs[sys]; return <pattern key={sys} id={`${pid}-${sys}`} patternUnits="userSpaceOnUse" width={m.size*.22} height={m.size*.22} viewBox={`0 0 ${m.base ?? m.size} ${m.base ?? m.size}`}>{m.strokes.map((st, i) => <path key={i} d={st.d} fill={st.fill ? `var(--${st.ink})` : 'none'} stroke={`var(--${st.ink})`} strokeWidth={st.w ?? 0.4} strokeOpacity={0.7} />)}</pattern>; })}</defs>
    <GroundCanvas world={packed} vb={[vc.sx - vw / 2, vc.sy - vh / 2, vw, vh]} proj={groundProj} live={live} frame={Math.round(c.x * 10) + Math.round(c.width * 100) * 7919} />
    <g transform={ISO_MATRIX}>
    <SubstrateField walls={false} seed={seed} pav={world?.descent.pav} t={smoothT.current} cx={0} cy={0} R={90} sw={sw} pid={pid} terrain={view ?? undefined} visible={visible} />
    {/* Physical features that grow and wear with the descent: ridges rise with the land then lower, valleys deepen where water gathers, sediment fans build at the sinks, mineral flecks show where it is dry. */}
    {view && land > 0.3 && view.cells.filter(x => x.elev > 0.45 && visible(x.x, x.y, x.r * 2)).map(x => { const hh = x.r * 0.55 * Math.min(1, (land - 0.3) / 0.5) * (1 - 0.6 * wear); return <path key={`rg${x.id}`} d={`M ${(x.x - x.r * 0.35).toFixed(1)} ${(x.y + x.r * 0.2).toFixed(1)} L ${x.x.toFixed(1)} ${(x.y - hh).toFixed(1)} L ${(x.x + x.r * 0.35).toFixed(1)} ${(x.y + x.r * 0.2).toFixed(1)}`} className="world-ridge" transform={upright(x.x, x.y)} />; })}
    {view && land > 0.3 && view.cells.filter(x => x.rock === 'volcano' && visible(x.x, x.y, x.r * 2)).map(x => <g key={`vc${x.id}`} transform={upright(x.x, x.y)}><path d={`M ${(x.x - x.r * 0.5).toFixed(1)} ${(x.y + x.r * 0.2).toFixed(1)} L ${(x.x - x.r * 0.12).toFixed(1)} ${(x.y - x.r * 0.8).toFixed(1)} L ${(x.x + x.r * 0.12).toFixed(1)} ${(x.y - x.r * 0.8).toFixed(1)} L ${(x.x + x.r * 0.5).toFixed(1)} ${(x.y + x.r * 0.2).toFixed(1)} Z`} className="world-volcano" /><path d={polyPath([{x:x.x-x.r*.14,y:x.y-x.r*.8},{x:x.x,y:x.y-x.r},{x:x.x+x.r*.14,y:x.y-x.r*.8}])} className="world-vent" /></g>)}
    
    {ink && surfaceTerrain && <InkEcology snapshot={ink} terrain={surfaceTerrain} visible={visible} filterId={bloomId} />}
    {life?.trails.map((t, i) => <path key={`t${t.p.node.id}:${i}`} d={t.d} className="world-trail" />)}
    {life?.plants.map((p, i) => visible(p.x, p.y, 40) ? <use key={`${p.id}:${i}`} href={`#bb-${p.nid}`} style={{ opacity: (p.cls.includes('withered') ? 0.35 : 0.95) * Math.min(1, p.growth + 0.25) }} transform={`${upright(p.x, p.y)} translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(p.s / 46).toFixed(3)}) translate(0 ${-(BASE[p.niche] ?? 0)})`} /> : null)}
    {life && placed && [...placed.values()].filter(p => aliveAt(p.node, g) && g - p.node.generation < 8 && visible(p.x, p.y, 40)).slice(0, 40).map(p => {
      const sz = Math.max(2.2, c.width / 70), fresh = g - p.node.generation < 2;
      return <g key={`sg${p.node.id}`} transform={`${upright(p.x, p.y)} translate(${p.x.toFixed(1)} ${(p.y - sz * 1.9).toFixed(1)}) scale(${sz})`} className={`world-sign${fresh ? ' world-sign-fresh' : ''}`}><path d={signOf(p.node)} /></g>;
    })}
    {life?.trails.map(({ p, route }, ti) => {
      const loop = route.length, u = ((time * (0.15 + p.node.traits.mobility * 0.3)) + (p.cell % 7) / 7) % 1 * loop, i = Math.floor(u), k = u - i;
      const a = route[i % loop], b = route[(i + 1) % loop]; if (!a || !b) return null; const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
      return visible(x, y, 20) ? <use key={`a${p.node.id}:${ti}`} href={`#bb-${p.node.id}`} transform={`${upright(x, y)} translate(${x.toFixed(1)} ${(y - Math.abs(Math.sin(time * 3 + ti)) * a.r * 0.04).toFixed(1)}) scale(${((a.r * (0.12 + p.node.traits.size * 0.2)) / 7).toFixed(3)}) translate(0 -24)`} /> : null;
    })}
    {state.stage === 'people' && world && world.sites.map(s => {
      const pos = sitePos.get(s.id); if (!pos || !view || !view.cells[0]) return null;
      const R = view.radius / 30;
      return <g key={s.id}>
        <path d={polyPath([{x:pos.x-R*3,y:pos.y-R},{x:pos.x-R,y:pos.y-R*3},{x:pos.x+R*3,y:pos.y-R},{x:pos.x+R*2,y:pos.y+R*2},{x:pos.x-R*2,y:pos.y+R*3}])} className="world-worked" {...(interact ? { style: { cursor: 'pointer' }, onClick: () => { const gid = interact.groundOf(s.id); if (gid) interact.onRecord(gid); } } : {})} />
        {interact && <text transform={upright(pos.x, pos.y)} x={pos.x} y={pos.y - R * 3.3} textAnchor="middle" className="native-map-label" style={{ fontSize: R * .45 }}>{interact.label(s.name)}</text>}
        {(() => { const firstCell = view.cells[0]; if (!firstCell) return null; const near = view.cells.reduce((b, c) => Math.hypot(c.x - pos.x, c.y - pos.y) < Math.hypot(b.x - pos.x, b.y - pos.y) ? c : b, firstCell);
          return <g transform={upright(pos.x, pos.y)}><SettlementFigures world={world} siteId={s.id} x={pos.x} y={pos.y} R={R} time={time} ground={{ moist: near.moist, elev: near.elev, ...(near.rock ? { rock: near.rock } : {}) }} {...(interact ? { personId: interact.personId, onPerson: interact.onPerson } : {})} /></g>; })()}
      </g>;
    })}
    {ep && world && (() => {
      const pa = world.people.find(p => p.id === ep.actor), pl = world.people.find(p => p.id === ep.listener);
      const a = sitePos.get(ep.visitSiteId ?? pa?.siteId ?? ''), b = sitePos.get(pl?.siteId ?? '');
      return a && b ? <path d={`M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${Math.min(a.y, b.y) - 20} ${b.x} ${b.y}`} className={`world-contact${ep.success ? '' : ' world-contact-repair'}`} /> : null;
    })()}
    </g>
  </svg>;
}
