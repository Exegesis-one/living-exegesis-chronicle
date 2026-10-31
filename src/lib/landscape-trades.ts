// Landscape trades: occupations that exist because an installed apparatus works the local ground.
// A working installation opens its trade; when every installation of that kind goes cold the trade
// survives as a hereditary fossil title. Everything is derived from saved installations; nothing extra saves.
import type { AmnesiacState, Community } from './amnesiac';
import type { Material } from './livelihood';
import type { ApparatusReplicator } from './replicators';
import type { FunctionalNiche, SensoryMedium } from './apparatus-types';

/** Ticks without operation after which an installation counts as cold. */
export const COLD_TICKS = 24;

const NOUN: Record<SensoryMedium, string> = { water: 'Flume', mechanical: 'Wheel', scent: 'Smoke', sound: 'Bell', aerial: 'Kite', inscription: 'Tablet' };
const ROLE: Record<FunctionalNiche, string> = { Energy: 'keeper', Agriculture: 'tender', Transit: 'master', Measurement: 'reader', Memory: 'warden', Observation: 'watcher', Communication: 'crier', Authority: 'bailiff' };
const GATHER: Record<SensoryMedium, Material[]> = { water: ['timber', 'clay'], mechanical: ['stone', 'timber'], scent: ['herbs', 'clay'], sound: ['timber', 'stone'], aerial: ['fleece', 'timber'], inscription: ['stone', 'clay'] };
const KIT: Record<SensoryMedium, string> = { water: 'sluice key and tarred gauge rod', mechanical: 'cog gauge and greased mallet', scent: 'censer tongs and sealed resin pots', sound: 'tuning hammer and clapper leathers', aerial: 'line reel and frame splints', inscription: 'stylus case and smoothing stone' };
const FIT: Record<SensoryMedium, Partial<Record<'brawn' | 'dexterity' | 'cunning' | 'plasticity', number>>> = { water: { brawn: 1, cunning: 1 }, mechanical: { brawn: 1, dexterity: 1 }, scent: { cunning: 1, dexterity: 1 }, sound: { dexterity: 1, plasticity: 1 }, aerial: { dexterity: 2 }, inscription: { cunning: 2 } };

export const landscapeTradeName = (medium: SensoryMedium, niche: FunctionalNiche) => `${NOUN[medium]} ${ROLE[niche]}`;

export interface LandscapeTrade { trade: string; medium: SensoryMedium; niche: FunctionalNiche; gathers: Material[]; kit: string; fit: Partial<Record<'brawn' | 'dexterity' | 'cunning' | 'plasticity', number>>; building: string; detail: string }
export const LANDSCAPE_TRADES: LandscapeTrade[] = (Object.keys(NOUN) as SensoryMedium[]).flatMap(medium => (Object.keys(ROLE) as FunctionalNiche[]).map(niche => ({
  trade: landscapeTradeName(medium, niche), medium, niche, gathers: GATHER[medium], kit: KIT[medium], fit: FIT[medium],
  building: `${NOUN[medium].toLowerCase()} ${ROLE[niche]}'s lodge`, detail: `beside the works, with tools for ${niche.toLowerCase()} by ${medium}`,
})));
export const landscapeTradeOf = (trade: string) => LANDSCAPE_TRADES.find(t => t.trade.toLowerCase() === trade.toLowerCase());

export interface ApparatusWork { trade: string; nodeId: string; name: string; building: string; installedTick: number; lastOperationTick?: number; operations: number; working: boolean }
/** Each installation in a community, with the trade it supports and whether it still runs. */
export function apparatusWorks(s: AmnesiacState, g: Community): ApparatusWork[] {
  const tick = s.world?.ticks ?? 0;
  return (g.apparatuses ?? []).flatMap(i => {
    const node = s.world?.knowledge?.nodes.find((n): n is ApparatusReplicator => n.id === i.nodeId && n.domain === 'apparatus');
    if (!node) return [];
    const building = s.world?.buildings?.find(b => b.id === i.buildingId);
    const standing = !!building && building.state === undefined;
    const working = standing && i.lastOperationTick !== undefined && tick - i.lastOperationTick <= COLD_TICKS;
    return [{ trade: landscapeTradeName(node.payload.medium, node.payload.niche), nodeId: node.id, name: node.payload.name, building: building?.name ?? node.payload.building, installedTick: i.installedTick, ...(i.lastOperationTick !== undefined ? { lastOperationTick: i.lastOperationTick } : {}), operations: i.operations, working }];
  });
}
/** Trades opened by working machines, and fossil trades whose every machine has gone cold after running. */
export function landscapeTradeStatus(works: ApparatusWork[]) {
  const working = new Set(works.filter(w => w.working).map(w => w.trade.toLowerCase()));
  const fossil = new Set(works.filter(w => !w.working && w.operations > 0 && !working.has(w.trade.toLowerCase())).map(w => w.trade.toLowerCase()));
  return { working: [...working], fossil: [...fossil] };
}

export interface OccupationArchaeology { trade: string; status: 'working' | 'fossil'; works: ApparatusWork[] }
/** Why a settlement still has this trade: the installations behind it, live or cold. */
export function occupationArchaeology(s: AmnesiacState, g: Community, trade: string): OccupationArchaeology | undefined {
  const works = apparatusWorks(s, g).filter(w => w.trade.toLowerCase() === trade.toLowerCase());
  if (!works.length) return undefined;
  return { trade, status: works.some(w => w.working) ? 'working' : 'fossil', works };
}
