import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { PlayShell } from '@/components/exegesis/PlayShell';
import { usePlaces, useWorldMap } from '@/components/exegesis/IsoTerrain';
import { hostOpen } from '@/lib/world-host';
import { fetchPlayPack } from '@/lib/play-load';
import type { PlayPack } from '@/lib/play-pack';
import type { NativeCivilization } from '@/lib/native-civilization';

export const Route = createFileRoute('/play')({
  head: () => ({ meta: [
    { title: 'EXEGESIS — Walk the Living World' },
    { name: 'description', content: 'Walk a recorded living world, meet its inhabitants and inspect what they made. Time advances only when you rest or sleep.' },
    { property: 'og:title', content: 'EXEGESIS — Walk the Living World' },
    { property: 'og:description', content: 'A full-screen offline RPG of walking, listening and collecting only what you actually encounter.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  validateSearch: (search: Record<string, unknown>): { seed?: number } => { const n = Number(search['seed']); return Number.isInteger(n) && n >= 0 && n <= 0xffffffff ? { seed: n } : {}; },
  component: Page,
});

const DEFAULT_SEED = 34; // the Johnstown world (public/earth/johnstown.json)

function Page() {
  const { seed: urlSeed } = Route.useSearch(), seed = urlSeed ?? DEFAULT_SEED, navigate = useNavigate({ from: '/play' });
  const [pack, setPack] = useState<PlayPack | null>(null), [full, setFull] = useState<NativeCivilization | null>(null), [failed, setFailed] = useState(false);
  const [wantFull, setWantFull] = useState(false), [loaded, setLoaded] = useState(0);
  useEffect(() => {
    let live = true; setPack(null); setFull(null); setFailed(false); setWantFull(false);
    // The small copy is all the walking and talking need. The complete record (large) is fetched only when the player first rests or sleeps, or when this seed has no small copy.
    void fetchPlayPack(seed, r => { if (live) setLoaded(r); }).then(pk => { if (live) { if (pk) setPack(pk); else setWantFull(true); } }).catch(() => { if (live) setWantFull(true); });
    return () => { live = false; };
  }, [seed]);
  useEffect(() => {
    if (!wantFull) return; let live = true;
    void hostOpen(seed, seed).then(hosted => {
      if (!live) return;
      if (hosted) setFull(hosted.world); else setFailed(true);
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [seed, wantFull]);
  const leave = () => navigate({ to: '/amnesiac', search: { seed } });
  if (pack) return <PlayShell key={seed} seed={seed} world={full ?? pack.world} stands={pack.stands} folk={pack.folk} onLeave={leave} onNeedFull={() => setWantFull(true)} />;
  if (full) return <FromFull key={seed} seed={seed} world={full} onLeave={leave} />;
  if (failed) return <p role="alert" className="grid min-h-svh place-items-center p-6 text-sm">This world could not be opened.</p>;
  return <p role="status" className="grid min-h-svh place-items-center p-6 text-sm text-muted-foreground">Opening the world… {loaded > 0 ? `${Math.round(loaded * 100)}%` : ''}</p>;
}

/** Without a light pack, derive its people and places once the full record is here. */
function FromFull({ seed, world, onLeave }: { seed: number; world: NativeCivilization; onLeave: () => void }) {
  const map = useWorldMap(seed, world);
  if (!map) return <p role="status" className="grid min-h-svh place-items-center p-6 text-sm text-muted-foreground">Gathering the ground…</p>;
  return <Placed seed={seed} world={world} map={map} onLeave={onLeave} />;
}
function Placed({ seed, world, map, onLeave }: { seed: number; world: NativeCivilization; map: NonNullable<ReturnType<typeof useWorldMap>>; onLeave: () => void }) {
  const { stands, folk } = usePlaces(map, world, world.ticks);
  return <PlayShell seed={seed} world={world} stands={stands} folk={folk} onLeave={onLeave} />;
}
