import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { NativeWorld } from "@/components/exegesis/NativeWorld";
import { GenesisCinema } from "@/components/exegesis/GenesisCinema";
import { canEnterNativeWorld, nativeReadiness, type NativeCivilization } from "@/lib/native-civilization";
import { clearNativeWorld, loadNativeWorld, saveNativeWorld } from "@/lib/native-storage";
import { hostEnter, hostHolds, hostOpen, hostOpenWasUnready } from "@/lib/world-host";
import { fetchStaticWorld } from "@/lib/static-worlds";
import { evolutionaryOverture, historicalOverture } from "@/lib/opening-overture";
import type { GenesisHistory, GenesisFrame } from "@/lib/genesis-history";

export const Route = createFileRoute("/amnesiac")({
  head: () => ({
    meta: [
      { title: "EXEGESIS — Evolution and Living Accounts" },
      { name: "description", content: "Follow physical descent into living organisms, native signals and individual remembered encounters in an offline world." },
      { property: "og:title", content: "EXEGESIS — Evolution and Living Accounts" },
      { property: "og:description", content: "Trace a world's inherited forms, native language games and the memories its inhabitants actually acquired." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { seed?: number } => {
    const n = Number(search['seed']);
    return Number.isInteger(n) && n >= 0 && n <= 0xffffffff ? { seed: n } : {};
  },
  component: Page,
});

/** The onboarding world: proven to reach settlements, schools and recorded contradictions. */
export const CANONICAL_SEED = 34; // the Johnstown world

function Page() {
  const { seed: urlSeed } = Route.useSearch();
  const navigate = useNavigate({ from: "/amnesiac" });
  const [history, setHistory] = useState<GenesisHistory | null>(null);
  const [records, setRecords] = useState<GenesisFrame[]>([]);
  const [progress, setProgress] = useState(0);
  const [prepared, setPrepared] = useState<NativeCivilization | null>(null);
  const [world, setWorld] = useState<NativeCivilization | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState("");
  const [run, setRun] = useState(0);
  const [replay, setReplay] = useState(false);
  const [growing, setGrowing] = useState<NativeCivilization | null>(null);
  useEffect(() => {
    let active = true;
    let worker: Worker | undefined;
    (async () => {
      // The saved or baked world is read, checked and saved in a background worker and handed over in small pieces, so the controls keep answering while it opens.
      const hosted = await hostOpen(urlSeed ?? null, CANONICAL_SEED, r => active && setProgress(0.35 + r * 0.6)).catch(() => null);
      if (!active) return;
      if (hosted) {
        const w = hosted.world;
        if (!replay) { setWorld(w); return; }
        setHistory(evolutionaryOverture(w)); setGrowing(w); setRecords(historicalOverture(w)); setProgress(1); setPrepared(w); return;
      }
      const saved = await loadNativeWorld();
      if (!active) return;
      // A seed asked for by address replaces the saved world only when it differs; a faulted world is never cleared silently.
      const wanted = urlSeed ?? saved?.descent.seed ?? CANONICAL_SEED;
      const keep = saved && saved.descent.seed === wanted ? saved : null;
      if (keep && canEnterNativeWorld(keep)) {
        const saved = keep;
        if (!replay) { setWorld(saved); return; }
        // Replay: show the recorded descent again from the saved world itself.
        setHistory(evolutionaryOverture(saved)); setGrowing(saved); setRecords(historicalOverture(saved)); setProgress(1); setPrepared(saved); return;
      }
      const seed = wanted;
      // Tier 2: a baked snapshot of this seed, fetched on demand; any failure falls through to the worker.
      if ((!keep || !keep.people.length) && !hostOpenWasUnready()) {
        const baked = await fetchStaticWorld(seed, r => active && setProgress(0.35 + r * 0.6));
        if (!active) return;
        // Unchanged baked worlds are not written to storage on open; they are saved once they change.
        if (baked && nativeReadiness(baked).ready) {
          if (!replay) { setWorld(baked); return; }
          setHistory(evolutionaryOverture(baked)); setGrowing(baked); setRecords(historicalOverture(baked)); setProgress(1); setPrepared(baked); return;
        }
      }
      // A saved world from an older engine that stalled is regrown from its same seed.
      const st = await new Promise<NativeCivilization>((resolve, reject) => {
        worker = new Worker(new URL('../lib/opening-worker.ts', import.meta.url), { type: 'module' });
        worker.onerror = () => reject(new Error('Opening preparation failed'));
        worker.onmessage = (event: MessageEvent<{ kind: string; world?: NativeCivilization; progress?: number }>) => {
          if (!active) return;
          const data = event.data;
          if (data.kind === 'progress') setProgress(data.progress ?? 0.35);
          if (data.kind === 'initial' && data.world) { setHistory(evolutionaryOverture(data.world)); setGrowing(data.world); setProgress(0.35); }
          if (data.kind === 'complete' && data.world) { worker?.terminate(); resolve(data.world); }
          if (data.kind === 'error') reject(new Error('Opening preparation failed'));
        };
        worker.postMessage({ seed, existing: keep && !keep.descent.faults.length && keep.people.length ? keep : null });
      });
      if (!active) return;
      await saveNativeWorld(st);
      setGrowing(st); setRecords(historicalOverture(st)); setProgress(1);
      if (nativeReadiness(st).ready) setPrepared(st); else {
        setBlocked(true);
        setRecords([...historicalOverture(st), { id: 'culture-unresolved', epoch: 'Unresolved transition', label: 'Individual cultural webs are still incomplete',
          detail: nativeReadiness(st).reasons.join(' '), sourceIds: [], compositions: [], focus: 0, gap: true }]);
      }
    })().catch(() => active && setError("The world could not be opened."));
    return () => { active = false; worker?.terminate(); };
  }, [run, replay, urlSeed]);
  const restart = (fresh: boolean) => {
    (fresh ? clearNativeWorld() : Promise.resolve()).then(() => {
      setWorld(null); setPrepared(null); setHistory(null); setGrowing(null); setRecords([]); setProgress(0); setBlocked(false);
      setReplay(!fresh); setRun(r => r + 1);
    });
  };
  const openSeed = (seed: number) => {
    setWorld(null); setPrepared(null); setHistory(null); setGrowing(null); setRecords([]); setProgress(0); setBlocked(false); setReplay(false);
    navigate({ search: { seed } }); setRun(r => r + 1);
  };
  const enter = useCallback(() => {
    if (!prepared) return;
    const next = { ...prepared, replayComplete: true };
    if (!canEnterNativeWorld(next)) return;
    (hostHolds(prepared) ? hostEnter(next).then(ok => { if (!ok) throw new Error('save'); }) : saveNativeWorld(next)).then(() => setWorld(next)).catch(() => setError('The recorded world could not be saved.'));
  }, [prepared]);
  if (error) return <p className="p-8 text-vermilion">{error}</p>;
  if (world) return <NativeWorld key={run} initial={world} onReplay={() => restart(false)} onNewWorld={() => openSeed(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0)} onOpenSeed={openSeed} />;
  return <GenesisCinema key={run} seed={urlSeed ?? growing?.descent.seed ?? CANONICAL_SEED} history={history} records={records} progress={progress} ready={!!prepared} blocked={blocked} onEnter={enter} world={growing} onOpenSeed={openSeed} onRollSeed={() => openSeed(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0)} />;
}
