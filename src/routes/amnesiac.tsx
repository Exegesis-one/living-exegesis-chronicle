import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Amnesiac } from "@/components/exegesis/Amnesiac";
import { beginSteps, isAmnesiacSave, type AmnesiacState } from "@/lib/amnesiac";
import { schoolingOf } from "@/lib/education";
import { colloquyOf } from "@/lib/colloquy";
import { decodeBook } from "@/lib/book-save";
import { loadLocalBook, saveLocalBook } from "@/lib/book-storage";
import { loadLexicon } from "@/lib/lexicon";
import { trainCivic } from "@/lib/civic-learning";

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

const PLAYING_KEY = "exegesis.amnesiac.open";


const STAGES = [
  "Learning every word: the full dictionary, the books and the encyclopedia",
  "Opening the six books and charting the first lands",
  "Two thousand years of life: mutation, migration, then human history",
  "Schooling every child: pupils question their teachers",
  "Each mind finds its own passions and opinions",
  "Reading together: questions, disagreements and second thoughts",
  "Learning to give reasons: ten thousand exchanges for every neighbour",
  "You wake",
];

function Loading({ stage, progress, detail }: { stage: number; progress: number; detail?: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-8 px-6 text-center" role="status" aria-live="polite">
      <div className="relative h-24 w-24">
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-ink/15 border-t-vermilion" style={{ animationDuration: "2.4s" }} />
        <div className="absolute inset-5 animate-pulse rounded-full bg-indigo/80" />
      </div>
      <div className="space-y-2">
        <p className="label">The world is being read into being</p>
        <p className="font-display text-2xl">{STAGES[stage]}…</p>
        {detail && <p className="label">{detail}</p>}
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-ink/10">
        <div className="h-full bg-vermilion transition-all duration-300" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
      <ol className="space-y-1 text-sm">
        {STAGES.map((t, i) => <li key={t} className={i < stage ? "text-ink/50 line-through" : i === stage ? "text-ink" : "text-ink/30"}>{t}</li>)}
      </ol>
    </main>
  );
}

const tick = () => new Promise(r => setTimeout(r, 0));

function Page() {
  const nav = useNavigate();
  const [save, setSave] = useState<AmnesiacState | null>(null);
  const [playing, setPlaying] = useState<AmnesiacState | null>(null);
  const [confirm, setConfirm] = useState(false), [error, setError] = useState("");
  const [loading, setLoading] = useState<{ stage: number; progress: number; detail?: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  // A book left open is reopened on reload, so refreshes never drop the player onto the title page.
  useEffect(() => { let active = true; void loadLexicon(); void loadLocalBook().then(p => { if (!active) return; setSave(p); if (p && localStorage.getItem(PLAYING_KEY) === "1") setPlaying(p); }).catch(() => { if (active) setError("Your saved book could not be opened. Try importing an exported copy."); }); return () => { active = false; }; }, []);
  const play = (st: AmnesiacState) => { localStorage.setItem(PLAYING_KEY, "1"); setPlaying(st); };
  const fresh = async () => {
    setConfirm(false); setLoading({ stage: 0, progress: 0 }); await tick();
    await loadLexicon(p => setLoading({ stage: 0, progress: p * 0.05 }));
    const steps = beginSteps();
    let st: AmnesiacState;
    for (;;) {
      const n = steps.next();
      if (n.done) { st = n.value; break; }
      setLoading({ stage: 2, progress: 0.05 + n.value.progress * 0.65 }); await tick();
    }
    const people = st.characters;
    for (let i = 0; i < people.length; i++) {
      const pupil = people[i];
      if (pupil) schoolingOf(st, pupil);
      if (i % 6 === 5) { setLoading({ stage: i < people.length / 2 ? 3 : 4, progress: 0.7 + (i / people.length) * 0.12 }); await tick(); }
    }
    const communities = st.world?.communities ?? [];
    for (let i = 0; i < communities.length; i++) {
      setLoading({ stage: 5, progress: 0.82 + i / Math.max(1, communities.length) * 0.17 }); await tick();
      const community = communities[i];
      if (community) colloquyOf(st, community.id);
    }
    const training = trainCivic(st);
    for (;;) {
      const n = training.next();
      if (n.done) { st = n.value; break; }
      setLoading({ stage: 6, progress: 0.9 + n.value.completed / Math.max(1, n.value.total) * 0.09, detail: `${n.value.completed.toLocaleString()} / ${n.value.total.toLocaleString()} exchanges` });
      await tick();
    }
    setLoading({ stage: 7, progress: 1 }); await tick();
    setLoading(null); play(st);
  };
  const importBook = async (f?: File) => {
    if (!f) return;
    try { const p = decodeBook(await f.text()); if (!isAmnesiacSave(p)) throw new Error(); await saveLocalBook(p); setError(""); play(p); }
    catch { setError("That file is not an Exegesis Amnesiac book."); }
  };
  if (loading) return <Loading {...loading} />;
  if (playing) return <Amnesiac initial={playing} onExit={() => { localStorage.removeItem(PLAYING_KEY); void loadLocalBook().then(setSave); setPlaying(null); }} />;
  const hasBook = !!save && (save.rolls > 0 || save.characters.length > 0);
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-16">
      <p className="label">The World-Building RPG of Textual Interpretation</p>
      <h1 className="text-4xl md:text-6xl">Exegesis Amnesiac</h1>
      <p className="text-lg leading-relaxed">You remember nothing. Your people keep six books. Three places are charted; their people have already lived, quarrelled and passed down uncertain accounts. You arrive with a name to inscribe and a world of unanswered questions.</p>
      <div className="flex flex-wrap gap-3">
        {hasBook && save && <Button className="btn-ink" onClick={() => play(save)}>Continue — Chapter {save.chapter}</Button>}
        <Button variant={hasBook ? "outline" : "default"} className={hasBook ? "" : "btn-ink"} onClick={() => hasBook ? setConfirm(true) : fresh()}>Begin a new book</Button>
        <Button variant="outline" onClick={() => file.current?.click()}>Import a saved book</Button>
        <Button variant="outline" onClick={() => nav({ to: "/alden" })}>Alden encounter study</Button>
        <Button variant="outline" onClick={() => nav({ to: "/weir" })}>Weir visual study</Button>
        {hasBook && <Button variant="outline" onClick={() => nav({ to: "/room" })}>Wake in a room</Button>}
        {hasBook && <Button variant="outline" onClick={() => nav({ to: "/resident", search: { person: '', source: '' } })}>Settlement accounts</Button>}
        <input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="Import a saved book" onChange={e => { void importBook(e.target.files?.[0]); e.target.value = ""; }} />
        <Button variant="ghost" className="btn-ghost" onClick={() => nav({ to: "/" })}>Back</Button>
      </div>
      {error && <p className="text-vermilion">{error}</p>}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="bg-paper">
          <AlertDialogTitle className="font-display">Begin a new book?</AlertDialogTitle>
          <AlertDialogDescription>This replaces your current world (Chapter {save?.chapter}) — its places, people and chronicle. Export it first if you want to keep a copy.</AlertDialogDescription>
          <AlertDialogFooter><AlertDialogCancel>Keep my book</AlertDialogCancel><AlertDialogAction onClick={fresh}>Replace it</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
