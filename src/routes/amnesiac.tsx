import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { NativeWorld } from "@/components/exegesis/NativeWorld";
import { GenesisCinema } from "@/components/exegesis/GenesisCinema";
import { buildEvolutionaryWorld } from "@/lib/evolutionary-world";
import { emptyAmnesiac } from "@/lib/amnesiac";
import { canEnterNativeWorld, foundNativeCivilization, nativeReadiness, stepNativeCivilization, type NativeCivilization } from "@/lib/native-civilization";
import { clearNativeWorld, loadNativeWorld, saveNativeWorld } from "@/lib/native-storage";
import { nativeGenesisHistory, nativeEncounterFrames } from "@/lib/native-genesis";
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
  component: Page,
});

const tick = () => new Promise(r => setTimeout(r, 0));

function Page() {
  const [history, setHistory] = useState<GenesisHistory | null>(null);
  const [records, setRecords] = useState<GenesisFrame[]>([]);
  const [progress, setProgress] = useState(0);
  const [prepared, setPrepared] = useState<NativeCivilization | null>(null);
  const [world, setWorld] = useState<NativeCivilization | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState("");
  const [run, setRun] = useState(0);
  const [replay, setReplay] = useState(false);
  useEffect(() => {
    let active = true;
    (async () => {
      const saved = await loadNativeWorld();
      if (!active) return;
      if (saved && canEnterNativeWorld(saved)) {
        if (!replay) { setWorld(saved); return; }
        // Replay: show the recorded descent again from the saved world itself.
        setHistory(nativeGenesisHistory(saved)); setRecords(nativeEncounterFrames(saved)); setProgress(1); setPrepared(saved); return;
      }
      const seed = saved?.descent.seed ?? crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
      // A saved world from an older engine that stalled is regrown from its same seed.
      let st = saved && !saved.descent.faults.length && saved.people.length ? saved : foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
      setHistory(nativeGenesisHistory(st)); setProgress(0.35);
      await tick();
      // No reroll or forced sapience: unresolved physical/biological transitions remain visible.
      if (st.descent.faults.length) { await saveNativeWorld(st); setBlocked(true); setProgress(1); return; }
      for (let i = 0; i < 2048 && !nativeReadiness(st).ready; i++) {
        if (!active) return;
        st = stepNativeCivilization(st);
        if (i % 16 === 15) { setProgress(0.35 + Math.min(0.6, i / 2048 * 0.6)); await tick(); }
      }
      if (!active) return;
      await saveNativeWorld(st);
      setRecords(nativeEncounterFrames(st)); setProgress(1);
      if (nativeReadiness(st).ready) setPrepared(st); else {
        setBlocked(true);
        setRecords([...nativeEncounterFrames(st), { id: 'culture-unresolved', epoch: 'Unresolved transition', label: 'Individual cultural webs are still incomplete',
          detail: nativeReadiness(st).reasons.join(' '), sourceIds: [], compositions: [], focus: 0, gap: true }]);
      }
    })().catch(() => active && setError("The world could not be opened."));
    return () => { active = false; };
  }, [run, replay]);
  const restart = (fresh: boolean) => {
    (fresh ? clearNativeWorld() : Promise.resolve()).then(() => {
      setWorld(null); setPrepared(null); setHistory(null); setRecords([]); setProgress(0); setBlocked(false);
      setReplay(!fresh); setRun(r => r + 1);
    });
  };
  const enter = useCallback(() => {
    if (!prepared) return;
    const next = { ...prepared, replayComplete: true };
    if (!canEnterNativeWorld(next)) return;
    saveNativeWorld(next).then(() => setWorld(next)).catch(() => setError('The recorded world could not be saved.'));
  }, [prepared]);
  if (error) return <p className="p-8 text-vermilion">{error}</p>;
  if (world) return <NativeWorld key={run} initial={world} onReplay={() => restart(false)} onNewWorld={() => restart(true)} />;
  return <GenesisCinema key={run} history={history} records={records} progress={progress} ready={!!prepared} blocked={blocked} onEnter={enter} />;
}
