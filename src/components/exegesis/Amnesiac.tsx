import { applicationOf } from '@/lib/instruction';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  AMNESIAC_SAVE_KEY, FIELDS, NUMERIC, PHASES, PHASE_GUIDE, PHASE_LABEL, SECTIONS, addCharacter, advancePhase, applyRoll, awaken, awakeningDraft, characterName, chartPlace,
  characterStats, drawCard, flipCoin, inscribe, keywords, omen, readOn, recordCoin, resolveAction, rollDice,
  suggestEntry, surveyCellAt, toggleCard, writeJournal, advanceLivingAtlas, type AmnesiacState, type CharacterCard, type Section,
} from '@/lib/amnesiac';
import { getBook, TOTAL_BOOKS, hash } from '@/lib/library';
import { Conflict } from './Conflict';
import { DisputeFolio } from './DisputeFolio';
import { Conversation, Encounter, type EncounterTarget } from './Encounter';
import { capacitiesOf } from '@/lib/niche';
import { pragmaticsOf } from '@/lib/pragmatics';
import { colloquyOf } from '@/lib/colloquy';
import { webOf } from '@/lib/belief-web';
import { lifeOf, moodOf } from '@/lib/livelihood';
import { wornFigure } from '@/lib/upbringing';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Figure, Portrait } from './Portrait';
import { LandscapePlate } from './Landscape';
import { AtlasSurface, Survey } from './SurveyAtlas';
import { NaturalHistory } from './NaturalHistory';
import { Chronicle } from './Chronicle';
import { Directory, PersonPage, PersonPicker, occupationOf } from './People';
import { MAX_STAKE } from '@/lib/naming';
import { combatVitals } from '@/lib/conflict';
import { Inventory, inventoryOwners } from './Inventory';
import { createItem, itemDraft } from '@/lib/inventory';
import { seedResidentItems } from '@/lib/resident-items';
import { ITEM_WORDS, type ItemKind } from '@/lib/name-banks';
import { generationText, characterReading, retainReading } from '@/lib/recursive-reading';
import { ManuscriptReadingContext } from './TextFolio';
import { compressBook, encodeBook, prepareBook } from '@/lib/book-save';

type Target = 'journal' | 'place' | 'character' | 'quest' | 'revelation' | 'action' | 'item';
type Surface = 'world' | 'desk' | 'debates' | 'chronicle' | 'people' | 'nature';
type Drawer = 'journal' | 'cards' | 'books' | 'conflict' | null;
const TARGETS: [Target, string][] = [['journal', 'Journal'], ['place', 'Place'], ['character', 'Character'], ['item', 'Item'], ['quest', 'Quest card'], ['revelation', 'Revelation card'], ['action', 'Action outcome']];
const SURFACES: [Surface, string][] = [['world', 'The World'], ['desk', 'The Desk'], ['debates', 'Matters Under Debate'], ['chronicle', 'Chronicle'], ['people', 'People'], ['nature', 'Natural History']];

