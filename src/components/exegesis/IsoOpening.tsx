import { useEffect, useMemo, useState } from 'react';
import type { NativeCivilization } from '@/lib/native-civilization';
import type { Reveal } from '@/lib/territory-motion';
import { usePlaces, useWorldMap } from './IsoTerrain';
import { TerritoryView } from './TerritoryView';

/** The opening, drawn as the same isometric land the game is played on: the world's own map, evolved organisms and recorded
 *  settlements, revealed layer by layer as the recorded descent reaches them. A view only; nothing here is saved.
 *  The light map file arrives long before the full world, so the ground is drawn from it at once and rises while the rest loads. */
export function IsoOpening({ seed, world, reveal }: { seed: number; world: NativeCivilization | null; reveal: Reveal }) {
  const map = useWorldMap(seed, world ?? undefined);
  const early = useRisingGround(!world);
  if (!map) return <div className="genesis-waiting iso-opening-surface" role="status"><div className="genesis-initial-mark" /><span className="sr-only">Gathering this world's ground</span></div>;
  return <OpeningGround map={map} world={world} seed={seed} reveal={world ? reveal : early} />;
}

/** Before the world's records arrive only bare ground and gathering water can honestly be shown: no life, no people. */
function useRisingGround(active: boolean): Reveal {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!active) return; const start = performance.now(); let id = 0;
    const tick = () => { const s = (performance.now() - start) / 1000; setT(s); if (s < 12) id = window.setTimeout(tick, 120); };
    tick(); return () => clearTimeout(id);
  }, [active]);
  const e = (v: number) => { const x = Math.max(0, Math.min(1, v)); return x * x * (3 - 2 * x); };
  return { land: e(0.15 + t / 6), water: e((t - 3) / 6), plants: 0, animals: 0, settle: 0 };
}

function OpeningGround({ map, world, seed, reveal }: { map: NonNullable<ReturnType<typeof useWorldMap>>; world: NativeCivilization | null; seed: number; reveal: Reveal }) {
  const { stands, folk } = usePlaces(map, world ?? undefined, world?.ticks ?? 0);
  // The busiest settlement, chosen once from the map's own sites so the shot never jumps when the world's records arrive.
  const spot = useMemo(() => {
    const pts: { tx: number; ty: number }[] = map.people.length ? map.people : map.sites;
    if (!pts.length) return { tx: Math.floor(map.w / 2), ty: Math.floor(map.h / 2) };
    let best = pts, top = 0;
    for (const q of pts) { const near = pts.filter(o => Math.abs(o.tx - q.tx) + Math.abs(o.ty - q.ty) <= 12); if (near.length > top) { top = near.length; best = near; } }
    return { tx: Math.round(best.reduce((a, q) => a + q.tx, 0) / best.length), ty: Math.round(best.reduce((a, q) => a + q.ty, 0) / best.length) };
  }, [map]);
  return <TerritoryView map={map} {...(world ? { world } : {})} seed={seed} tx={spot.tx} ty={spot.ty} stands={stands} folk={folk} onBack={() => {}} compact reveal={reveal} />;
}
