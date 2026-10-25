import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Amnesiac } from "@/components/exegesis/Amnesiac";
import { AMNESIAC_SAVE_KEY, beginAmnesiac, isAmnesiacSave, type AmnesiacState } from "@/lib/amnesiac";
import { compressBook, decodeBook } from "@/lib/book-save";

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

const PLAYING_KEY = "exegesis.amnesiac.open";
const readSave = (): AmnesiacState | null => { try { return decodeBook(localStorage.getItem(AMNESIAC_SAVE_KEY) ?? "null"); } catch { return null; } };

function Page() {
  const nav = useNavigate();
  const [save, setSave] = useState<AmnesiacState | null>(null);
  const [playing, setPlaying] = useState<AmnesiacState | null>(null);
  const [confirm, setConfirm] = useState(false), [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  // A book left open is reopened on reload, so refreshes never drop the player onto the title page.
  useEffect(() => { const p = readSave(); setSave(p); if (p && localStorage.getItem(PLAYING_KEY) === "1") setPlaying(p); }, []);
  const play = (st: AmnesiacState) => { localStorage.setItem(PLAYING_KEY, "1"); setPlaying(st); };
  const fresh = () => { setConfirm(false); play(beginAmnesiac()); };
  const importBook = async (f?: File) => {
    if (!f) return;
    try { const p = decodeBook(await f.text()); if (!isAmnesiacSave(p)) throw new Error(); localStorage.setItem(AMNESIAC_SAVE_KEY, compressBook(p)); setError(""); play(p); }
    catch { setError("That file is not an Exegesis Amnesiac book."); }
  };
  if (playing) return <Amnesiac initial={playing} onExit={() => { localStorage.removeItem(PLAYING_KEY); setSave(readSave()); setPlaying(null); }} />;
  const hasBook = !!save && (save.rolls > 0 || save.characters.length > 0);
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-16">
      <p className="label">The World-Building RPG of Textual Interpretation</p>
      <h1 className="text-4xl md:text-6xl">Exegesis Amnesiac</h1>
      <p className="text-lg leading-relaxed">You remember nothing. Six books lie open on the desk. Roll the D6 to choose a book, the D50 and D9 to choose a page, and read the first full sentence. What it means is up to you: a coastline, a name, a scar, a quest. Three places are already charted when you wake, and the world begins to grow at once. Each chapter moves through Read, Interpret and Record.</p>
      <div className="flex flex-wrap gap-3">
        {hasBook && <Button className="btn-ink" onClick={() => play(save!)}>Continue — Chapter {save!.chapter}</Button>}
        <Button variant={hasBook ? "outline" : "default"} className={hasBook ? "" : "btn-ink"} onClick={() => hasBook ? setConfirm(true) : fresh()}>Begin a new book</Button>
        <Button variant="outline" onClick={() => file.current?.click()}>Import a saved book</Button>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="Import a saved book" onChange={e => { void importBook(e.target.files?.[0]); e.target.value = ""; }} />
        <Button variant="ghost" className="btn-ghost" onClick={() => nav({ to: "/" })}>Back</Button>
      </div>
      {error && <p className="text-vermilion">{error}</p>}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="bg-paper">
          <AlertDialogTitle className="font-display">Begin a new book?</AlertDialogTitle>
          <AlertDialogDescription>This replaces your current world (Chapter {save?.chapter}) — its places, people and chronicle. Export it from the desk first if you want to keep a copy.</AlertDialogDescription>
          <AlertDialogFooter><AlertDialogCancel>Keep my book</AlertDialogCancel><AlertDialogAction onClick={fresh}>Replace it</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