export function Amnesiac({ initial, onExit }: { initial: AmnesiacState; onExit: () => void }) {
  const [s, setS] = useState(() => seedResidentItems(prepareBook(initial)));
  const [surface, setSurface] = useState<Surface>('world');
  const [focus, setFocus] = useState<string | null>(null);
  const [person, setPerson] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [coin, setCoin] = useState<string | null>(null);
  const [dispute, setDispute] = useState<{ askerId: string; questionId: string } | null>(null);
  const onAsk = (askerId: string, questionId: string) => setDispute({ askerId, questionId });
  const [encounter, setEncounter] = useState<EncounterTarget | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const saveNow = () => { try { localStorage.setItem(AMNESIAC_SAVE_KEY, compressBook(s)); const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); setSavedAt(t); toast.success(`Book saved at ${t}`); } catch { toast.error('The save could not be written — try exporting the book to a file.'); } };
  const exportBook = () => { const url = URL.createObjectURL(new Blob([encodeBook(s)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = `exegesis-amnesiac-chapter-${s.chapter}.json`; a.click(); URL.revokeObjectURL(url); toast.success('Book exported to a file'); };
  // Reading surfaces hold the world still; active time is banked and applied when they close.
  const paused = (surface === 'world' && !!focus && focus !== s.characters.find(c => !c.communityId)?.id) || surface === 'people' || !!dispute || !!encounter;
  const pausedRef = useRef(paused), banked = useRef(0);
  pausedRef.current = paused;
  // Saves are debounced, so compression never blocks each action; flushed on hide/exit.
  const latest = useRef(s); latest.current = s;
  // Autosave compression runs in a background worker; the main thread only encodes.
  const worker = useRef<Worker | null>(null), jobId = useRef(0);
  useEffect(() => {
    try {
      const w = new Worker(new URL('../../lib/save-worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent<{ id: number; packed: string }>) => {
        if (e.data.id !== jobId.current) return; // a newer save superseded this one
        try { localStorage.setItem(AMNESIAC_SAVE_KEY, e.data.packed); } catch { /* storage full */ }
      };
      worker.current = w;
      return () => { w.terminate(); worker.current = null; };
    } catch { return; }
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      const w = worker.current;
      try {
        if (w) w.postMessage({ id: ++jobId.current, encoded: encodeBook(latest.current) });
        else localStorage.setItem(AMNESIAC_SAVE_KEY, compressBook(latest.current));
      } catch { /* storage full */ }
    }, 4000);
    return () => clearTimeout(t);
  }, [s]);
  useEffect(() => {
    // Leaving must save synchronously; bumping the job id discards any slower worker result.
    const flush = () => { jobId.current++; try { localStorage.setItem(AMNESIAC_SAVE_KEY, compressBook(latest.current)); } catch { /* storage full */ } };
    const hide = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', hide);
    return () => { flush(); window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', hide); };
  }, []);
  useEffect(() => {
    let previous = performance.now();
    const resetClock = () => { previous = performance.now(); };
    document.addEventListener('visibilitychange', resetClock);
    const timer = window.setInterval(() => {
      const now = performance.now(), elapsed = now - previous;
      previous = now;
      // Suspended or hidden tabs never accumulate time to replay later.
      // Ticks are batched every 3s: same total growth, a third as many full redraws.
      if (document.visibilityState !== 'visible' || elapsed > 6_000) return;
      if (pausedRef.current) { banked.current += elapsed; return; }
      const total = elapsed + banked.current; banked.current = 0;
      setS(current => current.awakening ? current : advanceLivingAtlas(current, total));
    }, 3_000);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', resetClock); };
  }, []);
  // Conflict is a separate folio: it opens itself when an outcome awaits inscription.
  useEffect(() => { if (s.conflict) setDrawer('conflict'); }, [s.conflict]);
  const openPerson = (id: string) => { setPerson(id); setSurface('people'); };
  const sheet = (c: CharacterCard) => <Sheet c={c} i={s.characters.indexOf(c)} s={s} setS={setS} />;

  if (s.awakening) return <Awakening s={s} setS={setS} onExit={onExit} />;
  return (
    <ManuscriptReadingContext.Provider value={(id, reading) => setS(current => !current.world ? current : { ...current, world: { ...current.world, communities: current.world.communities.map(g => g.id === id ? retainReading(g, reading) : g) } })}><div className="min-h-screen">
      <header className="sticky top-0 z-20 flex h-[4.5rem] flex-wrap items-center justify-between gap-3 border-b-2 border-ink bg-paper px-4">
        <div className="min-w-0"><p className="label">EXEGESIS AMNESIAC · Chapter {s.chapter}</p>
          <p className="label text-indigo" aria-live="polite">{paused ? 'The world holds still while you speak or read; it grows on when you step back.' : 'The world is growing.'}</p></div>
        <nav aria-label="Surfaces" className="flex flex-wrap gap-1">
          {SURFACES.map(([k, v]) => <Button key={k} size="sm" variant={surface === k ? 'default' : 'ghost'} onClick={() => { setSurface(k); if (k === 'people') setPerson(null); }}>{v}</Button>)}
          <Button size="sm" variant="outline" onClick={saveNow} title={savedAt ? `Last saved ${savedAt}` : 'Saves automatically too'}>Save{savedAt ? ` · ${savedAt}` : ''}</Button>
          <Button size="sm" variant="ghost" onClick={exportBook}>Export</Button>
          <Button size="sm" variant="outline" onClick={() => { saveNow(); onExit(); }}>Close book</Button>
        </nav>
      </header>
      {surface === 'world' && <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]">
        <AtlasSurface s={s} onPerson={setFocus} onSurvey={(x, y) => setS(surveyCellAt(s, x, y))} className="h-[60dvh] lg:h-[calc(100dvh-4.5rem)]" />
        <aside className="border-l-2 border-ink lg:h-[calc(100dvh-4.5rem)] lg:overflow-y-auto" aria-label="Character"><Focus s={s} setS={setS} id={focus} onBack={() => setFocus(null)} onPage={openPerson} sheet={sheet} /></aside>
      </div>}
      {surface === 'debates' && <Debates s={s} onPerson={openPerson} onAsk={onAsk} />}
      {surface === 'chronicle' && <Chronicle s={s} />}
      {surface === 'nature' && <NaturalHistory s={s} />}
      {surface === 'people' && (person ? <PersonPage s={s} setS={setS} id={person} onBack={() => setPerson(null)} renderSheet={sheet} onAsk={onAsk} onOpen={setPerson} onVisit={setEncounter} /> : <Directory s={s} onOpen={setPerson} />)}
      {surface === 'desk' && <Desk s={s} setS={setS} coin={coin} setCoin={setCoin} onAtlas={() => setSurface('world')} onPerson={openPerson} onDrawer={setDrawer} onAsk={onAsk} onVisit={setEncounter} />}
      {encounter && <Encounter s={s} setS={setS} target={encounter} onClose={() => setEncounter(null)} />}
      <Toaster />
      {dispute && <DisputeFolio s={s} setS={setS} askerId={dispute.askerId} questionId={dispute.questionId} onClose={() => setDispute(null)} />}

      <Dialog open={!!drawer} onOpenChange={o => { if (!o) setDrawer(null); }}>
        <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto bg-paper">
          <DialogTitle className="font-display text-2xl">{drawer === 'journal' ? 'The Journal' : drawer === 'cards' ? 'Cards & Items' : drawer === 'books' ? 'The Six Books' : 'Conflict Folio'}</DialogTitle>
          <DialogDescription className="sr-only">A folio taken from the desk.</DialogDescription>
          {drawer === 'conflict' && <Conflict s={s} setS={setS} />}
          {drawer === 'journal' && (s.journal.length ? [...s.journal].reverse().map((j, i) => (
            <article key={i} className="border-b border-ink/20 pb-3"><p className="label">Chapter {j.chapter} · {PHASE_LABEL[j.phase]}</p><h3 className="text-lg">{j.heading}</h3>
              {j.citation && <p className="label text-indigo">{j.citation.cite}</p>}<p className="whitespace-pre-line">{j.text}</p></article>)) : <p className="text-muted-foreground">The journal is blank.</p>)}
          {drawer === 'cards' && <><Inventory s={s} setS={setS} />{(['quest', 'revelation'] as const).map(k => (
            <section key={k}><h3 className="label mb-2">{k === 'quest' ? 'Quest cards' : 'Revelation cards'}</h3>
              <div className="grid gap-3 sm:grid-cols-2">{s.cards.filter(c => c.kind === k).map(c => (
                <article key={c.id} className={`panel p-3 ${c.done ? 'opacity-60' : ''}`}><h4 className={`text-lg ${c.done ? 'line-through' : ''}`}>{c.title}</h4><p className="text-sm">{c.text}</p><p className="label mt-1">{c.citation.cite}</p>
                  <Button size="sm" variant="ghost" className="btn-ghost mt-2" onClick={() => setS(toggleCard(s, c.id))}>{c.done ? 'Reopen' : k === 'quest' ? 'Complete' : 'Unveil'}</Button></article>))}</div>
            </section>))}</>}
          {drawer === 'books' && Array.from({ length: TOTAL_BOOKS }, (_, i) => getBook(i)).map(b => <p key={b.id}><span className="seal">{b.id + 1}</span> <span className="font-display">{b.title}</span> — {b.author}, {b.year} · {b.pages} pages · <a className="underline" href={b.source} target="_blank" rel="noreferrer">source</a></p>)}
        </DialogContent>
      </Dialog>
    </div></ManuscriptReadingContext.Provider>
  );
}

/** The opening screen of a new book: three places charted, one generated protagonist to accept or rename. */
function Awakening({ s, setS, onExit }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; onExit: () => void }) {
  const hero = s.characters[0];
  const text = generationText(hero ? characterReading(s, hero) : undefined, s.current?.text ?? '');
  const [variant, setVariant] = useState(0);
  const draft = awakeningDraft(text, variant);
  const [name, setName] = useState(draft.name), [note, setNote] = useState(draft.note), [memory, setMemory] = useState(draft.memory);
  useEffect(() => { const d = awakeningDraft(text, variant); setName(d.name); setNote(d.note); setMemory(d.memory); }, [text, variant]);
  return <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
    <p className="label">A new book · Chapter 1</p><h1 className="text-4xl">You wake on a surveyed shore</h1>
    <div className="h-64 overflow-hidden border border-ink/40"><Survey s={s} onPick={() => undefined} annotate={false} fit /></div>
    <div className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
      <blockquote className="border-l-2 border-indigo pl-3 text-lg italic text-indigo">“{s.current?.text}”<footer className="label mt-1 not-italic">{s.current?.cite}</footer></blockquote>
      <div className="space-y-3">
        <label className="label block">Your name<input className="field mt-1" aria-label="Protagonist name" value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="label block">You remember<input className="field mt-1" aria-label="Foundational memory" value={memory} onChange={e => setMemory(e.target.value)} /></label>
        <label className="label block">Interpretation<textarea className="field mt-1" rows={4} aria-label="Protagonist interpretation" value={note} onChange={e => setNote(e.target.value)} /></label>
        <div className="flex flex-wrap gap-2">
          <Button className="btn-ink" disabled={!name.trim()} onClick={() => setS(awaken(s, name, note, memory))}>Inscribe &amp; awaken</Button>
          <Button variant="ghost" className="btn-ghost" onClick={() => setVariant(v => v + 1)}>Another reading</Button>
          <Button variant="ghost" onClick={onExit}>Close book</Button>
        </div>
      </div>
    </div>
  </main>;
}

