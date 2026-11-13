import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PROLOGUE_SECONDS, blobPath, cellInterior, startFlow, stepFlow, type Flow } from '@/lib/primordial-flow';
import { planGeology, terrainAt, type GeoPlan } from '@/lib/geology';
import { bodyBubbles, bodyParts } from '@/lib/body-parts';
import { growCells, type BodyCell } from '@/lib/body-cells';
import { layStrata, type Rock } from '@/lib/geo-strata';
import { moundBubbles, type MoundBubble } from '@/lib/mounds';
import { hash } from '@/lib/library';
import { aliveAt, animalPath, canvasState, frondPath, matPath, placeLineages, settleTerrain, signOf, type TrackRow, type Terrain } from '@/lib/world-canvas';
import type { GenesisFrame } from '@/lib/genesis-history';
import type { NativeCivilization } from '@/lib/native-civilization';
import { lineageColor, paletteOf } from '@/lib/world-palette';
import { globCascade } from '@/lib/glob-cascade';
import { frameAt, replayOf, type Frame } from '@/lib/cascade-replay';
import { ISO_K, ISO_MATRIX, project, upright } from '@/lib/iso';

const STEP = 0.025;
// Stone colours for the strata (from the layers' own kinds); sea bubbles take the world's liquid.
const ROCK: Record<Rock | 'water', string> = { basement: 'oklch(0.52 0.02 60)', carbonate: 'oklch(0.86 0.03 85)', silica: 'oklch(0.78 0.04 230)', iron: 'oklch(0.55 0.13 40)', evaporite: 'oklch(0.92 0.03 20)', ash: 'oklch(0.34 0.01 60)', sediment: 'oklch(0.7 0.07 75)', water: 'var(--wwater)' };
/** Each lineage's body, drawn once from its part ledger (body-parts.ts) and referenced by every individual of it, so a thousand plants cost a thousand <use>s. */
const BodyDefs = React.memo(function BodyDefs({ bodies }: { bodies: { id: string; cells: BodyCell[] }[] }) {
  return <defs>{bodies.map(b => <g key={b.id} id={`bb-${b.id}`}>{b.cells.map((x, i) => <circle key={i} cx={x.x} cy={x.y} r={x.r} fill={x.fill} stroke={x.stroke} strokeWidth={Math.max(0.3, x.r * 0.14)} fillOpacity={x.inner ? 1 : 0.85} />)}</g>)}</defs>;
});
const BASE: Record<string, number> = { harvester: 46, ingestor: 24, recycler: 6, microbe: 0, person: 40 };
/** The ground as heaps of bubbles (mounds.ts). Memoised: it is redrawn only when the history has moved on a step, not every frame. */
const Mounds = React.memo(function Mounds({ bubbles }: { bubbles: MoundBubble[] }) {
  return <g>{bubbles.map((b, i) => { const p = project(b.x, b.y, b.z);
    return <g key={i} className={b.kind === 'water' ? 'mound-water' : 'mound'}><circle cx={p.sx} cy={p.sy} r={b.r} style={{ fill: ROCK[b.kind] }} className="mound-bubble" /><circle cx={p.sx - b.r * 0.3} cy={p.sy - b.r * 0.33} r={b.r * 0.28} className="flow-glint" /></g>; })}</g>;
});
type Cam = { x: number; y: number; width: number };

