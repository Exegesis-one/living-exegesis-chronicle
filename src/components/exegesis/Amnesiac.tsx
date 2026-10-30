import { LineageNotes } from './LineageNotes';
import { applicationOf } from '@/lib/instruction';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AMNESIAC_SAVE_KEY, SECTIONS, awaken, awakeningDraft, characterName, characterStats, surveyCellAt, advanceLivingAtlas, type AmnesiacState, type CharacterCard, type Section } from '@/lib/amnesiac';
import { codexCitation } from '@/lib/codex';
import { Conflict } from './Conflict';
import { DisputeFolio } from './DisputeFolio';
import { Encounter, type EncounterTarget } from './Encounter';
import { PersonWiki } from './PersonWiki';
import { BiomorphicCanvas } from './BiomorphicCanvas';
import { capacitiesOf } from '@/lib/niche';
import { pragmaticsOf } from '@/lib/pragmatics';
import { colloquyOf } from '@/lib/colloquy';
import { webOf } from '@/lib/belief-web';
import { lifeOf, moodOf } from '@/lib/livelihood';
import { wornFigure } from '@/lib/upbringing';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Figure, Portrait } from './Portrait';
import { AtlasSurface, Survey } from './SurveyAtlas';
import { NaturalHistory } from './NaturalHistory';
import { Chronicle } from './Chronicle';
import { Directory, PersonPage, occupationOf } from './People';
import { FieldNotes } from './FieldNotes';
import type { SettlementInquiry } from '@/lib/settlement-inquiries';
import { combatVitals } from '@/lib/conflict';
import { Inventory } from './Inventory';
import { seedResidentItems } from '@/lib/resident-items';
import { generationText, characterReading, retainReading } from '@/lib/recursive-reading';
import { ManuscriptReadingContext } from './TextFolio';
import { compressBook, encodeBook, prepareBook } from '@/lib/book-save';

type Surface = 'world' | 'debates' | 'chronicle' | 'people' | 'nature';
type Drawer = 'conflict' | null;
const SURFACES: [Surface, string][] = [['world', 'The World'], ['debates', 'Matters Under Debate'], ['chronicle', 'Chronicle'], ['people', 'People'], ['nature', 'Natural History']];

export function Amnesiac({ initial, onExit }: { initial: AmnesiacState; onExit: () => void }) {
  const [s, setS] = useState(() => seedResidentItems(prepareBook(initial)));
  const [surface, setSurface] = useState<Surface>('world');
  const [focus, setFocus] = useState<string | null>(null);
  const [lead, setLead] = useState<SettlementInquiry | null>(null);
  const [person, setPerson] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<Drawer>(null);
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
  const followLead = (inquiry: SettlementInquiry) => { setLead(inquiry); setFocus(inquiry.residentId); setSurface('world'); };
  const sheet = (c: CharacterCard) => <Sheet c={c} i={s.characters.indexOf(c)} s={s} setS={setS} />;

  if (s.awakening) return <Awakening s={s} setS={setS} onExit={onExit} />;
  return (
    <ManuscriptReadingContext.Provider value={(id, reading) => setS(current => !current.world ? current : { ...current, world: { ...current.world, communities: current.world.communities.map(g => g.id === id ? retainReading(g, reading) : g) } })}><div className="min-h-screen">
      <header className="sticky top-0 z-20 flex min-h-[4.5rem] flex-wrap items-center justify-between gap-3 border-b-2 border-ink bg-paper px-4 py-2">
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
        <AtlasSurface s={s} onPerson={id => { setLead(null); setFocus(id); }} onSurvey={(x, y) => setS(surveyCellAt(s, x, y))} className="h-[60dvh] lg:h-[calc(100dvh-4.5rem)]" />
        <aside className="min-w-0 border-l-2 border-ink lg:h-[calc(100dvh-4.5rem)] lg:overflow-y-auto" aria-label="Character"><Focus s={s} setS={setS} id={focus} initialQuestion={lead?.residentId === focus ? lead.question : undefined} onBack={() => { setLead(null); setFocus(null); }} onPage={openPerson} onLead={followLead} onSource={(id, question) => { const c = s.characters.find(x => x.id === id); if (c?.communityId) followLead({ id: `source:${id}`, kind: 'Missing origins', question, detail: '', residentId: id, communityId: c.communityId, weight: 0 }); }} sheet={sheet} /></aside>
      </div>}
      {surface === 'debates' && <Debates s={s} onPerson={openPerson} onAsk={onAsk} />}
      {surface === 'chronicle' && <Chronicle s={s} />}
      {surface === 'nature' && <><NaturalHistory s={s} /><BiomorphicCanvas s={s} /></>}
      {surface === 'people' && (person ? <PersonPage s={s} setS={setS} id={person} onBack={() => setPerson(null)} renderSheet={sheet} onAsk={onAsk} onOpen={setPerson} onVisit={setEncounter} /> : <Directory s={s} onOpen={setPerson} />)}
      {encounter && <Encounter s={s} setS={setS} target={encounter} onClose={() => setEncounter(null)} />}
      <Toaster />
      {dispute && <DisputeFolio s={s} setS={setS} askerId={dispute.askerId} questionId={dispute.questionId} onClose={() => setDispute(null)} />}

      <Dialog open={!!drawer} onOpenChange={o => { if (!o) setDrawer(null); }}>
        <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto bg-paper">
          <DialogTitle className="font-display text-2xl">Conflict Folio</DialogTitle>
          <DialogDescription className="sr-only">A struggle recorded in the survey.</DialogDescription>
          <Conflict s={s} setS={setS} />
        </DialogContent>
      </Dialog>
    </div></ManuscriptReadingContext.Provider>
  );
}

