import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CharacterRegister } from "@/components/exegesis/CharacterRegister";
import { GenesisShuffle } from "@/components/exegesis/GenesisShuffle";
import { beginSteps, type AmnesiacState } from "@/lib/amnesiac";
import { schoolingOf } from "@/lib/education";
import { colloquyOf } from "@/lib/colloquy";
import { loadLocalBook, saveLocalBook } from "@/lib/book-storage";
import { loadLexicon } from "@/lib/lexicon";
import { trainCivic } from "@/lib/civic-learning";
import { glimpsesOf, type Glimpse } from "@/lib/genesis-glimpses";
import { protagonistOf } from "@/lib/room-projection";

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
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const hasBook = (s: AmnesiacState | null): s is AmnesiacState => !!s && (s.rolls > 0 || s.characters.length > 0);

function Page() {
  const [glimpses, setGlimpses] = useState<Glimpse[]>([]);
  const [progress, setProgress] = useState(0);
  const [final, setFinal] = useState<Glimpse | undefined>();
  const [world, setWorld] = useState<AmnesiacState | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const look = (st: AmnesiacState) => { if (active) setGlimpses(glimpsesOf(st)); };
    const awaken = async (st: AmnesiacState) => {
      const me = protagonistOf(st);
      if (me && active) setFinal({ id: me.id, kind: "person", seed: me.id });
      await wait(1600);
      if (active) setWorld(st);
    };
    (async () => {
      await loadLexicon(p => active && setProgress(p * 0.05));
      const saved = await loadLocalBook().catch(() => null);
      if (hasBook(saved)) { look(saved); setProgress(1); await wait(1800); return awaken(saved); }
      const steps = beginSteps();
      let st: AmnesiacState;
      let n = 0;
      for (;;) {
        const r = steps.next();
        if (r.done) { st = r.value; break; }
        if (n++ % 4 === 0) look(r.value.state);
        if (active) setProgress(0.05 + r.value.progress * 0.65);
        await tick();
      }
      look(st);
      st.characters.forEach((pupil, i) => { schoolingOf(st, pupil); if (i % 6 === 5 && active) setProgress(0.7 + (i / st.characters.length) * 0.12); });
      await tick();
      for (const c of st.world?.communities ?? []) { colloquyOf(st, c.id); await tick(); }
      const training = trainCivic(st);
      for (;;) {
        const r = training.next();
        if (r.done) { st = r.value; break; }
        if (active) setProgress(0.9 + r.value.completed / Math.max(1, r.value.total) * 0.1);
        await tick();
      }
      await saveLocalBook(st);
      if (active) setProgress(1);
      return awaken(st);
    })().catch(() => active && setError("The world could not be opened."));
    return () => { active = false; };
  }, []);
  if (error) return <p className="p-8 text-vermilion">{error}</p>;
  if (world) return <CharacterRegister initial={world} />;
  return <GenesisShuffle glimpses={glimpses} progress={progress} final={final} />;
}