function Desk({ s, setS, coin, setCoin, onAtlas, onPerson, onDrawer, onAsk, onVisit }: { onVisit: (t: EncounterTarget) => void; onAsk: (askerId: string, questionId: string) => void; s: AmnesiacState; setS: (s: AmnesiacState) => void; coin: string | null; setCoin: (c: string) => void; onAtlas: () => void; onPerson: (id: string) => void; onDrawer: (d: Drawer) => void }) {
  const r = s.current?.roll;
  const here = s.places.at(-1);
  const world = s.world;
  const near = here && world ? [...world.communities].map(g => ({ g, site: world.infill.find(p => p.id === g.siteId) }))
    .filter(x => x.site).sort((a, b) => Math.hypot(a.site!.x - here.x, a.site!.y - here.y) - Math.hypot(b.site!.x - here.x, b.site!.y - here.y))[0]?.g : undefined;
  const neighbours = s.characters.filter(c => near?.residents.includes(c.id));
  const hero = s.characters.find(c => !c.communityId);
  return <div className="mx-auto max-w-[1400px] space-y-5 p-4 lg:p-6">
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <section className="panel min-w-0 space-y-4 p-4" aria-label="The open book">
        <nav aria-label="Phase" className="grid grid-cols-3 border border-ink">
          {PHASES.map((p, i) => <div key={p} className={`px-3 py-1 text-center ${p === s.phase ? 'bg-ink text-paper' : ''}`}><span className="label">{i + 1}</span> <span className="font-display">{PHASE_LABEL[p]}</span></div>)}
        </nav>
        <p className="text-sm text-muted-foreground">{PHASE_GUIDE[s.phase][0]}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button className="btn-ink" onClick={() => setS(applyRoll(s, rollDice()))}>Roll the dice</Button>
          <Button variant="outline" onClick={() => { const f = flipCoin(); setCoin(f); setS(recordCoin(s, f, '')); }}>Coin of Fate</Button>
          {coin && <span className="seal">{coin}</span>}
          <Button variant="ghost" className="btn-ghost ml-auto" onClick={() => setS(advancePhase(s))}>{s.phase === 'resolution' ? `Close Chapter ${s.chapter}` : `Go to ${PHASE_LABEL[PHASES[PHASES.indexOf(s.phase) + 1] ?? 'resolution']}`}</Button>
        </div>
        {r && s.current ? <div className="space-y-3">
          <p className="label">{getBook(r.bookId).title} · D6 {r.d6} · D50 {r.d50} · D9 {r.d9} · page {r.page}</p>
          <blockquote className="border-l-2 border-indigo pl-3 text-xl italic text-indigo">“{s.current.text}”<footer className="label mt-1 not-italic">{s.current.cite}</footer></blockquote>
          <div className="flex flex-wrap items-center gap-3 text-sm"><Button size="sm" variant="ghost" className="btn-ghost" onClick={() => setS(readOn(s))}>Read the next sentence</Button>
            <span className="label">Keywords: {keywords(s.current.text).join(' · ') || '—'}</span><span className="label">Omen: {omen(s.current.text)}</span></div>
          <Interpret s={s} setS={setS} />
        </div> : <p className="text-muted-foreground">The book lies closed. Roll the dice to open it.</p>}
      </section>
      <div className="min-w-0 space-y-5">
        {here && <section className="panel p-4" aria-label="Current location">
          <p className="label">Where you stand</p>
          <div className="mt-2 grid grid-cols-[7rem_1fr] gap-3"><LandscapePlate name={here.name} description={here.description} terrain={here.terrain} seed={hash(here.name)} />
            <div className="min-w-0"><h3 className="break-words text-xl">{here.name}</h3><p className="line-clamp-4 text-sm">{here.description}</p></div></div>
          {near && <><p className="label mt-3">Nearby residents · {near.name}</p><ul className="mt-1 space-y-1">{neighbours.map(c => <li key={c.id} className="flex flex-wrap items-center gap-2">
            <button className="font-display underline decoration-ink/30 underline-offset-2" onClick={() => onPerson(c.id)}>{characterName(c, 0)}</button><span className="label">{occupationOf(c)}</span>
            <Button size="sm" variant="ghost" className="ml-auto h-7" onClick={() => onVisit({ communityId: near.id, residentId: c.id, topic: 'greeting' })}>Visit</Button></li>)}</ul></>}
        </section>}
        {hero && <section className="panel grid grid-cols-[5rem_1fr] gap-3 p-4" aria-label="Your character">
          <div className="w-20"><Figure c={hero} /></div>
          <div className="min-w-0"><p className="label">You</p><h3 className="break-words text-xl">{characterName(hero, 0)}</h3>
            {hero.memory && <p className="text-sm italic">Remembers: “{hero.memory.text}.”</p>}
            <Button size="sm" variant="ghost" className="btn-ghost mt-1 px-0" onClick={() => onPerson(hero.id)}>Open your page</Button></div>
        </section>}
        <section className="flex flex-wrap gap-2" aria-label="Objects on the desk">
          <Button variant="outline" onClick={() => onDrawer('journal')}>Journal</Button>
          <Button variant="outline" onClick={() => onDrawer('cards')}>Cards &amp; items</Button>
          <Button variant="outline" onClick={() => onDrawer('books')}>The six books</Button>
          <Button variant="outline" className="border-vermilion text-vermilion" onClick={() => onDrawer('conflict')}>Open Conflict Folio</Button>
        </section>
      </div>
    </div>
  </div>;
}

