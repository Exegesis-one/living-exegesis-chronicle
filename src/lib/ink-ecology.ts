import type { EcologicalNode } from './descent-types';
import type { PlanetaryAffordanceVector as PAV } from './planetary-affordance';
import { aliveAt, placeLineages, type Terrain, type TerrainCell } from './world-canvas';

/** A bounded, deterministic landscape replay, not resident evidence or a second saved world.
 * Rates, seasonal period and pigment associations are explicit uncalibrated engine hypotheses.
 * Each loss pays into sediment; cover competes for finite area, and only neighbours can be seeded.
 * No camera state or elapsed wall time participates in these calculations. */
export type TrophicChemistry = 'light-harvest' | 'thermal-mineral' | 'solvent-carbon' | 'silica-matrix' | 'detrital';
export function trophicChemistry(n: EcologicalNode, pav?: PAV): TrophicChemistry {
  if (n.niche === 'recycler') return 'detrital';
  if (pav?.fluidMedium === 'viscous-hydrocarbon') return 'solvent-carbon';
  if (pav?.energyFlux === 'low-geothermal') return 'thermal-mineral';
  if (pav?.mineralPrecipitation === 'silica-heavy' && n.traits.cohesion > n.traits.harvest) return 'silica-matrix';
  return 'light-harvest';
}
export const pigmentToken = (n: EcologicalNode, pav?: PAV) => `var(--bloom-${trophicChemistry(n, pav)})`;
export type LossCause = 'weather' | 'competition' | 'grazing' | 'extinction';
export interface SedimentTrace { lineageId: string; cell: number; generation: number; cause: LossCause; mass: number }
export interface InkPatch { id: string; lineageId: string; cell: number; cover: number; chemistry: TrophicChemistry }
export interface InkSnapshot { generation: number; patches: InkPatch[]; sediment: number[]; moisture: number[]; tracks: { from: number; to: number; wear: number }[]; signature: string }
export interface InkReplay { frames: InkSnapshot[]; traces: SedimentTrace[]; cradle: number | undefined }
const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const enrichedMoisture = (moist: number, sediment: number) => clamp(moist + 0.22 * sediment / (1 + sediment));
export function growthSuitability(c: TerrainCell, sediment: number, n: EcologicalNode, pav?: PAV) {
  const water = enrichedMoisture(c.moist, sediment), mineral = c.rock === 'rift' || c.rock === 'volcano' ? 1 : 0.45;
  const chemistry = trophicChemistry(n, pav);
  return clamp((chemistry === 'thermal-mineral' ? 0.35 * water + 0.65 * mineral : 0.8 * water + 0.2 * (1 - Math.max(0, c.elev))) + 0.12 * sediment / (1 + sediment));
}
/** The cradle is a connected wet/mineral margin, not a planted camera coordinate. */
export function fertileCradle(t: Terrain): number | undefined {
  return [...t.cells].filter(c => !c.sea).sort((a, b) => {
    const score = (c: TerrainCell) => c.moist + Math.log1p(c.acc) * 0.2 + c.near.reduce((s, i) => s + (t.cells[i]?.moist ?? 0), 0) / Math.max(1, c.near.length) * 0.4 + (c.rock === 'rift' ? 0.2 : 0);
    return score(b) - score(a) || a.id - b.id;
  })[0]?.id ?? t.cells[0]?.id;
}
export function replayInkEcology(t: Terrain, nodes: EcologicalNode[], seed: number, pav?: PAV): InkReplay {
  const placed = placeLineages(t, nodes.filter(n => n.niche !== 'virus'), seed);
  const last = Math.max(0, ...nodes.map(n => Math.max(n.generation, n.extinctAt ?? 0))) + 1;
  const sediment = t.cells.map(() => 0), cover = new Map<string, InkPatch>(), traces: SedimentTrace[] = [], tracks = new Map<string, { from: number; to: number; wear: number }>();
  const frames: InkSnapshot[] = [], byId = new Map(nodes.map(n => [n.id, n]));
  const lose = (p: InkPatch, mass: number, generation: number, cause: LossCause) => {
    if (mass <= 0) return;
    p.cover = Math.max(0, p.cover - mass); sediment[p.cell] = (sediment[p.cell] ?? 0) + mass;
    traces.push({ lineageId: p.lineageId, cell: p.cell, generation, cause, mass });
  };
  for (let generation = 0; generation <= last; generation++) {
    const alive = nodes.filter(n => n.niche !== 'virus' && aliveAt(n, generation));
    const growers = alive.filter(n => n.niche !== 'ingestor');
    const maxPop = Math.max(1, ...growers.map(n => n.population));
    // High-periodic worlds have strong cold/dry spells; other drivers have weaker cycles.
    const swing = pav?.energyFlux === 'high-periodic' ? 0.7 : pav?.energyFlux === 'chaotic-flaring' ? 0.45 : 0.12;
    const weather = 1 - swing * (0.5 + 0.5 * Math.cos(generation * Math.PI / 6));
    for (const p of cover.values()) { const n = byId.get(p.lineageId); if (!n || !aliveAt(n, generation)) lose(p, p.cover, generation, 'extinction'); }
    for (const n of growers) {
      const home = placed.get(n.id); if (!home) continue;
      const owned = [...cover.values()].filter(p => p.lineageId === n.id && p.cover > 0.015);
      const candidates = new Set([home.cell, ...owned.flatMap(p => t.cells[p.cell]?.near ?? [])]);
      for (const id of [...candidates].sort((a, b) => a - b)) {
        const c = t.cells[id]; if (!c) continue;
        const key = `${n.id}:${id}`, old = cover.get(key);
        const suit = growthSuitability(c, sediment[id] ?? 0, n, pav);
        if (!old && suit * weather < 0.34) continue;
        const p = old ?? { id: key, lineageId: n.id, cell: id, cover: 0, chemistry: trophicChemistry(n, pav) };
        const mass = 0.055 * Math.sqrt(n.population / maxPop) * suit * weather * (0.4 + n.traits.harvest + n.traits.cohesion);
        p.cover += mass;
        lose(p, p.cover * (1 - weather) * (1 - n.traits.flexibility) * 0.22, generation, 'weather');
        cover.set(key, p);
      }
    }
    const perCell = new Map<number, InkPatch[]>();
    for (const p of cover.values()) if (p.cover > 0) { const group = perCell.get(p.cell) ?? []; group.push(p); perCell.set(p.cell, group); }
    // Competitive replacement redistributes a finite surface; displaced biomass becomes soil.
    for (const group of perCell.values()) {
      const total = group.reduce((sum, p) => sum + p.cover, 0);
      if (total > 0.9) {
        const weights = group.map(p => p.cover * (0.2 + (byId.get(p.lineageId)?.traits.harvest ?? 0)));
        const sum = weights.reduce((a, b) => a + b, 0);
        group.forEach((p, i) => lose(p, Math.max(0, p.cover - 0.9 * (weights[i] ?? 0) / sum), generation, 'competition'));
      }
    }
    // Eaters follow richer neighbouring patches; trampling survives the animal's disappearance.
    for (const n of alive.filter(n => n.niche === 'ingestor')) {
      const home = placed.get(n.id), c = home ? t.cells[home.cell] : undefined; if (!c) continue;
      const richest = [c, ...c.near.flatMap(i => t.cells[i] ? [t.cells[i]] : [])].sort((a, b) => (perCell.get(b.id) ?? []).reduce((s, p) => s + p.cover, 0) - (perCell.get(a.id) ?? []).reduce((s, p) => s + p.cover, 0) || a.id - b.id)[0];
      if (!richest || !(perCell.get(richest.id)?.length)) continue;
      const key = `${c.id}:${richest.id}`, track = tracks.get(key) ?? { from: c.id, to: richest.id, wear: 0 };
      track.wear = clamp(track.wear + 0.018 * n.traits.mobility); tracks.set(key, track);
      for (const p of perCell.get(richest.id) ?? []) lose(p, p.cover * n.traits.ingestion * 0.035, generation, 'grazing');
    }
    for (const [key, p] of cover) if (p.cover < 0.001) { lose(p, p.cover, generation, 'weather'); cover.delete(key); }
    const patches = [...cover.values()].map(p => ({ ...p }));
    const signature = patches.map(p => `${p.id}=${Math.round(p.cover * 12)}`).join('|') + ':' + sediment.map(s => Math.floor(s * 8)).join(',');
    frames.push({ generation, patches, sediment: [...sediment], moisture: t.cells.map(c => enrichedMoisture(c.moist, sediment[c.id] ?? 0)), tracks: [...tracks.values()].map(p => ({ ...p })), signature });
  }
  return { frames, traces, cradle: fertileCradle(t) };
}
export function inkFrameAt(replay: InkReplay, generation: number): InkSnapshot | undefined {
  return replay.frames[Math.max(0, Math.min(replay.frames.length - 1, Math.floor(generation)))];
}
/** Quantise only visible pigment/sediment/track changes at the cradle, not prose labels. */
export function cradleSignatures(replay: InkReplay, t: Terrain): string[] {
  const cradle = replay.cradle === undefined ? undefined : t.cells[replay.cradle];
  const cells = new Set(t.cells.filter(c => !cradle || Math.hypot(c.x - cradle.x, c.y - cradle.y) < Math.max(cradle.r * 5, t.radius * 0.35)).map(c => c.id));
  return replay.frames.map(f => f.patches.filter(p => cells.has(p.cell) && p.cover >= 0.008).map(p => `${p.id}:${Math.round(p.cover * 12)}`).join('|') + ':' + f.sediment.filter((_, i) => cells.has(i)).map(s => Math.floor(s * 8)).join(',') + ':' + f.tracks.filter(t => cells.has(t.from)).map(t => `${t.from}:${t.to}:${Math.floor(t.wear * 8)}`).join('|'));
}