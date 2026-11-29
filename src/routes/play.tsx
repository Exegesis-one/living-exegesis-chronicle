import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { PlayShell } from '@/components/exegesis/PlayShell';
import { usePlaces, useWorldMap } from '@/components/exegesis/IsoTerrain';
import { hostOpen } from '@/lib/world-host';
import { fetchPlayPack } from '@/lib/play-load';
import type { PlayPack } from '@/lib/play-pack';
import type { NativeCivilization } from '@/lib/native-civilization';

export const Route = createFileRoute('/play')({
  head: () => ({ meta: [{ title: 'EXEGESIS — Play' }, { name: 'description', content: 'Walk a world drawn from its own record. Ask what you meet; nothing is told until you do.' }] }),
  validateSearch: (search: Record<string, unknown>): { seed?: number } => { const n = Number(search['seed']); return Number.isInteger(n) && n >= 0 && n <= 0xffffffff ? { seed: n } : {}; },
  component: Page,
});

const DEFAULT_SEED = 3;

function Page() {
  const { seed: urlSeed } = Route.useSearch(), seed = urlSeed ?? DEFAULT_SEED, navigate = useNavigate({ from: '/play' });
  const [pack, setPack] = useState<PlayPack | null>(null), [full, setFull] = useState<NativeCivilization | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true; setPack(null); setFull(null); setFailed(false);
    // The light file opens the game at once; without one for this seed, the full world is opened the way the old screen opens it.
    fetchPlayPack(seed).then(pk => { if (!live) return; if (pk) { setPack(pk); return; }
      hostOpen(seed, seed).then(h => { if (!live) return; if (h) setFull(h.world); else setFailed(true); }).catch(() => live && setFailed(true)); });
    return () => { live = false; };
  }, [seed]);
  if (failed) return <p role="alert" className="grid min-h-svh place-items-center p-6 text-sm">This world could not be opened.</p>;
  if (pack) return <PlayShell seed={seed} world={pack.world} stands={pack.stands} folk={pack.folk} onLeave={() => navigate({ to: '/' })} />;
  if (full) return <FromFull seed={seed} world={full} onLeave={() => navigate({ to: '/' })} />;
  return <p role="status" className="grid min-h-svh place-items-center p-6 text-sm text-muted-foreground">Opening the world…</p>;
}

/** A full world has no precomputed people and places, so they are worked out here from the map and the record. */
function FromFull({ seed, world, onLeave }: { seed: number; world: NativeCivilization; onLeave: () => void }) {
  const map = useWorldMap(seed, world);
  if (!map) return <p role="status" className="grid min-h-svh place-items-center p-6 text-sm text-muted-foreground">Gathering the ground…</p>;
  return <Placed seed={seed} world={world} map={map} onLeave={onLeave} />;
}
function Placed({ seed, world, map, onLeave }: { seed: number; world: NativeCivilization; map: NonNullable<ReturnType<typeof useWorldMap>>; onLeave: () => void }) {
  const { stands, folk } = usePlaces(map, world, world.ticks);
  return <PlayShell seed={seed} world={world} stands={stands} folk={folk} onLeave={onLeave} />;
}