function Interpret({ s, setS }: { s: AmnesiacState; setS: (s: AmnesiacState) => void }) {
  const text = s.current?.text ?? '';
  const [target, setTarget] = useState<Target>('character');
  const [title, setTitle] = useState(''); const [note, setNote] = useState('');
  const [kind, setKind] = useState<'region' | 'building'>('region');
  const [who, setWho] = useState(s.characters.find(c => !c.communityId)?.id ?? 'new');
  const [section, setSection] = useState<Section>('Basics'); const [field, setField] = useState('Name');
  const [points, setPoints] = useState(0);
  const isNum = NUMERIC.includes(section);
  const [variant, setVariant] = useState(0);
  const [gambleOn, setGambleOn] = useState(false); const [attr, setAttr] = useState(''); const [stake, setStake] = useState(1);
  const [lastFlip, setLastFlip] = useState<string | null>(null);
  const [itemKind, setItemKind] = useState<ItemKind | 'auto'>('auto');
  const [itemUse, setItemUse] = useState('');
  const [itemOwner, setItemOwner] = useState('');
  const owners = inventoryOwners(s);
  const owner = owners.find(o => o.value === itemOwner) ?? owners[0];
  useEffect(() => { setVariant(0); setLastFlip(null); }, [text]);
  useEffect(() => { if (section === 'Skills') setField(suggestEntry(text, 'character', { section: 'Skills' }, variant).field ?? ''); }, [text, section, variant]);
  useEffect(() => {
    if (target === 'item') { const draft = itemDraft(text, variant, itemKind === 'auto' ? undefined : itemKind); setTitle(draft.title); setNote(draft.note); setItemUse(draft.use); return; }
    const sg = suggestEntry(text, target, { field, section, kind, placeIndex: s.places.length }, variant);
    setTitle(sg.title); setNote(sg.note); setPoints(sg.points); setAttr(sg.attribute ?? '');
  }, [text, target, field, section, kind, variant, s.places.length, itemKind]);
  const canGamble = target === 'character' || target === 'place';
  const commit = () => {
    const face = flipCoin();
    const gamble = canGamble && gambleOn && attr.trim() ? { name: attr.trim(), stake, face } as const : undefined;
    if (gamble) setLastFlip(`${gamble.name}: coin ${face} → ${face === 'Heads' ? '+' : '−'}${stake}`);
    if (target === 'journal') setS(writeJournal(s, title, note));
    if (target === 'place') setS(chartPlace(s, title, kind, note, gamble));
    if (target === 'quest' || target === 'revelation') setS(drawCard(s, target, title, note));
    if (target === 'action') setS(resolveAction(s, title, note));
    if (target === 'item' && owner) setS(createItem(s, owner.owner, title, note, itemDraft(text, variant, itemKind === 'auto' ? undefined : itemKind).kind, itemUse));
    if (target === 'character') { let n = s, id = who; if (id === 'new') { n = addCharacter(s); const added = n.characters[n.characters.length - 1]; if (!added) return; id = added.id; setWho(id); } setS(inscribe(n, id, section, field, title, isNum ? points : null, note, gamble)); }
  };
  const label = target === 'item' ? 'Item name' : target === 'place' ? 'Place name' : target === 'character' ? 'Value' : target === 'action' ? 'What the characters attempt' : 'Title';
  const ready = target === 'item' ? owner && title.trim() && note.trim() : target === 'journal' || target === 'action' ? note.trim() : target === 'character' ? (isNum || title.trim()) : title.trim();
  return (
    <div className="space-y-3 border-t border-ink/30 pt-3">
      <p className="label">Interpret this passage as…</p>
      <div className="flex flex-wrap gap-1">{TARGETS.map(([k, v]) => <Button key={k} size="sm" variant={target === k ? 'default' : 'outline'} onClick={() => setTarget(k)}>{v}</Button>)}</div>
      {target === 'place' && <div className="flex gap-1">{(['region', 'building'] as const).map(k => <Button key={k} size="sm" variant={kind === k ? 'default' : 'outline'} onClick={() => setKind(k)}>{k === 'region' ? 'A region' : 'A building'}</Button>)}</div>}
      {target === 'item' && <div className="grid gap-2 sm:grid-cols-2"><select aria-label="Item type" className="field" value={itemKind} onChange={e => setItemKind(e.target.value as ItemKind | 'auto')}><option value="auto">From the passage</option>{Object.keys(ITEM_WORDS).map(k => <option key={k} value={k}>{k}</option>)}</select><select aria-label="Item owner" className="field" value={owner?.value ?? ''} onChange={e => setItemOwner(e.target.value)}>{!owners.length && <option value="">No character or place yet</option>}{owners.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>}
      {target === 'character' && <div className="space-y-2">
        <PersonPicker s={s} value={who} onChange={setWho} label="Character" allowNew />
        <div className="grid gap-2 sm:grid-cols-2">
          <select aria-label="Section" className="field" value={section} onChange={e => { const v = e.target.value as Section; setSection(v); setField(FIELDS[v][0] ?? 'Name'); }}>{SECTIONS.map(x => <option key={x}>{x}</option>)}</select>
          <input aria-label="Field" className="field" list="fields" value={field} onChange={e => setField(e.target.value)} /><datalist id="fields">{FIELDS[section].map(f => <option key={f} value={f} />)}</datalist>
        </div>
      </div>}
      {!(target === 'character' && isNum) && target !== 'journal' ? <input aria-label={label} className="field" placeholder={label} value={title} onChange={e => setTitle(e.target.value)} />
        : target === 'journal' ? <input aria-label="Heading" className="field" placeholder="Heading (optional)" value={title} onChange={e => setTitle(e.target.value)} />
        : <label className="label flex items-center gap-2">Points <input aria-label="Points" type="number" min={-5} max={10} className="field w-24" value={points} onChange={e => setPoints(Number(e.target.value))} /></label>}
      <textarea aria-label="Interpretation" className="field" rows={4} placeholder="Your interpretation — take artistic license." value={note} onChange={e => setNote(e.target.value)} />
      {target === 'item' && <textarea aria-label="Item function" className="field" rows={2} value={itemUse} onChange={e => setItemUse(e.target.value)} />}
      {canGamble && <fieldset className="space-y-2 border border-ink/40 p-3" aria-label="Attribute gamble">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={gambleOn} onChange={e => setGambleOn(e.target.checked)} />Roll for an attribute? You pick its strength; the Coin of Fate decides if it helps (heads) or harms (tails).</label>
        {gambleOn && <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <input aria-label="Attribute" className="field" placeholder="Attribute — any quality at all" value={attr} onChange={e => setAttr(e.target.value)} />
          <label className="label flex items-center gap-2">Stake {stake}<input aria-label="Stake" type="range" min={1} max={MAX_STAKE} value={stake} onChange={e => setStake(Number(e.target.value))} /></label>
        </div>}
      </fieldset>}
      {lastFlip && <p className="seal inline-block" aria-live="polite">{lastFlip}</p>}
      <div className="flex flex-wrap gap-2"><Button disabled={!ready} onClick={commit}>{canGamble && gambleOn ? 'Inscribe and flip' : 'Inscribe'}</Button><Button variant="ghost" className="btn-ghost" onClick={() => setVariant(v => v + 1)}>Another reading</Button></div>
    </div>
  );
}

function Sheet({ c, i, s, setS }: { c: CharacterCard; i: number; s: AmnesiacState; setS: (s: AmnesiacState) => void }) {
  const latest = (sec: Section) => { const m = new Map<string, (typeof c.entries)[number]>(); c.entries.filter(e => e.section === sec).forEach(e => m.set(e.field, e)); return [...m.values()]; };
  return (
    <article className="panel space-y-3 p-4">
      <div><h3 className="text-xl">{characterName(c, i)}</h3>
        <p className="font-display text-vermilion">HP {combatVitals(c).hp} / {combatVitals(c).max}{c.guarding ? ' · Guarded (+2 AC)' : ''}</p></div>
      <Portrait c={c} setS={setS} s={s} />
      <Inventory s={s} setS={setS} owner={{ kind: 'character', id: c.id }} />
      <section><h4 className="label border-b border-ink/30">Combat</h4>
        <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{characterStats(c, 'Combat').map(row => <div key={row.field}><dt className="label">{row.field}</dt><dd className="font-display text-lg">{row.value}</dd>{row.entry ? <p className="label text-indigo">{row.entry.citation.cite}</p> : <span className="label text-muted-foreground">Starting stat</span>}</div>)}</dl>
      </section>
      <section><h4 className="label border-b border-ink/30">Skills</h4>
        {!characterStats(c, 'Skills').length && <p className="mt-1 text-sm text-muted-foreground">No skill has been earned yet. Skills appear only through exegesis.</p>}
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">{characterStats(c, 'Skills').map(row => <div key={row.field} className="min-w-0"><div className="flex items-start justify-between gap-2"><dt>{row.field}</dt><dd className="shrink-0 font-display">{row.value}</dd></div>{row.entry && <><p className="label text-indigo">{row.entry.citation.cite}</p>{row.entry.citation.note && <p className="text-xs text-muted-foreground whitespace-pre-line">{row.entry.citation.note}</p>}</>}</div>)}</dl>
      </section>
      {SECTIONS.filter(sec => sec !== 'Combat' && sec !== 'Skills').map(sec => { const rows = sec === 'Basics' ? latest(sec) : c.entries.filter(e => e.section === sec); return rows.length ? (
        <section key={sec}><h4 className="label border-b border-ink/30">{sec}</h4>
          <dl className="mt-1 space-y-1 text-sm">{rows.map((e, k) => <div key={k}><dt className="inline font-display">{e.field}: </dt><dd className="inline">{e.points !== null ? `${e.points >= 0 ? '+' : ''}${e.points}` : e.value}</dd>
            {e.citation.note && <p className="text-xs whitespace-pre-line">{e.citation.note}</p>}</div>)}</dl></section>) : null; })}
    </article>
  );
}

/** The right third of the world view: your own full sheet, or the chosen person with a conversation under them. */
function Focus({ s, setS, id, onBack, onPage, sheet }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; id: string | null; onBack: () => void; onPage: (id: string) => void; sheet: (c: CharacterCard) => React.ReactNode }) {
  const hero = s.characters.find(c => !c.communityId);
  const c = (id && s.characters.find(x => x.id === id)) || hero;
  if (!c) return <p className="p-4 text-muted-foreground">No one stands here yet.</p>;
  if (c === hero) return <div className="space-y-3 p-4"><p className="label">You</p>{sheet(c)}</div>;
  const cap = capacitiesOf(c), mood = moodOf(c), life = lifeOf(c), g = s.world?.communities.find(x => x.id === c.communityId);
  return <div className="space-y-3 p-4">
    <Button size="sm" variant="ghost" className="btn-ghost px-0" onClick={onBack}>← Your own sheet</Button>
    <div className="grid grid-cols-[6rem_1fr] gap-3"><div className="w-24"><Figure c={{ ...c, figure: wornFigure(s, c) }} /></div>
      <div className="min-w-0"><h2 className="break-words text-2xl">{characterName(c, 0)}</h2>
        <p className="font-display text-indigo">{occupationOf(c) ?? 'Neighbour'}{g ? ` · ${g.name}` : ''}</p>
        <p className="font-display text-vermilion">HP {combatVitals(c).hp} / {combatVitals(c).max}{c.companion ? ' · walks with you' : ''}</p>
        {c.memory && <p className="mt-1 text-sm italic">Remembers: “{c.memory.text}.”</p>}
        <Button size="sm" variant="ghost" className="btn-ghost px-0" onClick={() => onPage(c.id)}>Open the full page</Button></div></div>
    <Conversation key={c.id} s={s} setS={setS} residentId={c.id} />
    {!!c.taught?.length && <div className="text-sm"><p className="label">Taught skills</p><ul>{c.taught.map(t => <li key={t.domain}><span className="font-display">{t.name}</span> <span className="label">depth {t.depth} · from {t.fromId === 'player' ? 'you' : (s.characters.find(x => x.id === t.fromId) ? characterName(s.characters.find(x => x.id === t.fromId)!, 0) : 'a neighbour')}{t.socratic ? ' · teaches others' : ''}</span><p className="text-xs text-muted-foreground">Now {applicationOf(t)}.</p></li>)}</ul></div>}
    <dl className="grid grid-cols-5 gap-1 text-center">{(Object.entries(cap) as [string, number][]).map(([k, v]) => <div key={k} className="border border-ink/30 py-1"><dt className="label">{k.slice(0, 5)}</dt><dd className="font-display">{v > 0 ? `+${v}` : v}</dd></div>)}</dl>
    <dl className="grid grid-cols-3 gap-2">{characterStats(c, 'Combat').map(row => <div key={row.field}><dt className="label">{row.field}</dt><dd className="font-display">{row.value}</dd></div>)}</dl>
    <p className="text-sm text-muted-foreground">Fed: {mood.sustenance} · Spirits: {mood.morale} · Temper: <span className={mood.temper === 'composed' ? '' : 'text-vermilion'}>{mood.temper}</span>{life.coins !== undefined ? ` · ${life.coins} coins` : ''} · trust {c.bonds?.['player'] ?? 0}</p>
    {(() => { const p = c.communityId ? pragmaticsOf(s, c.communityId) : undefined, me = p?.speakers[c.id]; if (!p || !me) return null;
      const teacher = me.teacherId && s.characters.find(x => x.id === me.teacherId), ex = p.exemplarId && p.exemplarId !== c.id && s.characters.find(x => x.id === p.exemplarId);
      return <p className="text-sm"><span className="label">Speaks</span> {me.register}{teacher ? `, learned from ${characterName(teacher, 0)} (once ${me.innate})` : ''} · <span className="text-indigo">here people win by speaking {p.norm}</span>{ex ? ` · best talker: ${characterName(ex, 0)}` : ''}</p>; })()}
    {(() => { const col = c.communityId ? colloquyOf(s, c.communityId) : undefined, me = col?.talkers[c.id]; if (!col || !me) return null;
      const heard = [...col.exchanges].reverse().find(x => x.speakerId === c.id || x.listenerId === c.id);
      const master = col.masterId && s.characters.find(x => x.id === col.masterId), teacher = me.teacherId && s.characters.find(x => x.id === me.teacherId);
      const who = (id: string) => { const x = s.characters.find(y => y.id === id); return x ? characterName(x, 0) : 'someone'; };
      return <div className="space-y-1 text-sm">
        <p><span className="label">Talk</span> fluency {Math.round(me.fluency)} · wins {me.wins}/{me.talks} · favours {me.best.replace('-', ' ')}{teacher ? `, copied from ${characterName(teacher, 0)}` : ''}{master ? ` · master talker: ${characterName(master, 0)}` : ''}</p>
        {heard && <details><summary className="label cursor-pointer">Overheard ({heard.success ? 'went well' : 'went badly'})</summary>
          <ul className="mt-1 space-y-1 italic">{heard.lines.map((l, i) => <li key={i}><span className="not-italic font-display">{who(l.by)}:</span> “{l.text}”</li>)}</ul></details>}
      </div>; })()}
    {s.world?.civic?.profiles[c.id] && <p className="text-sm text-indigo">{s.world.civic.profiles[c.id]?.exchanges.toLocaleString()} reason exchanges · {s.world.civic.profiles[c.id]?.wins.toLocaleString()} successful · {s.world.civic.profiles[c.id]?.exposed} false claims exposed</p>}
    {(() => { const w = webOf(s, c), held = w.nodes.filter(n => n.layer !== 'core').slice(0, 5);
      return <details className="text-sm"><summary className="label cursor-pointer">Web of belief · reasons like a {w.stance} (cares for coherence {Math.round(w.coherence * 100)}%)</summary>
        <ul className="mt-1 space-y-1">{held.map(n => <li key={n.id}><span className="label">{n.layer}</span> {n.claim} <span className="text-muted-foreground">— because {n.ground.text}</span></li>)}</ul></details>; })()}
  </div>;
}

