import { useEffect, useMemo, useRef, useState } from "react";
import { askExegete } from "@/lib/ai/gm.functions";
import { applyGM, CAMPAIGNS, emptyState, passagesFor, SAVE_KEY, serializeState, type CampaignKey } from "@/lib/engine";
import type { Character, GameState, Place } from "@/lib/game-types";
import { getBook, getSentence, GENRES, BOOKS_PER_GENRE, cite, type Passage } from "@/lib/library";
import { CharacterCard } from "./CharacterCard";
import { AtlasMap, BuildingPlan } from "./AtlasMap";
import { Woodcut } from "./Woodcut";

type Tab = "persons" | "statues" | "mystery" | "atlas" | "library";

export function Game({ initial, onExit }: { initial: GameState | null; onExit: () => void }) {
  const [state, setState] = useState<GameState | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState("");
  const [tab, setTab] = useState<Tab>("persons");
  const logEnd = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { if (state) localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }, [state]);
  useEffect(() => { logEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [state?.log.length, busy]);

  async function call(mode: "genesis" | "turn", base: GameState, act: string) {
    setBusy(true); setError(null);
    const passages = passagesFor(mode === "genesis" ? 7 : 2);
    const premise = CAMPAIGNS[base.campaign as CampaignKey]?.premise ?? CAMPAIGNS.random.premise;
    try {
      const res = await askExegete({ data: {
        mode, premise, action: act,
        state: base.chapter ? serializeState(base) : "",
        passages: passages.map((p) => ({ cite: p.cite, text: p.text, genre: p.book.genre })),
      } });
      if (!res.ok) { setError(res.error); return false; }
      setState(applyGM(base, res.data, passages, mode === "turn" ? act : null, mode === "genesis"));
      return true;
    } catch {
      setError("The connection to the library was severed. Try again.");
      return false;
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (state && state.chapter === 0 && !busy) void call("genesis", state, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!state) return null;
  const s = state;

  async function act(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    if (await call("turn", s, t)) setAction("");
  }
  function draft(text: string) { setAction(text); inputRef.current?.focus(); }

  const statues = s.characters.filter((c) => c.kind === "statue");
  const persons = s.characters.filter((c) => c.kind !== "statue");
  const address = (c: Character) => draft(c.kind === "statue" ? `I question the statue ${c.name}: "` : `I speak with ${c.name}: "`);

  if (s.chapter === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="label">Development Phase</p>
        <h2 className="text-3xl ink-in">The Library is choosing your world…</h2>
        <p className="max-w-md text-muted-foreground">Seven passages are being drawn — book, page, paragraph, sentence — and interpreted into people, places and a hidden truth.</p>
        <div className="h-1 w-48 overflow-hidden bg-paper-deep"><div className="h-full w-1/3 bg-vermilion fog-drift" /></div>
        {error ? <div className="space-y-3"><p className="text-vermilion">{error}</p>
          <div className="flex justify-center gap-2"><button className="btn-ink" onClick={() => call("genesis", s, "")}>Try again</button><button className="btn-ghost" onClick={onExit}>Leave</button></div></div> : null}
      </div>
    );
  }

  return (
    <div className="mx-auto grid min-h-screen max-w-[1500px] gap-6 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:p-6">
      {/* Chronicle */}
      <section className="flex min-h-[80vh] flex-col lg:h-[calc(100vh-3rem)]">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
          <div>
            <p className="label">{s.worldName} · Chapter {s.chapter} · Turn {s.turn}</p>
            <h1 className="text-2xl md:text-3xl">{s.chapterTitle}</h1>
            <p className="text-sm text-muted-foreground">
              You are <span className="text-ink">{s.protagonist}</span>{s.transformation ? <> — <span className="text-vermilion">{s.transformation}</span></> : null} · at {s.currentLocation}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-36">
              <p className="label">Revelation</p>
              <div className="h-1.5 bg-paper-deep"><div className="h-full bg-vermilion transition-all" style={{ width: `${s.proximity}%` }} /></div>
            </div>
            <button className="btn-ghost" onClick={onExit}>Close book</button>
          </div>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto py-5 pr-2">
          {s.log.map((l, i) => {
            if (l.kind === "passage") return (
              <blockquote key={i} className="ink-in border-l-2 border-indigo pl-3 text-sm italic text-indigo">
                “{l.text}”<footer className="label mt-1 not-italic">{l.cite}</footer>
              </blockquote>
            );
            if (l.kind === "player") return <p key={i} className="ink-in ml-auto max-w-[85%] bg-ink px-4 py-2 text-paper">{l.text}</p>;
            if (l.kind === "system") return l.text.startsWith("REVELATION") || l.text.startsWith("Chapter")
              ? <p key={i} className="ink-in py-2 text-center font-display text-lg tracking-widest text-vermilion">{l.text}</p>
              : <p key={i} className="ink-in text-sm text-muted-foreground">✎ {l.text}</p>;
            return <div key={i} className="ink-in whitespace-pre-line text-lg leading-relaxed">{l.text}</div>;
          })}
          {busy ? <p className="label animate-pulse">The Exegete is turning pages…</p> : null}
          <div ref={logEnd} />
        </div>

        {s.revelationFound ? (
          <div className="panel mb-3 p-4 text-center">
            <p className="label">Chapter complete</p>
            <p className="mt-1 font-display text-lg">{s.revelation.truth}</p>
            <button className="btn-ink mt-3" disabled={busy} onClick={() => call("genesis", s, "")}>Begin Chapter {s.chapter + 1}</button>
          </div>
        ) : null}
        {error ? <p className="mb-2 text-sm text-vermilion">{error}</p> : null}
        <div className="flex flex-wrap gap-2 pb-2">
          {s.suggestions.map((sg) => <button key={sg} className="btn-ghost normal-case tracking-normal" disabled={busy} onClick={() => draft(sg)}>{sg}</button>)}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void act(action); }}>
          <textarea ref={inputRef} value={action} onChange={(e) => setAction(e.target.value)} rows={2}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void act(action); } }}
            placeholder="Do anything. Travel, interrogate a statue, worship the stain, burn the ministry…" className="field resize-none" aria-label="Your action" />
          <button className="btn-ink" disabled={busy || !action.trim()}>Act</button>
        </form>
      </section>

      {/* Codex */}
      <aside className="flex flex-col lg:h-[calc(100vh-3rem)]">
        <nav className="flex flex-wrap border-b border-ink/40">
          {([["persons", `Persons ${persons.length}`], ["statues", `Statues ${statues.length}`], ["mystery", "Mystery"], ["atlas", `Atlas ${s.places.length}`], ["library", "Library"]] as const).map(([k, l]) => (
            <button key={k} className={`tab ${tab === k ? "tab-active" : ""}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </nav>
        <div className="flex-1 space-y-4 overflow-y-auto py-4 pr-1">
          {tab === "persons" ? persons.map((c) => <CharacterCard key={c.name} c={c} onAddress={address} />) : null}
          {tab === "statues" ? <>
            <p className="text-sm text-muted-foreground">Every statue remembers differently. Trust them, doubt them, worship them — or join them.</p>
            {statues.map((c) => <CharacterCard key={c.name} c={c} onAddress={address} />)}
          </> : null}
          {tab === "mystery" ? <Mystery s={s} setState={setState} draft={draft} /> : null}
          {tab === "atlas" ? <Atlas s={s} draft={draft} /> : null}
          {tab === "library" ? <Library s={s} setState={setState} draft={draft} /> : null}
        </div>
      </aside>
    </div>
  );
}

function Mystery({ s, setState, draft }: { s: GameState; setState: (s: GameState) => void; draft: (t: string) => void }) {
  const [theory, setTheory] = useState("");
  return (
    <div className="space-y-5">
      <section><h3 className="label mb-2">Known facts</h3>
        <ul className="space-y-1.5">{s.knownFacts.map((f) => <li key={f} className="border-l-2 border-ink pl-2">{f}</li>)}</ul></section>
      <section><h3 className="label mb-2">Rumours & competing theories</h3>
        <ul className="space-y-1.5">{s.falseTheories.map((f) => <li key={f} className="border-l-2 border-indigo pl-2 italic text-indigo">{f}</li>)}</ul></section>
      <section><h3 className="label mb-2">Unknown</h3>
        <p className="font-display text-lg">The Revelation remains sealed. <span className="seal">封</span></p></section>
      <section className="panel p-4">
        <h3 className="label mb-2">Your theories</h3>
        <ul className="mb-3 space-y-1.5">{s.playerTheories.map((t) => (
          <li key={t} className="flex items-start justify-between gap-2 border-l-2 border-vermilion pl-2">{t}
            <button className="btn-ghost shrink-0" onClick={() => draft(`I proclaim my theory: ${t}`)}>Proclaim</button></li>
        ))}</ul>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!theory.trim()) return; setState({ ...s, playerTheories: [...s.playerTheories, theory.trim()] }); setTheory(""); }}>
          <input className="field" value={theory} onChange={(e) => setTheory(e.target.value)} placeholder="I believe that…" aria-label="New theory" />
          <button className="btn-ink">Record</button>
        </form>
      </section>
      {s.consequences.length ? <section><h3 className="label mb-2">Consequences in the world</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm">{s.consequences.map((c) => <li key={c}>{c}</li>)}</ul></section> : null}
      {s.pastRevelations.length ? <section><h3 className="label mb-2">Past revelations</h3>
        {s.pastRevelations.map((r) => <p key={r.chapter} className="text-sm"><span className="seal mr-2">{r.chapter}</span>{r.truth}</p>)}</section> : null}
    </div>
  );
}

function Atlas({ s, draft }: { s: GameState; draft: (t: string) => void }) {
  const [sel, setSel] = useState<Place | null>(null);
  const world = s.places.filter((p) => p.scale !== "building");
  const cur = s.places.find((p) => p.name === s.currentLocation);
  const city = cur?.scale === "building" ? s.places.find((p) => p.name === cur.parent) : cur;
  const local = s.places.filter((p) => p.scale === "building" && (!city || p.parent === city.name));
  const buildings = s.places.filter((p) => p.scale === "building");
  const show = sel ?? cur ?? null;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div><p className="label mb-1">World atlas</p><AtlasMap places={world} current={s.currentLocation} title={s.worldName} onSelect={setSel} selected={show?.name} /></div>
        <div><p className="label mb-1">Local map{city ? ` · ${city.name}` : ""}</p><AtlasMap places={local} current={s.currentLocation} title={city?.name ?? "Local"} onSelect={setSel} selected={show?.name} /></div>
      </div>
      {show ? (
        <article className="panel overflow-hidden">
          <Woodcut name={show.name} type={show.type} className="aspect-[4/3] w-full" />
          <div className="space-y-2 p-4">
            <div className="flex items-center justify-between"><h3 className="text-xl">{show.name}</h3><span className="label">{show.scale} · {show.type}</span></div>
            <p>{show.description}</p>
            <p className="text-sm"><span className="label">History </span>{show.history}</p>
            <p className="text-sm"><span className="label">Occupants </span>{show.occupants}</p>
            <p className="text-sm italic text-muted-foreground"><span className="label not-italic">Secret </span>Something here is not as recorded.</p>
            {show.scale === "building" ? <BuildingPlan name={show.name} /> : null}
            {show.name !== s.currentLocation ? <button className="btn-ghost" onClick={() => draft(`I travel to ${show.name}.`)}>Travel here</button> : <span className="seal">You are here</span>}
          </div>
        </article>
      ) : null}
      <section>
        <h3 className="label mb-2">Building atlas</h3>
        <div className="grid grid-cols-2 gap-3">
          {buildings.map((b) => (
            <button key={b.name} onClick={() => setSel(b)} className="border border-ink/40 text-left transition-colors hover:border-vermilion">
              <Woodcut name={b.name} type={b.type} className="aspect-[4/3] w-full" />
              <p className="px-2 py-1 font-display text-sm">{b.name}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function Library({ s, setState, draft }: { s: GameState; setState: (s: GameState) => void; draft: (t: string) => void }) {
  const [bookId, setBookId] = useState(() => Math.floor(Math.random() * GENRES.length * BOOKS_PER_GENRE));
  const [page, setPage] = useState(1 + Math.floor(Math.random() * 400));
  const [picked, setPicked] = useState<Passage | null>(null);
  const [note, setNote] = useState("");
  const book = getBook(bookId);
  const paragraphs = useMemo(() => Array.from({ length: 4 }, (_, pi) => Array.from({ length: 4 }, (_, si) => ({ pi: pi + 1, si: si + 1, text: getSentence(book, page, pi + 1, si + 1) }))), [book, page]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-ghost" onClick={() => { setBookId(Math.floor(Math.random() * 10000)); setPage(1 + Math.floor(Math.random() * 400)); setPicked(null); }}>Random book</button>
        <select className="field w-auto" value={book.genre} aria-label="Shelf" onChange={(e) => { setBookId(GENRES.indexOf(e.target.value as never) * BOOKS_PER_GENRE + Math.floor(Math.random() * BOOKS_PER_GENRE)); setPicked(null); }}>
          {GENRES.map((g) => <option key={g}>{g}</option>)}
        </select>
        <span className="label">10,000 volumes</span>
      </div>
      <article className="panel p-5">
        <p className="label">{book.genre} · №{book.id} · {book.year}</p>
        <h3 className="text-xl">{book.title}</h3>
        <p className="text-sm italic text-muted-foreground">{book.author}</p>
        <div className="mt-4 space-y-3 leading-relaxed">
          {paragraphs.map((para, i) => (
            <p key={i}>{para.map((x) => (
              <span key={x.si} onClick={() => { const base = { book, page, paragraph: x.pi, sentence: x.si }; setPicked({ ...base, text: x.text, cite: cite(base) }); }}
                className={`cursor-pointer hover:bg-paper-deep ${picked?.paragraph === x.pi && picked?.sentence === x.si ? "bg-vermilion text-paper" : ""}`}>{x.text} </span>
            ))}</p>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← p.{page - 1}</button>
          <span className="label">page {page} / 400</span>
          <button className="btn-ghost" disabled={page >= 400} onClick={() => setPage(page + 1)}>p.{page + 1} →</button>
        </div>
      </article>
      {picked ? (
        <div className="panel space-y-2 p-4">
          <p className="italic text-indigo">“{picked.text}”</p>
          <p className="label">{picked.cite}</p>
          <textarea className="field" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Your annotation — what does it mean here?" aria-label="Annotation" />
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => { setState({ ...s, annotations: [...s.annotations, { cite: picked.cite, text: picked.text, note }] }); setNote(""); }}>Annotate</button>
            <button className="btn-ink" onClick={() => draft(`I read aloud from ${picked.book.title} (p.${picked.page}): "${picked.text}"${note ? ` — and I interpret it: ${note}` : ""}`)}>Interpret in the world</button>
          </div>
        </div>
      ) : <p className="text-sm text-muted-foreground">Select any sentence to annotate it or bring it into the world.</p>}
      {s.annotations.length ? <section><h3 className="label mb-2">Marginalia</h3>
        {s.annotations.slice().reverse().map((a, i) => <p key={i} className="mb-2 border-l-2 border-vermilion pl-2 text-sm"><em>“{a.text}”</em>{a.note ? <> — {a.note}</> : null}</p>)}</section> : null}
    </div>
  );
}

export function newGame(campaign: CampaignKey) { return emptyState(campaign); }
