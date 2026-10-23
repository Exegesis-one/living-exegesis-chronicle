import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import hero from "@/assets/kormoraunt.jpg";
import { Game, newGame } from "@/components/exegesis/Game";
import { CAMPAIGNS, SAVE_KEY, type CampaignKey } from "@/lib/engine";
import type { GameState } from "@/lib/game-types";
import { drawPassage } from "@/lib/library";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EXEGESIS — An AI Narrative RPG" },
      { name: "description", content: "A living novel where worlds, characters and mysteries are generated from passages of a vast virtual library." },
      { property: "og:title", content: "EXEGESIS — Reality is generated through interpretation" },
      { property: "og:description", content: "Interpret texts, question living statues, and uncover hidden revelations in the Veins of Kormoraunt." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [save, setSave] = useState<GameState | null>(null);
  const [playing, setPlaying] = useState<GameState | null>(null);
  const [epigraph, setEpigraph] = useState<ReturnType<typeof drawPassage> | null>(null);

  useEffect(() => {
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) setSave(JSON.parse(raw)); } catch { /* ignore */ }
    setEpigraph(drawPassage(Math.floor(Math.random() * 1e9)));
  }, []);

  if (playing) return <Game key={playing.campaign + playing.chapter} initial={playing} onExit={() => { setSave(JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null")); setPlaying(null); }} />;

  const start = (k: CampaignKey) => { localStorage.removeItem(SAVE_KEY); setPlaying(newGame(k)); };

  return (
    <main>
      <section className="relative min-h-[88vh] overflow-hidden">
        <img src={hero} alt="Kormoraunt, a cliff city above black water under a vermilion moon" width={1600} height={912} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-ink via-ink/80 to-transparent md:w-3/5" />
        <div className="relative z-10 flex min-h-[88vh] max-w-2xl flex-col justify-center gap-6 px-6 py-16 text-paper md:px-14">
          <p className="font-mono text-xs tracking-[0.4em] text-vermilion">AN AI NARRATIVE RPG</p>
          <h1 className="text-6xl tracking-[0.15em] md:text-8xl">EXEGESIS</h1>
          <p className="max-w-lg font-display text-xl text-paper/85">Reality is generated through interpretation.</p>
          <p className="max-w-lg text-lg text-paper/70">Ten thousand books. Every person, city and secret you meet is drawn from a page, a paragraph, a single sentence — then read into being.</p>
          <div className="flex flex-wrap gap-3">
            <button className="btn-ink border-vermilion bg-vermilion hover:bg-paper hover:text-ink" onClick={() => start("kormoraunt")}>Begin: Veins of Kormoraunt</button>
            {save && save.chapter > 0 ? <button className="btn-ghost border-paper/60 text-paper" onClick={() => setPlaying(save)}>Continue — Ch. {save.chapter}, {save.chapterTitle}</button> : null}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-3">
        {epigraph ? (
          <blockquote className="md:col-span-3 text-center">
            <p className="font-display text-2xl italic text-indigo">“{epigraph.text}”</p>
            <footer className="label mt-2">{epigraph.cite}</footer>
          </blockquote>
        ) : null}
        <article className="panel p-6 md:col-span-2">
          <span className="seal">Flagship</span>
          <h2 className="mt-3 text-3xl">{CAMPAIGNS.kormoraunt.name}</h2>
          <p className="mt-3 text-lg leading-relaxed">Your father has vanished from his workshop in the cliff city. Only a black stain remains. The statues of Kormoraunt speak — and each remembers that night differently. Trust them, doubt them, worship them, or become one.</p>
          <button className="btn-ink mt-5" onClick={() => start("kormoraunt")}>Enter Kormoraunt</button>
        </article>
        <article className="panel p-6">
          <span className="seal bg-indigo">Procedural</span>
          <h2 className="mt-3 text-2xl">{CAMPAIGNS.random.name}</h2>
          <p className="mt-3 leading-relaxed">No premise. Seven random passages decide the continent, its gods, its factions and the truth hidden beneath it all.</p>
          <button className="btn-ghost mt-5" onClick={() => start("random")}>Draw from the shelves</button>
        </article>
        <ul className="grid gap-6 md:col-span-3 md:grid-cols-4">
          {[["Interpret", "Read any sentence in the library and carry its meaning into the world."], ["Question", "Characters and statues think for themselves — trust, fear, corruption shift with every word."], ["Theorise", "Every chapter hides a Revelation. It ends only when you uncover it."], ["Transgress", "Refuse the quest. Found a religion. Become a bureaucrat. The world answers."]].map(([t, d]) => (
            <li key={t} className="border-t-2 border-ink pt-3"><h3 className="text-lg">{t}</h3><p className="text-muted-foreground">{d}</p></li>
          ))}
        </ul>
      </section>
    </main>
  );
}
