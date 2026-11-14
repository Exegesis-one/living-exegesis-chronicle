import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { NativeWorld } from "@/components/exegesis/NativeWorld";
import { GenesisCinema } from "@/components/exegesis/GenesisCinema";
import { buildEvolutionaryWorld } from "@/lib/evolutionary-world";
import { emptyAmnesiac } from "@/lib/amnesiac";
import { canEnterNativeWorld, foundNativeCivilization, growNativeCivilization, nativeReadiness, type NativeCivilization } from "@/lib/native-civilization";
import { clearNativeWorld, loadNativeWorld, saveNativeWorld } from "@/lib/native-storage";
import { nativeGenesisHistory, nativeEncounterFrames } from "@/lib/native-genesis";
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
export const CANONICAL_SEED = 23;

const tick = () => new Promise(r => setTimeout(r, 0));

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
    (async () => {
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
      // A saved world from an older engine that stalled is regrown from its same seed.
      let st = keep && !keep.descent.faults.length && keep.people.length ? keep : foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
      setHistory(evolutionaryOverture(st)); setGrowing(st); setProgress(0.35);
      await tick();
      // No reroll or forced sapience: unresolved physical/biological transitions remain visible.
      if (st.descent.faults.length) { await saveNativeWorld(st); setBlocked(true); setProgress(1); return; }
      // Contacts continue, two at a time between animation frames, until every inhabitant holds a
      // web of hundreds of things they can tell of. The cap only guards against a world that cannot.
      const MAX = 24000;
      // Time-sliced: as many contacts as fit in a frame's budget, so the world is ready in seconds, not minutes.
      for (let i = 0; i < MAX;) {
        if (!active) return;
        if (st.ticks >= 12000 && nativeReadiness(st).ready) break;
        // One indexed working copy per substantial batch, then yield for animation and controls.
        const count = Math.min(512, MAX - i);
        st = growNativeCivilization(st, count); i += count;
        setGrowing(st); setProgress(0.35 + Math.min(0.6, (st.ticks / 12000) * 0.6));
        await tick();
      }
      if (!active) return;
      await saveNativeWorld(st);
      setGrowing(st); setRecords(historicalOverture(st)); setProgress(1);
      if (nativeReadiness(st).ready) setPrepared(st); else {
        setBlocked(true);
        setRecords([...nativeEncounterFrames(st), { id: 'culture-unresolved', epoch: 'Unresolved transition', label: 'Individual cultural webs are still incomplete',
          detail: nativeReadiness(st).reasons.join(' '), sourceIds: [], compositions: [], focus: 0, gap: true }]);
      }
    })().catch(() => active && setError("The world could not be opened."));
    return () => { active = false; };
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
    saveNativeWorld(next).then(() => setWorld(next)).catch(() => setError('The recorded world could not be saved.'));
  }, [prepared]);
  if (error) return <p className="p-8 text-vermilion">{error}</p>;
  if (world) return <NativeWorld key={run} initial={world} onReplay={() => restart(false)} onNewWorld={() => openSeed(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0)} />;
  return <GenesisCinema key={run} history={history} records={records} progress={progress} ready={!!prepared} blocked={blocked} onEnter={enter} world={growing} onOpenSeed={openSeed} onRollSeed={() => openSeed(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0)} />;
}