/** One persistent canvas for the whole descent: the camera pans and zooms, the scene never cuts. */
export function WorldCanvas({ seed, frames, index, paused, speed, world, prologue, onPrologueDone, resetKey, onTrack, onCaption, settled = false, interact }: {
  seed: number; frames: GenesisFrame[]; index: number; paused: boolean; speed: number; world: NativeCivilization | null;
  prologue: boolean; onPrologueDone: () => void; resetKey: number; onTrack?: (rows: TrackRow[]) => void; onCaption?: (text: string) => void;
  /** In the game itself the opening is already over: the same ground (settled from the same cascade) and its life, with the people on it. */
  settled?: boolean;
  interact?: { personId: string; onPerson: (id: string) => void; onRecord: (id: string) => void; groundOf: (siteId: string) => string | undefined; label: (text: string) => string };
}) {
  const flow = useRef<Flow>(startFlow(seed)), [terrain, setTerrainRaw] = useState<Terrain | null>(null), [geo, setGeo] = useState<{ base: Terrain; plan: GeoPlan } | null>(null), smoothT = useRef(0);
  // The settled cells become ground; its geologic history (one landmass, then plates drifting or a hotspot lid, seas and rivers) is planned from the world's affordances and replayed over the land stage.
  const setTerrain = (base: Terrain | null) => { if (!base) { setGeo(null); setTerrainRaw(null); return; } const plan = planGeology(base, world?.descent.pav, seed); setGeo({ base, plan }); setTerrainRaw(terrainAt(base, plan, 1)); };
  const cam = useRef<Cam>({ x: 0, y: 0, width: 220 }), clock = useRef(0), carry = useRef(0), done = useRef(false);
  const frozen = useRef<string[]>([]), smoothG = useRef(-1), replayT = useRef(0), replayFrame = useRef<Frame | null>(null), lastCaption = useRef(''), lastBubbles = useRef<Frame | null>(null), doneAt = useRef(0), focusRef = useRef<Cam | null>(null);
  // The opening is the real glob cascade for this world's IAS (cascade-replay.ts); a toy flow only if no IAS is at hand.
  const replay = useMemo(() => world?.descent.pav ? replayOf(globCascade(seed, world.descent.pav), seed) : null, [seed, world?.descent.pav]);
  const [, setTick] = useState(0);
  useEffect(() => { flow.current = startFlow(seed); setTerrain(null); smoothT.current = settled ? 1 : 0; done.current = false; clock.current = 0; carry.current = 0; smoothG.current = -1; replayT.current = 0; replayFrame.current = null; lastBubbles.current = null; doneAt.current = 0; cam.current = { x: 0, y: 0, width: 220 };
    if (settled && replay) { done.current = true; flow.current = replay.final; frozen.current = replay.final.blobs.slice(1).map(b => blobPath(b, 0)); smoothG.current = 1e6; setTerrain(settleTerrain(replay.final)); } }, [seed, resetKey, settled, replay]);
  const base = canvasState(frames, prologue ? -1 : index), state = settled ? { ...base, stage: 'people' as const, land: 1, generation: Number.MAX_SAFE_INTEGER, lifeBegun: true } : base;
  const radiation = world?.descent.radiation;
  const placed = useMemo(() => terrain && radiation ? placeLineages(terrain, radiation.nodes.filter(n => n.niche !== 'virus'), seed) : null, [terrain, radiation, seed]);
  const sitePos = useMemo(() => {
    const m = new Map<string, { x: number; y: number }>();
    if (!terrain || !world) return m;
    for (const [i, s] of world.sites.entries()) {
      const p = placed?.get(s.ecologyId), c = terrain.cells[(i * 37) % Math.max(1, terrain.cells.length)];
      m.set(s.id, p ? { x: p.x, y: p.y } : { x: c?.x ?? terrain.cx, y: c?.y ?? terrain.cy });
    }
    return m;
  }, [terrain, world, placed]);
  // Where the most change is happening right now, at this stage of the descent.
  const target = useMemo((): Cam | null => {
    if (!terrain) return null;
    const R = terrain.radius, wide = { x: terrain.cx, y: terrain.cy, width: R * 2.5 };
    if (settled) return wide;
    if (state.stage === 'land') {
      const k = Math.floor(state.land * terrain.edges.length), e = terrain.edges[Math.max(0, k - 1)], c = e ? terrain.cells[e.from] : undefined;
      return index % 6 === 5 || !c ? wide : { x: c.x, y: c.y, width: R * 0.9 };
    }
    if (state.stage === 'life' && placed) {
      const born = [...placed.values()].filter(p => p.node.generation === state.generation).sort((a, b) => b.node.population - a.node.population)[0];
      return state.generation % 7 === 6 || !born ? wide : { x: born.x, y: born.y, width: R * (0.35 + (index % 3) * 0.15) };
    }
    const ep = world?.episodes.find(e => e.id === frames[index]?.id), actor = world?.people.find(p => p.id === ep?.actor);
    const s = sitePos.get(ep?.visitSiteId ?? actor?.siteId ?? world?.sites[0]?.id ?? '');
    return index % 8 === 7 || !s ? wide : { x: s.x, y: s.y, width: R * 0.4 };
  }, [terrain, state.stage, state.land, state.generation, index, placed, world, frames, sitePos, settled]);
  const targetRef = useRef(target); targetRef.current = target;
  // Interesting places to linger on: the highest ground, where water gathers most, where the newest living lineages are.
  const interest = useMemo((): Cam[] => {
    if (!terrain) return [];
    const R = terrain.radius, hi = [...terrain.cells].sort((a, b) => b.elev - a.elev)[0], sink = [...terrain.cells].filter(c => c.sink).sort((a, b) => b.acc - a.acc)[0], wet = [...terrain.cells].sort((a, b) => b.moist - a.moist)[0];
    const pts: Cam[] = [{ x: terrain.cx, y: terrain.cy, width: R * 2.6 }];
    for (const c of [hi, sink, wet]) if (c) pts.push({ x: c.x, y: c.y, width: R * 0.7 }, { x: c.x, y: c.y, width: R * 0.5 });
    if (placed) for (const p of [...placed.values()].filter(q => q.node.generation > 0).sort((a, b) => b.node.generation - a.node.generation).slice(0, 4)) pts.push({ x: p.x, y: p.y, width: R * 0.32 });
    if (settled) for (const p of sitePos.values()) pts.push({ x: p.x, y: p.y, width: R * 0.5 });
    return pts;
  }, [terrain, placed, settled, sitePos]);
  const interestRef = useRef(interest); interestRef.current = interest;
  const terrainR = useRef<number | null>(null); terrainR.current = terrain?.radius ?? null;
  const maxGen = useMemo(() => Math.max(0, ...(radiation?.nodes ?? []).map(n => n.generation)) + 1, [radiation]);
  const landRef = useRef(1); landRef.current = state.land;
  const targetGen = useRef(-1); targetGen.current = state.stage === 'land' ? -1 : state.stage === 'life' ? state.generation : maxGen;
  useEffect(() => {
    if (paused) return;
    let last: number | undefined, req = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - (last ?? now)) / 1000) * speed; last = now; const cdt = dt / Math.max(1, speed) * Math.min(speed, 2);
      const f = flow.current;
      if (!done.current && replay) {
        replayT.current += dt;
        const fr = frameAt(replay, replayT.current); replayFrame.current = fr; lastBubbles.current = fr;
        // The camera never rests: it fits the whole cluster, then goes in on the hottest or newest bubble, then out again.
        const slot = Math.floor(replayT.current / 10), pick = fr.blobs.length ? [...fr.blobs].sort((a, b) => (b.energy + b.flash) - (a.energy + a.flash))[slot % Math.min(5, fr.blobs.length)] : undefined;
        const want: Cam = slot % 2 === 1 && pick && !fr.done ? { x: pick.x, y: pick.y, width: Math.max(40, pick.r * 9) } : fr.cam, k = Math.min(1, cdt * 0.3);
        cam.current = replayT.current < 0.1 ? fr.cam : { x: cam.current.x + (want.x - cam.current.x) * k, y: cam.current.y + (want.y - cam.current.y) * k, width: cam.current.width + (want.width - cam.current.width) * k };
        if (fr.caption !== lastCaption.current) { lastCaption.current = fr.caption; onCaption?.(fr.caption); }
        if (fr.done) {
          done.current = true; flow.current = replay.final; replayFrame.current = null; doneAt.current = clock.current;
          frozen.current = replay.final.blobs.slice(1).map(b => blobPath(b, 0));
          setTerrain(settleTerrain(replay.final)); onPrologueDone();
        }
      } else if (!done.current) {
        // Fixed steps make the opening, and so the land it becomes, the same for a given world.
        carry.current += dt;
        while (carry.current >= STEP && f.time < PROLOGUE_SECONDS) { stepFlow(f, STEP); carry.current -= STEP; }
        cam.current = { ...f.focus };
        if (f.time >= PROLOGUE_SECONDS) {
          done.current = true;
          frozen.current = f.blobs.slice(1).map(b => blobPath(b, f.time));
          setTerrain(settleTerrain(f)); onPrologueDone();
        }
      } else {
        clock.current += dt;
        smoothT.current += (landRef.current - smoothT.current) * Math.min(1, cdt * 0.5);
        // Life is let to grow between recorded generations rather than jump: the shown generation eases toward the recorded one.
        const tg = targetGen.current; smoothG.current += (tg - smoothG.current) * Math.min(1, dt * 1.6) + Math.sign(tg - smoothG.current) * Math.min(Math.abs(tg - smoothG.current), dt * 0.4);
        let t = targetRef.current; const pts = interestRef.current;
        // Wide shots alternate with the most interesting places (ridges, sinks, newest lineages), and the lens breathes in and out.
        if (t && terrainR.current && t.width >= terrainR.current * 2 && pts.length) t = pts[Math.floor(clock.current / 18) % pts.length]!;
        if (t) t = { ...t, width: t.width * (1 + 0.07 * Math.sin(clock.current * 0.07)) };
        if (t) { const k = Math.min(1, cdt * 0.15); cam.current = { x: cam.current.x + (t.x - cam.current.x) * k, y: cam.current.y + (t.y - cam.current.y) * k, width: cam.current.width + (t.width - cam.current.width) * k }; }
      }
      setTick(n => n + 1);
      req = requestAnimationFrame(loop);
    };
    req = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(req);
  }, [paused, speed, onPrologueDone, replay, onCaption]);

  const g = state.stage === 'land' ? -1 : Math.round(Math.min(smoothG.current, maxGen) * 4) / 4; // quarter generations: growth is seen between records
  const life = useMemo(() => {
    if (!placed || !terrain || state.stage === 'land') return null;
    const alive = [...placed.values()].filter(p => aliveAt(p.node, g));
    const withering = [...placed.values()].filter(p => p.node.extinctAt !== undefined && p.node.extinctAt <= g && p.node.extinctAt > g - 4);
    const eaters = alive.filter(p => p.node.niche === 'ingestor').sort((a, b) => b.node.population - a.node.population).slice(0, 40);
    const trails = eaters.map(p => {
      const home = terrain.cells[p.cell]!, route = [home, ...home.near.slice(0, 3).map(i => terrain.cells[i]!)];
      return { p, route, d: `M ${route.map(c => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' L ')} Z` };
    });
    const grazed = new Set(trails.flatMap(t => t.route.map(c => c.id)));
    const growers = [...alive.filter(p => p.node.niche !== 'ingestor').sort((a, b) => b.node.population - a.node.population).slice(0, 120), ...withering.slice(0, 30)];
    const maxPop = Math.max(1, ...growers.map(p => p.node.population));
    // A thriving lineage spreads over its own cell and the cells beside it: colonisation is visible.
    const plants = growers.flatMap(p => {
      const n = p.node, home = terrain.cells[p.cell]!, dead = !aliveAt(n, g), growth = Math.max(0.05, Math.min(1, (g - n.generation + 0.5) / 4));
      const spread = dead ? 1 : 1 + Math.round(5 * Math.sqrt(n.population / maxPop) * growth);
      const cells = [home, ...home.near.map(i => terrain.cells[i]!).sort((a, b) => b.moist - a.moist)].slice(0, spread);
      return cells.map((cell, k) => {
        const h = (n.generation * 977 + cell.id * 131 + k * 17) >>> 0, x = k ? cell.x + ((h % 100) / 100 - 0.5) * cell.r : p.x, y = k ? cell.y + (((h >>> 7) % 100) / 100 - 0.5) * cell.r : p.y;
        const s = cell.r * (0.95 + n.traits.size * 0.9) * (k ? 0.75 : 1);
        const cls = `world-${n.niche}${grazed.has(cell.id) ? ' world-grazed' : ''}${dead ? ' world-withered' : ''}`;
        const d = n.niche === 'harvester' && n.traits.branching >= 0.45 ? frondPath(x, y, s, -Math.PI / 2 - 0.5 + (h % 10) / 10, 1 + Math.round(n.traits.branching * 1.6), growth)
          : n.niche === 'recycler' ? `M ${(x - s * 0.15).toFixed(1)} ${y.toFixed(1)} a ${(s * 0.15).toFixed(1)} ${(s * 0.15).toFixed(1)} 0 1 0 ${(s * 0.3).toFixed(1)} 0 a ${(s * 0.09).toFixed(1)} ${(s * 0.09).toFixed(1)} 0 1 0 ${(-s * 0.18).toFixed(1)} 0`
          : matPath(x, y, s * (n.niche === 'microbe' ? 0.5 : 0.65), 10 + Math.round(n.traits.cohesion * 22 * growth), h);
        return { id: `${n.id}:${cell.id}`, nid: n.id, niche: n.niche as string, s, d, cls, upright: n.niche === 'harvester' && n.traits.branching >= 0.45, x, y, color: lineageColor(n).stroke, r: cell.r, growth };
      });
    });
    // Every lineage that has appeared is tracked: its sign, when it came, and how many cells of the world it holds now.
    const held = new Map<string, number>();
    for (const q of plants) held.set(q.nid, (held.get(q.nid) ?? 0) + 1);
    for (const t of trails) held.set(t.p.node.id, t.route.length);
    // Only lineages that stood at least a generation are tracked: most daughters are lost the moment they appear.
    const rows: TrackRow[] = [...placed.values()].filter(p => p.node.generation <= g && (p.node.extinctAt === undefined || p.node.extinctAt > p.node.generation)).map(p => {
      const gone = !aliveAt(p.node, g);
      return { node: p.node, id: p.node.id, niche: p.node.niche, generation: p.node.generation, cells: gone ? 0 : held.get(p.node.id) ?? 1, total: terrain.cells.length, fresh: g - p.node.generation < 3, gone, sign: signOf(p.node) };
    }).sort((a, b) => b.generation - a.generation);
    return { plants, trails, rows };
  }, [placed, terrain, g, state.stage]);
  const lifeRows = life?.rows;
  useEffect(() => { if (lifeRows && onTrack) onTrack(lifeRows); }, [lifeRows, onTrack]);

  const pal = useMemo(() => paletteOf(world?.descent.pav), [world?.descent.pav]);
  // How far the ground has worn: nothing at first, then the whole descent's worth, faster where the IAS lets things weather.
  const wear = (state.stage === 'land' ? 0 : Math.max(0, Math.min(1, (g + 1) / Math.max(1, maxGen)))) * pal.erosion;
  const f = flow.current, c = cam.current, vc = project(c.x, c.y), vw = c.width * 1.3, vh = vw * 0.66;
  const visible = (x: number, y: number, r = 0) => { const p = project(x, y); return Math.abs(p.sx - vc.sx) < vw / 2 + r && Math.abs(p.sy - vc.sy) < vh / 2 + r; };
  const land = terrain ? state.land : 0, sw = Math.max(0.15, c.width / 500);
  const view = useMemo(() => geo ? terrainAt(geo.base, geo.plan, Math.round(smoothT.current * 60) / 60) : null, [geo, Math.round(smoothT.current * 60)]);
  const strata = useMemo(() => terrain && geo ? layStrata(terrain, world?.descent.pav, seed, geo.plan.vigor) : null, [terrain, geo, world?.descent.pav, seed]);
  const mounds = useMemo(() => view && strata ? moundBubbles(view, strata, Math.round(smoothT.current * 60) / 60, seed) : [], [view, strata, seed]);
  // Bodies are grown from cells (body-cells.ts) once per lineage, and only for lineages that have appeared by the shown generation.
  const bodyCache = useRef(new Map<string, { id: string; cells: BodyCell[] }>());
  const bodies = useMemo(() => { if (!radiation) return []; const byId = new Map(radiation.nodes.map(n => [n.id, n])), cache = bodyCache.current;
    const want = radiation.nodes.filter(n => n.niche !== 'virus' && n.generation <= (state.stage === 'land' ? -1 : g)).map(n => n.id);
    for (const id of want) if (!cache.has(id)) { const n = byId.get(id)!, ps = bodyParts(n, byId); cache.set(id, { id, cells: growCells(bodyBubbles(n, ps), ps, 36) }); }
    const sap = radiation.sapientId ? byId.get(radiation.sapientId) : undefined;
    if (sap && !cache.has('person') && state.stage === 'people') { const ps = bodyParts(sap, byId); cache.set('person', { id: 'person', cells: growCells(bodyBubbles(sap, ps, true), ps, 60) }); }
    return want.map(id => cache.get(id)!).concat(cache.has('person') ? [cache.get('person')!] : []); }, [radiation, state.stage, g]);
  const revealed = view ? view.edges.slice(0, Math.floor(land * view.edges.length)) : [];
  const ep = state.stage === 'people' ? world?.episodes.find(e => e.id === frames[index]?.id) : undefined;
  const time = clock.current;
  const bubbleFrame = replayFrame.current ?? (view && lastBubbles.current && clock.current - doneAt.current < 3 ? lastBubbles.current : null), bubbleFade = replayFrame.current ? 1 : Math.max(0, 1 - (clock.current - doneAt.current) / 3);
  const wvars = { '--wg0': pal.ground[0], '--wg1': pal.ground[1], '--wg2': pal.ground[2], '--wg3': pal.ground[3], '--wwater': pal.water, '--wmineral': pal.mineral, '--wmineral-dark': pal.mineralDark } as React.CSSProperties;
  return <svg style={wvars} className="genesis-plate world-canvas" viewBox={`${vc.sx - vw / 2} ${vc.sy - vh / 2} ${vw} ${vh}`} role="img"
    aria-label={view ? `World ${seed}: ${state.stage === 'land' ? 'ground and water forming' : state.stage === 'life' ? `living lineages, generation ${g}` : 'inhabited ground'}` : `Primordial matter: ${f.blobs.length} bodies, ${f.divisions} divisions`}>
    {bubbleFrame && [...bubbleFrame.blobs].sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.z - b.z).map((b, i) => {
      const p = project(b.x, b.y, b.z), g0 = project(b.x, b.y, 0), sb = { ...b, x: p.sx, y: p.sy }, inner = b.r / c.width > 0.012 ? cellInterior(sb) : undefined;
      return <g key={`rp${b.gid}:${i}`} style={{ opacity: bubbleFade }}>
        <ellipse cx={g0.sx} cy={g0.sy} rx={b.r * 1.05} ry={b.r * 1.05 * ISO_K} className="flow-shadow" />
        <path d={blobPath(sb, replayT.current)} className="flow-blob" style={{ fill: b.color, fillOpacity: 0.72, strokeWidth: sw * (1 + b.flash * 2) * (b.bio ? 2.5 : 1) }} />
        <circle cx={p.sx - b.r * 0.32} cy={p.sy - b.r * 0.36} r={b.r * 0.3} className="flow-glint" />
        {inner?.nuclei.map((n, k) => <circle key={`n${k}`} cx={n.x} cy={n.y} r={n.r} className="flow-nucleus" style={{ strokeWidth: sw * 0.8 }} />)}
        {b.bio && <circle cx={p.sx} cy={p.sy} r={b.r * 1.5} className="flow-bio" />}</g>;
    })}
    {bodies.length > 0 && <BodyDefs bodies={bodies} />}
    {view && mounds.length > 0 && <g style={{ opacity: 1 - bubbleFade }}><Mounds bubbles={mounds} /></g>}
    <g transform={ISO_MATRIX}>
    {(view || !replayFrame.current) && f.blobs.map((b, i) => {
      if (b.id > 0 && !visible(b.x, b.y, b.r * 2)) return null;
      if (!view || b.id === 0) {
        const inner = b.id > 0 && b.r / c.width > 0.012 ? cellInterior(b) : undefined;
        return <g key={b.id}><path d={blobPath(b, f.time)} className={`flow-blob flow-depth-${b.id === 0 ? 0 : 1 + (b.depth % 4)}`} style={{ strokeWidth: sw * (1 + b.flash * 2) }} />
          {inner?.nuclei.map((n, k) => <circle key={`n${k}`} cx={n.x} cy={n.y} r={n.r} className="flow-nucleus" style={{ strokeWidth: sw * 0.8 }} />)}
          {inner?.bodies.map((o, k) => <circle key={`o${k}`} cx={o.x} cy={o.y} r={o.r} className="flow-organelle" />)}</g>;
      }
      // After the opening, the same cells become ground: membrane fades as height and water show.
      const cell = view.cells[i - 1], band = cell ? Math.max(0, Math.min(3, Math.floor((cell.elev + 0.2) * 2.2))) : 0;
      const inner = b.r / c.width > 0.012 && land < 0.6 ? cellInterior(b) : undefined;
      return <g key={b.id} {...(cell?.ox !== undefined ? { transform: `translate(${(cell.x - cell.ox).toFixed(2)} ${(cell.y - (cell.oy ?? cell.y)).toFixed(2)})` } : {})}>
        <path d={frozen.current[i - 1] ?? ''} className={`flow-blob flow-depth-${1 + (b.depth % 4)}`} style={{ strokeWidth: sw, opacity: (1 - land * 0.75) * (mounds.length ? 0.35 : 1) }} />
        <path d={frozen.current[i - 1] ?? ''} className={`world-ground world-ground-${band}`} style={{ opacity: mounds.length ? 0 : land }} />
        {cell?.sea && !mounds.length && <path d={frozen.current[i - 1] ?? ''} className="world-sea" style={{ opacity: land * 0.85 }} />}
        {inner?.nuclei.map((n, k) => <circle key={`n${k}`} cx={n.x} cy={n.y} r={n.r} className="flow-nucleus" style={{ strokeWidth: sw * 0.8, opacity: 1 - land / 0.6 }} />)}
      </g>;
    })}
    {view && revealed.map(e => { const a = view.cells[e.from]!, b = view.cells[e.to]!; return visible(a.x, a.y, a.r * 3) ? <path key={`e${e.from}`} d={`M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${((a.x + b.x) / 2 + (b.y - a.y) * 0.18 * (e.from % 2 ? 1 : -1)).toFixed(1)} ${((a.y + b.y) / 2 - (b.x - a.x) * 0.18 * (e.from % 2 ? 1 : -1)).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`} className="world-channel" style={{ strokeWidth: (0.5 + Math.sqrt(e.acc)) * view.radius / 1500 * (0.7 + 1.8 * wear) }} /> : null; })}
    {/* Physical features that grow and wear with the descent: ridges rise with the land then lower, valleys deepen where water gathers, sediment fans build at the sinks, mineral flecks show where it is dry. */}
    {view && !mounds.length && land > 0.3 && view.cells.filter(x => x.elev > 0.45 && visible(x.x, x.y, x.r * 2)).map(x => { const hh = x.r * 0.55 * Math.min(1, (land - 0.3) / 0.5) * (1 - 0.6 * wear); return <path key={`rg${x.id}`} d={`M ${(x.x - x.r * 0.35).toFixed(1)} ${(x.y + x.r * 0.2).toFixed(1)} L ${x.x.toFixed(1)} ${(x.y - hh).toFixed(1)} L ${(x.x + x.r * 0.35).toFixed(1)} ${(x.y + x.r * 0.2).toFixed(1)}`} className="world-ridge" transform={upright(x.x, x.y)} />; })}
    {view && land > 0.3 && view.cells.filter(x => x.rock === 'volcano' && visible(x.x, x.y, x.r * 2)).map(x => <g key={`vc${x.id}`} transform={upright(x.x, x.y)}><path d={`M ${(x.x - x.r * 0.5).toFixed(1)} ${(x.y + x.r * 0.2).toFixed(1)} L ${(x.x - x.r * 0.12).toFixed(1)} ${(x.y - x.r * 0.8).toFixed(1)} L ${(x.x + x.r * 0.12).toFixed(1)} ${(x.y - x.r * 0.8).toFixed(1)} L ${(x.x + x.r * 0.5).toFixed(1)} ${(x.y + x.r * 0.2).toFixed(1)} Z`} className="world-volcano" /><circle cx={x.x} cy={x.y - x.r * 0.9} r={x.r * 0.14} className="world-vent" /></g>)}
    {view && wear > 0.02 && view.cells.filter(x => !x.sink && x.acc > 6 && visible(x.x, x.y, x.r * 2)).map(x => <ellipse key={`vl${x.id}`} cx={x.x} cy={x.y} rx={x.r * (0.25 + 0.5 * wear) * Math.min(1, Math.sqrt(x.acc) / 5)} ry={x.r * 0.14 * (0.4 + wear)} className="world-valley" style={{ opacity: Math.min(0.55, wear * 0.9) }} />)}
    {view && wear > 0.02 && view.cells.filter(x => x.sink && x.acc > 2 && visible(x.x, x.y, x.r * 2)).map(x => <ellipse key={`fn${x.id}`} cx={x.x} cy={x.y + x.r * 0.15} rx={x.r * (0.3 + 0.9 * wear)} ry={x.r * 0.25 * (0.4 + wear)} className="world-fan" />)}
    {view && land > 0.7 && view.cells.filter(x => x.moist < 0.25 && visible(x.x, x.y, x.r * 2)).flatMap(x => [0, 1, 2].map(k => { const hh = (x.id * 31 + k * 17) % 100; return <circle key={`mf${x.id}:${k}`} cx={x.x + ((hh % 10) - 5) * x.r * 0.07} cy={x.y + (((hh >> 2) % 10) - 5) * x.r * 0.07} r={x.r * 0.04} className="world-fleck" />; }))}
    {view && land > 0.5 && view.cells.filter(x => x.sink && x.acc > 3).map(x => <ellipse key={`p${x.id}`} cx={x.x} cy={x.y} rx={x.r * Math.min(1, 0.3 + Math.sqrt(x.acc) / 12) * (land - 0.5) * 2} ry={x.r * 0.6 * Math.min(1, 0.3 + Math.sqrt(x.acc) / 12) * (land - 0.5) * 2} className="world-pool" />)}
    {view && state.lifeBegun && state.stage === 'land' && (() => { const wet = [...view.cells].sort((a, b) => b.moist - a.moist)[0]; return wet ? <path d={matPath(wet.x, wet.y, wet.r * 0.5, 4 + Math.round(land * 10), seed)} className="world-microbe" /> : null; })()}
    {life?.trails.map((t, i) => <path key={`t${t.p.node.id}:${i}`} d={t.d} className="world-trail" />)}
    {life?.plants.map((p, i) => visible(p.x, p.y, 40) ? <circle key={`sl${p.id}:${i}`} cx={p.x} cy={p.y} r={p.r * 0.7 * Math.min(1, p.growth + 0.2)} fill={p.color} style={{ opacity: 0.1 }} /> : null)}
    {life?.plants.map((p, i) => visible(p.x, p.y, 40) ? <use key={`${p.id}:${i}`} href={`#bb-${p.nid}`} style={{ opacity: (p.cls.includes('withered') ? 0.35 : 0.95) * Math.min(1, p.growth + 0.25) }} transform={`${upright(p.x, p.y)} translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(p.s / 46).toFixed(3)}) translate(0 ${-(BASE[p.niche] ?? 0)})`} /> : null)}
    {life && placed && [...placed.values()].filter(p => aliveAt(p.node, g) && g - p.node.generation < 8 && visible(p.x, p.y, 40)).slice(0, 40).map(p => {
      const sz = Math.max(2.2, c.width / 70), fresh = g - p.node.generation < 2;
      return <g key={`sg${p.node.id}`} transform={`${upright(p.x, p.y)} translate(${p.x.toFixed(1)} ${(p.y - sz * 1.9).toFixed(1)}) scale(${sz})`} className={`world-sign${fresh ? ' world-sign-fresh' : ''}`}><path d={signOf(p.node)} /></g>;
    })}
    {life?.trails.map(({ p, route }, ti) => {
      const loop = route.length, u = ((time * (0.15 + p.node.traits.mobility * 0.3)) + (p.cell % 7) / 7) % 1 * loop, i = Math.floor(u), k = u - i;
      const a = route[i % loop]!, b = route[(i + 1) % loop]!, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
      return visible(x, y, 20) ? <use key={`a${p.node.id}:${ti}`} href={`#bb-${p.node.id}`} transform={`${upright(x, y)} translate(${x.toFixed(1)} ${(y - Math.abs(Math.sin(time * 3 + ti)) * a.r * 0.04).toFixed(1)}) scale(${((a.r * (0.12 + p.node.traits.size * 0.2)) / 7).toFixed(3)}) translate(0 -24)`} /> : null;
    })}
    {state.stage === 'people' && world && world.sites.map(s => {
      const pos = sitePos.get(s.id); if (!pos || !view) return null;
      const R = view.radius / 30, here = world.people.filter(p => p.siteId === s.id && p.diedAt === undefined);
      return <g key={s.id}>
        <circle cx={pos.x} cy={pos.y} r={R * (2.2 + Math.min(1.6, Math.log1p(world.practices.length) / 5))} className="world-worked" {...(interact ? { style: { cursor: 'pointer' }, onClick: () => { const gid = interact.groundOf(s.id); if (gid) interact.onRecord(gid); } } : {})} />
        {interact && <text transform={upright(pos.x, pos.y)} x={pos.x} y={pos.y - R * 3.3} textAnchor="middle" className="native-map-label" style={{ fontSize: R * 1.5 }}>{interact.label(s.name)}</text>}
        {here.map((p, i) => { const a = (i / Math.max(1, here.length)) * Math.PI * 2 + time * 0.05, x = pos.x + Math.cos(a) * R * 1.6, y = pos.y + Math.sin(a) * R * 1.1;
          return <g key={p.id} transform={upright(x, y)} {...(interact ? { style: { cursor: 'pointer' }, role: 'button', 'aria-label': interact.label(p.name), onClick: () => interact.onPerson(p.id) } : {})}><path d={`M ${x - R * 0.6} ${y + R * 0.5} Q ${x} ${y - R * 0.9} ${x + R * 0.6} ${y + R * 0.5}`} className="world-shelter" />
            <use href="#bb-person" className={interact?.personId === p.id ? 'world-person-on' : ''} transform={`translate(${x.toFixed(1)} ${(y + R * 0.5).toFixed(1)}) scale(${(R / 26).toFixed(3)}) translate(0 -40)`} />{interact?.personId === p.id && <circle cx={x} cy={y - R * 0.2} r={R * 1.1} className="world-person-halo" />}</g>; })}
      </g>;
    })}
    {ep && world && (() => {
      const pa = world.people.find(p => p.id === ep.actor), pl = world.people.find(p => p.id === ep.listener);
      const a = sitePos.get(ep.visitSiteId ?? pa?.siteId ?? ''), b = sitePos.get(pl?.siteId ?? '');
      return a && b ? <path d={`M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${Math.min(a.y, b.y) - 20} ${b.x} ${b.y}`} className={`world-contact${ep.success ? '' : ' world-contact-repair'}`} /> : null;
    })()}
    </g>
    {/* Gas leaving the ground: small bubbles rising from vents and rifts, as many and as pale as the world's emission and how little its liquid holds. */}
    {view && strata && land > 0.25 && strata.atmosphere.emission > 0.02 && strata.vents.slice(0, 16).flatMap(id => { const v = view.cells[id]; if (!v) return []; return [0, 1, 2].map(k => {
      const h = hash(`${seed}:gas:${id}:${k}`), f = ((time * 0.12 + (h % 100) / 100) % 1), p = project(v.x + ((h >>> 8) % 9 - 4) * v.r * 0.05 + f * v.r * 0.6, v.y, v.r * (0.9 + f * 5));
      return <circle key={`gs${id}:${k}`} cx={p.sx} cy={p.sy} r={v.r * (0.05 + 0.1 * f) * (0.7 + strata.atmosphere.free)} className={`gas gas-${strata.atmosphere.vented}`} style={{ opacity: 0.55 * (1 - f) * land }} />; }); })}
  </svg>;
}