/** The opening screen of a new book: three places charted, one generated protagonist to accept or rename. */
function Awakening({ s, setS, onExit }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; onExit: () => void }) {
  const hero = s.characters[0];
  const text = generationText(hero ? characterReading(s, hero) : undefined, '');
  const [variant, setVariant] = useState(0);
  const draft = awakeningDraft(text, variant, s);
  const [name, setName] = useState(draft.name), [note, setNote] = useState(draft.note), [memory, setMemory] = useState(draft.memory);
  useEffect(() => { const d = awakeningDraft(text, variant, s); setName(d.name); setNote(d.note); setMemory(d.memory); }, [text, variant, s]);
  return <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
    <p className="label">A new book · Chapter 1</p><h1 className="text-4xl">You wake on a surveyed shore</h1>
    <div className="h-64 overflow-hidden border border-ink/40"><Survey s={s} onPick={() => undefined} annotate={false} fit /></div>
    <div className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
      <blockquote className="border-l-2 border-indigo pl-3 text-lg italic text-indigo">{text && text !== s.current?.text ? `“${text}”` : 'The words are still being read through your people’s books.'}<footer className="label mt-1 not-italic">As your community tells it · {codexCitation(s, s.current?.cite ?? '')}</footer></blockquote>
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

function Sheet({ c, i, s, setS }: { c: CharacterCard; i: number; s: AmnesiacState; setS: (s: AmnesiacState) => void }) {
  const latest = (sec: Section) => { const m = new Map<string, (typeof c.entries)[number]>(); c.entries.filter(e => e.section === sec).forEach(e => m.set(e.field, e)); return [...m.values()]; };
  return (
    <article className="panel space-y-3 p-4">
      <div><h3 className="text-xl">{characterName(c, i)}</h3>
        <p className="font-display text-vermilion">HP {combatVitals(c).hp} / {combatVitals(c).max}{c.guarding ? ' · Guarded (+2 AC)' : ''}</p></div>
      <Portrait c={c} setS={setS} s={s} />
      <LineageNotes s={s} c={c} />
      <Inventory s={s} setS={setS} owner={{ kind: 'character', id: c.id }} />
      <section><h4 className="label border-b border-ink/30">Combat</h4>
        <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{characterStats(c, 'Combat').map(row => <div key={row.field}><dt className="label">{row.field}</dt><dd className="font-display text-lg">{row.value}</dd>{row.entry ? <p className="label text-indigo">{codexCitation(s, row.entry.citation, c.communityId)}</p> : <span className="label text-muted-foreground">Starting stat</span>}</div>)}</dl>
      </section>
      <section><h4 className="label border-b border-ink/30">Skills</h4>
        {!characterStats(c, 'Skills').length && <p className="mt-1 text-sm text-muted-foreground">No skill has been earned yet. Skills appear only through exegesis.</p>}
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">{characterStats(c, 'Skills').map(row => <div key={row.field} className="min-w-0"><div className="flex items-start justify-between gap-2"><dt>{row.field}</dt><dd className="shrink-0 font-display">{row.value}</dd></div>{row.entry && <><p className="label text-indigo">{codexCitation(s, row.entry.citation, c.communityId)}</p>{row.entry.citation.note && <p className="text-xs text-muted-foreground whitespace-pre-line">{row.entry.citation.note}</p>}</>}</div>)}</dl>
      </section>
      {SECTIONS.filter(sec => sec !== 'Combat' && sec !== 'Skills').map(sec => { const rows = sec === 'Basics' ? latest(sec) : c.entries.filter(e => e.section === sec); return rows.length ? (
        <section key={sec}><h4 className="label border-b border-ink/30">{sec}</h4>
          <dl className="mt-1 space-y-1 text-sm">{rows.map((e, k) => <div key={k}><dt className="inline font-display">{e.field}: </dt><dd className="inline">{e.points !== null ? `${e.points >= 0 ? '+' : ''}${e.points}` : e.value}</dd>
            {e.citation.note && <p className="text-xs whitespace-pre-line">{e.citation.note}</p>}</div>)}</dl></section>) : null; })}
    </article>
  );
}

/** The right third of the world view: your own full sheet, or the chosen person with a conversation under them. */
function Focus({ s, setS, id, initialQuestion, onBack, onPage, onLead, onSource, sheet }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; id: string | null; initialQuestion?: string | undefined; onBack: () => void; onPage: (id: string) => void; onLead: (lead: SettlementInquiry) => void; onSource: (id: string, question: string) => void; sheet: (c: CharacterCard) => React.ReactNode }) {
  const hero = s.characters.find(c => !c.communityId);
  const c = (id && s.characters.find(x => x.id === id)) || hero;
  if (!c) return <p className="p-4 text-muted-foreground">No one stands here yet.</p>;
  if (c === hero) return <div className="space-y-6 p-4"><FieldNotes s={s} setS={setS} onFollow={onLead} /><p className="label">You</p><PersonWiki s={s} setS={setS} c={c} onPerson={onPage} />{sheet(c)}</div>;
  const cap = capacitiesOf(c), mood = moodOf(c), life = lifeOf(c), g = s.world?.communities.find(x => x.id === c.communityId);
  return <div className="space-y-3 p-4">
    <Button size="sm" variant="ghost" className="btn-ghost px-0" onClick={onBack}>← Your own sheet</Button>
    <div className="grid grid-cols-[6rem_1fr] gap-3"><div className="w-24"><Figure c={{ ...c, figure: wornFigure(s, c) }} /></div>
      <div className="min-w-0"><h2 className="break-words text-2xl">{characterName(c, 0)}</h2>
        <p className="font-display text-indigo">{occupationOf(c) ?? 'Neighbour'}{g ? ` · ${g.name}` : ''}</p>
        <p className="font-display text-vermilion">HP {combatVitals(c).hp} / {combatVitals(c).max}{c.companion ? ' · walks with you' : ''}</p>
        {c.memory && <p className="mt-1 text-sm italic">Remembers: “{c.memory.text}.”</p>}
        <Button size="sm" variant="ghost" className="btn-ghost px-0" onClick={() => onPage(c.id)}>Open the full page</Button></div></div>
    <PersonWiki s={s} setS={setS} c={c} onPerson={onPage} />
    <LineageNotes s={s} c={c} />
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
