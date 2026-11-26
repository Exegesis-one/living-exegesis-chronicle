import { useMemo } from 'react';
import type { NativeCivilization } from '@/lib/native-civilization';
import type { Reveal } from '@/lib/territory-motion';
import { usePlaces, useWorldMap } from './IsoTerrain';
import { TerritoryView } from './TerritoryView';

/** The opening, drawn as the same isometric land the game is played on: the world's own map, evolved organisms and recorded
 *  settlements, revealed layer by layer as the recorded descent reaches them. A view only; nothing here is saved. */
export function IsoOpening({ seed, world, reveal }: { seed: number; world: NativeCivilization | null; reveal: Reveal }) {
  const map = useWorldMap(seed, world ?? undefined);
  if (!map || !world) return <div className="genesis-waiting iso-opening-surface" role="status"><div className="genesis-initial-mark" /><span className="sr-only">Gathering this world's ground</span></div>;
  return <OpeningGround map={map} world={world} reveal={reveal} />;
}

function OpeningGround({ map, world, reveal }: { map: NonNullable<ReturnType<typeof useWorldMap>>; world: NativeCivilization; reveal: Reveal }) {
  const { stands, folk } = usePlaces(map, world, world.ticks);
  // The busiest settlement, chosen once: the opening watches the ground those people will come to live on.
  const spot = useMemo(() => {
    const pts: { tx: number; ty: number }[] = folk.length ? folk : stands.length ? stands.map(x => x.shelter) : map.sites;
    if (!pts.length) return { tx: Math.floor(map.w / 2), ty: Math.floor(map.h / 2) };
    let best = pts, top = 0;
    for (const q of pts) { const near = pts.filter(o => Math.abs(o.tx - q.tx) + Math.abs(o.ty - q.ty) <= 12); if (near.length > top) { top = near.length; best = near; } }
    return { tx: Math.round(best.reduce((a, q) => a + q.tx, 0) / best.length), ty: Math.round(best.reduce((a, q) => a + q.ty, 0) / best.length) };
  }, [map, folk.length > 0, stands.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  return <TerritoryView map={map} world={world} tx={spot.tx} ty={spot.ty} stands={stands} folk={folk} onBack={() => {}} compact reveal={reveal} />;
}
