import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Woodcut } from "@/components/exegesis/Woodcut";
import { Game, newGame } from "@/components/exegesis/Game";
import { CAMPAIGNS, SAVE_KEY, LEGACY_SAVE_KEY, type CampaignKey } from "@/lib/engine";
import type { GameState } from "@/lib/game-types";
import { drawPassage } from "@/lib/library";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EXEGESIS — A Literary Mystery RPG" },
      { name: "description", content: "An entirely non-AI literary mystery game built from public-domain books, speaking statues, and citation-led deductions." },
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
  const [legacy, setLegacy] = useState(false);
  const [epigraph, setEpigraph] = useState<ReturnType<typeof drawPassage> | null>(null);

  useEffect(() => {
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { const parsed = JSON.parse(raw); if (parsed.version === 2 && parsed.mystery && Array.isArray(parsed.evidence)) setSave(parsed); } setLegacy(Boolean(localStorage.getItem(LEGACY_SAVE_KEY))); } catch { /* ignore */ }
    setEpigraph(drawPassage(Math.floor(Math.random() * 1e9)));
  }, []);

  if (playing) return <Game key={playing.campaign + playing.chapter} initial={playing} onExit={() => { try { setSave(JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null")); } catch { setSave(null); } setPlaying(null); }} />;

  const start = (k: CampaignKey) => { setPlaying(newGame(k)); };

  return (
    <main>
      <section className="relative min-h-[72vh] overflow-hidden">
        <Woodcut name="Kormoraunt" type="city" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-ink via-ink/80 to-transparent md:w-3/5" />
        <div className="relative z-10 flex min-h-[72vh] max-w-2xl flex-col justify-center gap-6 px-6 py-16 text-paper md:px-14">
          <p className="font-mono text-xs tracking-[0.4em] text-vermilion">A PROCEDURAL LITERARY RPG</p>
          <h1 className="text-4xl md:text-7xl">EXEGESIS</h1>
          <p className="max-w-lg font-display text-xl text-paper/85">Reality is generated through interpretation.</p>
          <p className="max-w-lg text-lg text-paper/70">Five old books. Four witnesses. A disappearance hidden between memory and myth. Read the passages, question the stone, and prove your interpretation.</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild className="btn-ink h-auto whitespace-normal border-vermilion bg-vermilion hover:bg-paper hover:text-ink"><Link to="/amnesiac">Play Exegesis Amnesiac</Link></Button>
            <Button className="btn-ghost border-paper/60 text-paper" onClick={() => start("kormoraunt")}>Veins of Kormoraunt mystery</Button>
            {save && save.chapter > 0 ? <Button className="btn-ghost border-paper/60 text-paper" onClick={() => setPlaying(save)}>Continue — Chapter {save.chapter}</Button> : null}
          </div>
          {legacy && <p className="text-sm text-paper/70">Your earlier AI chronicle is preserved. This edition begins a separate book.</p>}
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
          <Button className="btn-ink mt-5" onClick={() => start("kormoraunt")}>Enter Kormoraunt</Button>
        </article>
        <article className="panel p-6">
          <span className="seal bg-indigo">Procedural</span>
          <h2 className="mt-3 text-2xl">{CAMPAIGNS.random.name}</h2>
          <p className="mt-3 leading-relaxed">A seeded city on black water. Seven public-domain passages open a new mystery; four witnesses hold its hidden truth.</p>
          <Button className="btn-ghost mt-5" onClick={() => start("random")}>Draw from the shelves</Button>
        </article>

      </section>
    </main>
  );
}
