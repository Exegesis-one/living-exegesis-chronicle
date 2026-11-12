import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CharacterRegister } from "@/components/exegesis/CharacterRegister";
import { GenesisCinema } from "@/components/exegesis/GenesisCinema";
import { beginSteps, PREHISTORY_TICKS, type AmnesiacState } from "@/lib/amnesiac";
import { schoolingOf } from "@/lib/education";
import { colloquyOf } from "@/lib/colloquy";
import { loadLocalBook, saveLocalBook } from "@/lib/book-storage";
import { loadLexicon } from "@/lib/lexicon";
import { trainCivic } from "@/lib/civic-learning";
import { genesisHistory, recordedGenesisFrames, type GenesisHistory, type GenesisFrame } from "@/lib/genesis-history";

export const Route = createFileRoute("/amnesiac")({
  head: () => ({
    meta: [
      { title: "Exegesis Amnesiac — The World-Building RPG of Textual Interpretation" },
      { name: "description", content: "Follow unresolved accounts, question living communities, and trace their competing explanations through six public-domain books in an offline literary RPG." },
      { property: "og:title", content: "Exegesis Amnesiac — build a world by interpreting books" },
      { property: "og:description", content: "Find the next interesting question in a living world of literary mysteries, personal memories and competing explanations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const tick = () => new Promise(r => setTimeout(r, 0));
const hasBook = (s: AmnesiacState | null): s is AmnesiacState => !!s && (s.rolls > 0 || s.characters.length > 0);

function Page() {
  const [history, setHistory] = useState<GenesisHistory | null>(null);
  const [records, setRecords] = useState<GenesisFrame[]>([]);
  const [progress, setProgress] = useState(0);
  const [prepared, setPrepared] = useState<AmnesiacState | null>(null);
  const [world, setWorld] = useState<AmnesiacState | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    (async () => {
      const saved = await loadLocalBook().catch(() => null);
      if (!active) return;
      if (hasBook(saved)) { setWorld(saved); return; }
      await loadLexicon(p => active && setProgress(p * 0.05));
      if (!active) return;
      const steps = beginSteps(undefined, PREHISTORY_TICKS, true);
      let st: AmnesiacState;
      for (;;) {
        if (!active) return;
        const r = steps.next();
        if (r.done) { st = r.value; break; }
        if (r.value.stage === 'books') setHistory(genesisHistory(r.value.state));
        if (active) setProgress(0.05 + r.value.progress * 0.65);
        await tick();
      }
      for (const [i, pupil] of st.characters.entries()) { if (!active) return; schoolingOf(st, pupil); if (i % 6 === 5) { setProgress(0.7 + (i / st.characters.length) * 0.12); await tick(); } }
      await tick();
      for (const c of st.world?.communities ?? []) { colloquyOf(st, c.id); await tick(); }
      const training = trainCivic(st);
      for (;;) {
        if (!active) return;
        const r = training.next();
        if (r.done) { st = r.value; break; }
        if (active) setProgress(0.9 + r.value.completed / Math.max(1, r.value.total) * 0.1);
        await tick();
      }
      await saveLocalBook(st);
      if (active) { setRecords(recordedGenesisFrames(st)); setProgress(1); setPrepared(st); }
    })().catch(() => active && setError("The world could not be opened."));
    return () => { active = false; };
  }, []);
  if (error) return <p className="p-8 text-vermilion">{error}</p>;
  if (world) return <CharacterRegister initial={world} />;
  return <GenesisCinema history={history} records={records} progress={progress} ready={!!prepared} onEnter={() => { if (prepared) setWorld(prepared); }} />;
}