function Debates({ s, onPerson, onAsk }: { s: AmnesiacState; onPerson: (id: string) => void; onAsk: (askerId: string, questionId: string) => void }) {
  const world = s.world;
  const debates = s.characters.flatMap(c => (c.questions ?? []).map(q => ({ q, c, g: world?.communities.find(x => x.id === c.communityId) })))
    .sort((a, b) => b.q.createdTick - a.q.createdTick).slice(0, 30);
  return <section className="mx-auto max-w-3xl px-6 py-10" aria-label="Matters under debate">
    <h2 className="text-3xl">Matters Under Debate</h2>
    {!debates.length && <p className="mt-2 text-sm text-muted-foreground">No one has yet raised a question. Communities form as the world grows.</p>}
    {debates.map(({ q, c, g }) => <div key={`${c.id}-${q.id}`} className="mt-4 border-l-2 border-vermilion pl-3">
      <p className="text-lg leading-snug">{q.text.replace(/^(At|Concerning) [^:]+:\s*/, '')}</p>
      <p className="label mt-1">In {g?.name ?? 'the survey'} · asked by <button className="underline" onClick={() => onPerson(c.id)}>{characterName(c, 0)}</button>, {occupationOf(c)?.toLowerCase()}</p>
      {g && <Button size="sm" variant="ghost" className="btn-ghost mt-1 px-0" onClick={() => onAsk(c.id, q.id)}>Hear the dispute</Button>}
    </div>)}
  </section>;
}
