import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Amnesiac } from "@/components/exegesis/Amnesiac";
import { AMNESIAC_SAVE_KEY, beginAmnesiac, isAmnesiacSave, type AmnesiacState } from "@/lib/amnesiac";

export const Route = createFileRoute("/amnesiac")({
  head: () => ({
    meta: [
      { title: "Exegesis Amnesiac — The World-Building RPG of Textual Interpretation" },
      { name: "description", content: "Roll dice to open six public-domain books, then interpret each passage to build a world, characters, quests and revelations." },
      { property: "og:title", content: "Exegesis Amnesiac — build a world by interpreting books" },
      { property: "og:description", content: "D6 for the book, D50 and D9 for the page. Every place, scar and skill is cited." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const nav = useNavigate();
  const [save, setSave] = useState<AmnesiacState | null>(null);
  const [playing, setPlaying] = useState<AmnesiacState | null>(null);
  useEffect(() => { try { const p = JSON.parse(localStorage.getItem(AMNESIAC_SAVE_KEY) ?? "null"); if (isAmnesiacSave(p)) setSave(p); } catch { /* ignore */ } }, []);
  if (playing) return <Amnesiac initial={playing} onExit={() => { try { setSave(JSON.parse(localStorage.getItem(AMNESIAC_SAVE_KEY) ?? "null")); } catch { /* ignore */ } setPlaying(null); }} />;
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-16">
      <p className="label">The World-Building RPG of Textual Interpretation</p>
      <h1 className="text-4xl md:text-6xl">Exegesis Amnesiac</h1>
      <p className="text-lg leading-relaxed">You remember nothing. Six books lie open on the desk. Roll the D6 to choose a book, the D50 and D9 to choose a page, and read the first full sentence. What it means is up to you: a coastline, a name, a scar, a quest. Three places are already charted when you wake, and the world begins to grow at once. Each chapter moves through Read, Interpret and Record.</p>
      <div className="flex flex-wrap gap-3">
        <Button className="btn-ink" onClick={() => setPlaying(beginAmnesiac())}>Begin a new book</Button>
        {save && save.rolls > 0 && <Button variant="outline" onClick={() => setPlaying(save)}>Continue — Chapter {save.chapter}</Button>}
        <Button variant="ghost" className="btn-ghost" onClick={() => nav({ to: "/" })}>Back</Button>
      </div>
    </main>
  );
}
