import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { beginChapter, takeTurn, emptyState, SAVE_KEY, type CampaignKey } from '@/lib/engine';
import type { Character, GameState, Place } from '@/lib/game-types';
import { getBook, getParagraph, TOTAL_BOOKS, cite, motifs, type Passage } from '@/lib/library';
import { CharacterCard } from './CharacterCard';
import { AtlasMap, BuildingPlan } from './AtlasMap';
import { Woodcut } from './Woodcut';
import { Ledger } from './Ledger';

type Tab = 'mystery' | 'persons' | 'statues' | 'atlas' | 'library';
export function Game({ initial, onExit }: { initial: GameState; onExit: () => void }) {
 const [s, setState] = useState(() => initial.chapter ? initial : beginChapter(initial));
 const [action, setAction] = useState('');
 const [tab, setTab] = useState<Tab>('mystery');
 const [saveError, setSaveError] = useState(false);
 const chronicle = useRef<HTMLDivElement>(null);
 useEffect(() => { const el = chronicle.current; if (el) el.scrollTop = el.scrollHeight; }, [s.log.length]);
 useEffect(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSaveError(false); } catch { setSaveError(true); } }, [s]);
 const act = (text: string) => { if (text.trim()) { setState(takeTurn(s, text)); setAction(''); } };
 const draft = (text: string) => setAction(text);
 const address = (c: Character) => act(`Question ${c.name}`);
 return <div className="mx-auto grid min-h-screen max-w-[1500px] gap-6 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:p-6">
  <section className="flex min-w-0 flex-col lg:h-[calc(100vh-3rem)]">
   <header className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3"><div><p className="label">EXEGESIS · {s.worldName} · Chapter {s.chapter} · Turn {s.turn}</p><h1 className="mt-1 text-2xl md:text-3xl">{s.chapterTitle}</h1><p className="text-sm text-muted-foreground">{s.protagonist} · {s.currentLocation}{s.transformation ? ` · ${s.transformation}` : ''}</p></div><Button variant="outline" onClick={onExit}>Close book</Button></header>
   <div className="flex items-center justify-between border-b border-ink/30 py-2"><p className="label">{s.evidence.length} / 4 witnesses</p><p className="label">{s.revelationFound ? 'Revelation unsealed' : 'Revelation sealed'}</p></div>
   <div ref={chronicle} className="max-h-[60vh] min-h-0 flex-1 space-y-4 overflow-y-auto py-5 pr-2 lg:max-h-none" aria-label="Chronicle">
    {s.log.map((l, i) => l.kind === 'passage' ? <blockquote key={i} className="border-l-2 border-indigo pl-3 text-sm italic text-indigo">“{l.text}”<footer className="label mt-1 not-italic">{l.cite}</footer></blockquote> : l.kind === 'player' ? <p key={i} className="ml-auto max-w-[85%] bg-ink px-4 py-2 text-paper">{l.text}</p> : l.kind === 'system' ? <p key={i} className="py-2 text-center font-display text-lg text-vermilion">{l.text}</p> : <p key={i} className="whitespace-pre-line text-lg leading-relaxed">{l.text}</p>)}
   </div>
   {saveError && <p role="alert" className="text-vermilion">This browser could not save your chapter. Keep this book open to continue.</p>}
   {s.revelationFound ? <div className="border-t-2 border-vermilion py-4 text-center"><p className="label">Chapter complete</p><p className="my-2">{s.revelation.truth}</p><Button onClick={() => setState(beginChapter(s))}>Begin Chapter {s.chapter + 1}</Button></div> : <>
    <div className="flex flex-wrap gap-2 py-3">{s.suggestions.map(v => <Button key={v} size="sm" variant="outline" className="h-auto whitespace-normal text-left" onClick={() => act(v)}>{v}</Button>)}</div>
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); act(action); }}><textarea className="field resize-none" rows={2} value={action} onChange={e => setAction(e.target.value)} aria-label="Your action" placeholder="Inspect, travel, question, interpret…" /><Button type="submit" disabled={!action.trim()}>Act</Button></form>
   </>}
  </section>
  <aside className="flex min-w-0 flex-col lg:h-[calc(100vh-3rem)]"><nav aria-label="Codex" className="flex flex-wrap border-b border-ink/40">{([['mystery', 'Ledger'], ['persons', 'Persons'], ['statues', 'Statues'], ['atlas', 'Atlas'], ['library', 'Library']] as const).map(([k, v]) => <Button key={k} variant="ghost" className={`tab ${tab === k ? 'tab-active' : ''}`} onClick={() => setTab(k)}>{v}</Button>)}</nav>
   <div className="flex-1 space-y-4 overflow-y-auto py-4 pr-1">{tab === 'mystery' && <Ledger key={s.chapter} s={s} setState={setState} />}{tab === 'persons' && s.characters.filter(c => c.kind === 'character').map(c => <CharacterCard key={c.name} c={c} onAddress={address} />)}{tab === 'statues' && s.characters.filter(c => c.kind === 'statue').map(c => <CharacterCard key={c.name} c={c} onAddress={address} />)}{tab === 'atlas' && <Atlas s={s} draft={act} />}{tab === 'library' && <Library s={s} setState={setState} draft={draft} />}</div>
  </aside>
 </div>;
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
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xl">{show.name}</h3><span className="label">{show.scale} · {show.type}</span></div>
            <p>{show.description}</p>
            <p className="text-sm"><span className="label">History </span>{show.history}</p>
            <p className="text-sm"><span className="label">Occupants </span>{show.occupants}</p>
            <p className="text-sm italic text-muted-foreground"><span className="label not-italic">Secret </span>Something here is not as recorded.</p>
            {show.scale === "building" ? <BuildingPlan name={show.name} /> : null}
            {show.name !== s.currentLocation ? <Button variant="ghost" className="btn-ghost" onClick={() => draft(`I travel to ${show.name}.`)}>Travel here</Button> : <span className="seal">You are here</span>}
          </div>
        </article>
      ) : null}
      <section>
        <h3 className="label mb-2">Building atlas</h3>
        <div className="grid grid-cols-2 gap-3">
          {buildings.map((b) => (
            <Button variant="ghost" key={b.name} onClick={() => setSel(b)} className="h-auto min-w-0 flex-col gap-0 overflow-hidden whitespace-normal border border-ink/40 p-0 text-left transition-colors hover:border-vermilion">
              <Woodcut name={b.name} type={b.type} className="aspect-[4/3] w-full" />
              <p className="px-2 py-1 font-display text-sm">{b.name}</p>
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}

function Library({ s, setState, draft }: { s: GameState; setState: (s: GameState) => void; draft: (t: string) => void }) {
 const [bookId, setBookId] = useState(0); const [page, setPage] = useState(1); const [picked, setPicked] = useState<Passage | null>(null); const [note, setNote] = useState('');
 const book = getBook(bookId);
 const changePage = (p: number) => { setPage(p); setPicked(null); };
 return <div className="space-y-4"><label className="label">Public-domain anthology<select aria-label="Book" className="field mt-2" value={bookId} onChange={e => { setBookId(Number(e.target.value)); changePage(1); }}>{Array.from({ length: TOTAL_BOOKS }, (_, i) => getBook(i)).map(b => <option key={b.id} value={b.id}>{b.title}</option>)}</select></label>
  <article className="space-y-4 border-y border-ink/40 py-4"><header><h3 className="text-2xl">{book.title}</h3><p className="italic">{book.author} · {book.year}</p><a className="label underline" href={book.source} target="_blank" rel="noreferrer">Source edition</a><p className="mt-1 text-xs text-muted-foreground">Excerpt anthology · folios are internal addresses</p></header>
   {Array.from({ length: 4 }, (_, i) => i + 1).map(pi => <p key={pi} className="leading-relaxed">{getParagraph(book, page, pi).map((text, j) => <Button variant="ghost" key={j} className={`inline h-auto whitespace-normal rounded-none p-0 text-left font-body text-base font-normal ${picked?.paragraph === pi && picked.sentence === j + 1 ? 'bg-secondary text-indigo' : ''}`} onClick={() => { const base = { book, page, paragraph: pi, sentence: j + 1 }; setPicked({ ...base, text, cite: cite(base) }); }}>{text}</Button>)}</p>)}
   <div className="flex items-center justify-between"><Button variant="outline" size="icon" aria-label="Previous folio" disabled={page === 1} onClick={() => changePage(page - 1)}>←</Button><p className="label">Folio {page} / {book.pages}</p><Button variant="outline" size="icon" aria-label="Next folio" disabled={page === book.pages} onClick={() => changePage(page + 1)}>→</Button></div>
  </article>
  {picked && <section className="space-y-3 border-l-2 border-vermilion pl-4"><p className="italic text-indigo">“{picked.text}”</p><p className="label">{picked.cite}</p><p className="label">Motifs: {motifs(picked.text).join(' · ') || 'unclassified'}</p><textarea className="field" aria-label="Annotation" placeholder="Your reading…" value={note} onChange={e => setNote(e.target.value)} /><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { setState({ ...s, annotations: [...s.annotations, { cite: picked.cite, text: picked.text, note }] }); setNote(''); }}>Annotate</Button><Button onClick={() => draft(`I interpret: "${picked.text}" — ${note}`)}>Interpret</Button></div></section>}
 </div>;
}
export function newGame(campaign: CampaignKey) { return beginChapter(emptyState(campaign)); }
