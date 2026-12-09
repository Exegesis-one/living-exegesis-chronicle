import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Clock3, Moon, Pause, Play, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { NativeCivilization } from '@/lib/native-civilization';
import type { Folk, Stand } from '@/lib/places-of';
import { settlementOpening } from '@/lib/settlement-opening';
import { hostAdvance, hostOnSaveFailed } from '@/lib/world-host';
import { leadsFromNote, parsePlayNotes, parsePlayRapport, playNotebookKey, playRapportKey, rememberPlayNote, rememberPlayRapport, type PlayDisclosure, type PlayNote, type PlayRapport } from '@/lib/play-notebook';
import { observeScene, type PlayObservation } from '@/lib/play-observation';
import { ticksFor } from '@/lib/play-rules';
import type { ExplorationState } from '@/lib/player-navigation';
import { usePlaces, useWorldMap, type Snap } from './IsoTerrain';
import { TerritoryView } from './TerritoryView';
import { PlayConversation } from './PlayConversation';

const readNotes = (seed: number): PlayNote[] => {
  try { return parsePlayNotes(localStorage.getItem(playNotebookKey(seed))); } catch { return []; }
};
const readRapport = (seed: number): PlayRapport => {
  try { return parsePlayRapport(localStorage.getItem(playRapportKey(seed))); } catch { return {}; }
};

/** The light copy opens immediately. When its full recorded world arrives it
 * replaces only the reading source; the walker and collected notes stay put. */
export function PlayShell({ seed, world, stands, folk, onLeave, onNeedFull }: {
  seed: number; world: NativeCivilization; stands: Stand[]; folk: Folk[]; onLeave: () => void; /** Asks the page to fetch the complete record; only resting and sleeping need it. */ onNeedFull?: () => void;
}) {
  const [current, setCurrent] = useState(world);
  useEffect(() => { if (!world.lite) setCurrent(old => !old.lite && old.ticks > world.ticks ? old : world); }, [world]);
  const map = useWorldMap(seed, current.lite ? undefined : current);
  const spot = useMemo(() => map ? settlementOpening(map, current) : null, [map, current]);
  if (!map || !spot) return <div className="play-loading" role="status">Gathering the ground…</div>;
  return <PlayGame seed={seed} world={current} initialStands={stands} initialFolk={folk} map={map} tx={spot.tx} ty={spot.ty} onWorld={setCurrent} onLeave={onLeave} {...(onNeedFull ? { onNeedFull } : {})} />;
}

function PlayGame({ seed, world, initialStands, initialFolk, map, tx, ty, onWorld, onLeave, onNeedFull }: {
  seed: number; world: NativeCivilization; initialStands: Stand[]; initialFolk: Folk[]; map: Snap;
  tx: number; ty: number; onWorld: (world: NativeCivilization) => void; onLeave: () => void; onNeedFull?: () => void;
}) {
  const places = usePlaces(map, world.lite ? undefined : world, world.ticks);
  const stands = world.lite ? initialStands : places.stands, folk = world.lite ? initialFolk : places.folk;
  const exploration = useRef<ExplorationState | null>(null);
  const [paused, setPaused] = useState(false), [pane, setPane] = useState<'menu' | 'notebook'>('menu');
  const [met, setMet] = useState<string | null>(null), [inquiry, setInquiry] = useState<{ personId: string; eventId: string } | null>(null);
  const [inspected, setInspected] = useState<PlayObservation | null>(null), [notice, setNotice] = useState('');
  const [notes, setNotes] = useState<PlayNote[]>([]), loaded = useRef<number | null>(null);
  const [rapport, setRapport] = useState<PlayRapport>({}), loadedRapport = useRef<number | null>(null), rapportRef = useRef<PlayRapport>({});
  const [busy, setBusy] = useState<'rest' | 'sleep' | null>(null), [message, setMessage] = useState(''), [saveError, setSaveError] = useState('');
  const person = met ? world.people.find(p => p.id === met && p.diedAt === undefined) : undefined;
  const activity = busy ?? (paused ? 'pause' : person || inspected || notice ? 'talk' : 'walk');

  useEffect(() => {
    loaded.current = seed; setNotes(readNotes(seed));
    const saved = readRapport(seed); loadedRapport.current = seed; rapportRef.current = saved; setRapport(saved);
  }, [seed]);
  useEffect(() => hostOnSaveFailed(() => setSaveError('The new history could not be saved. Your previous history is unchanged.')), []);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || busy) return;
      if (met) { setMet(null); setInquiry(null); return; }
      if (inspected || notice) { setInspected(null); setNotice(''); return; }
      setPaused(old => !old); setPane('menu');
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [busy, met, inspected, notice]);

  const onNote = useCallback((note: PlayNote) => {
    setNotes(old => {
      const base = loaded.current === seed ? old : readNotes(seed);
      const next = rememberPlayNote(base, note); loaded.current = seed;
      try { localStorage.setItem(playNotebookKey(seed), JSON.stringify(next)); } catch { /* this session still retains it */ }
      return next;
    });
  }, [seed]);

  const onRapport = useCallback((personId: string, topicId: string, level: PlayDisclosure) => {
    const base = loadedRapport.current === seed ? rapportRef.current : readRapport(seed);
    const next = rememberPlayRapport(base, personId, topicId, level);
    loadedRapport.current = seed; rapportRef.current = next; setRapport(next);
    try { localStorage.setItem(playRapportKey(seed), JSON.stringify(next)); }
    catch { setSaveError('The conversation impression could not be saved. It will last only for this session.'); }
  }, [seed]);

  const onObject = useCallback((id: string) => {
    const observed = observeScene(world, stands, id);
    if (!observed) { setNotice('Nothing here carries a recorded name, maker or use.'); return; }
    setInspected(observed);
    onNote({ id: `object:${observed.id}:${observed.tick}`, kind: 'object', subjectId: observed.id,
      title: observed.title, text: observed.text, tick: observed.tick, sourceIds: observed.sourceIds });
  }, [world, stands, onNote]);

  const [pending, setPending] = useState<'rest' | 'sleep' | null>(null);
  // The complete record is large, so it is fetched only when the player first rests or sleeps; the pass then runs by itself once it has arrived.
  const passTime = async (kind: 'rest' | 'sleep') => {
    if (busy) return;
    if (world.lite) { setPending(kind); onNeedFull?.(); return; }
    setBusy(kind); setMessage(''); setSaveError('');
    try {
      const ticks = ticksFor(kind), out = await hostAdvance(ticks);
      if (!out) throw new Error('advance');
      onWorld(out.world); setMessage(`${kind === 'rest' ? 'Rested' : 'Slept'} through ${ticks} ticks. The world is now at tick ${out.world.ticks}.`);
      if (!out.saved) setSaveError('The new history could not be saved. Your previous history is unchanged.');
    } catch { setSaveError('The world could not advance. Your previous history is unchanged.'); }
    finally { setBusy(null); }
  };

  useEffect(() => { if (pending && !world.lite && !busy) { const k = pending; setPending(null); void passTime(k); } }); // eslint-disable-line react-hooks/exhaustive-deps

  const closeInformation = () => { setMet(null); setInquiry(null); setInspected(null); setNotice(''); };
  return <main className="fixed inset-0 h-svh w-full overflow-hidden bg-background" data-play-screen data-play-activity={activity}>
    <TerritoryView full seed={seed} map={map} world={world} tx={tx} ty={ty} stands={stands} folk={folk}
      onPerson={id => { setInspected(null); setNotice(''); setInquiry(null); setMet(id); }} onInquire={onObject}
      exploration={exploration} paused={paused || !!busy} walkFirst onWalk={closeInformation} onBack={() => {}} />
    {world.lite && pending && <p role="status" className="play-record-loading">Gathering the world’s recorded histories…</p>}
    <button type="button" aria-label="Pause" className="play-pause-button" disabled={!!busy}
      onClick={() => { closeInformation(); setPaused(true); setPane('menu'); }}><Pause /> Pause</button>

    {person && !paused && <PlayConversation key={`${person.id}:${inquiry?.eventId ?? ''}`} world={world} person={person}
      initialTarget={inquiry?.personId === person.id ? inquiry.eventId : undefined} rapport={rapport[person.id]}
      told={notes.filter(n => n.speakerId === person.id).flatMap(n => n.sourceIds.filter(x => x.startsWith('unit:')))} lastSpoke={notes.filter(n => n.speakerId === person.id).reduce<number | undefined>((a, n) => a === undefined || n.tick > a ? n.tick : a, undefined)}
      onClose={closeInformation} onNote={onNote} onRapport={onRapport} />}
    {inspected && !paused && <section role="dialog" aria-modal="true" aria-label={inspected.title} className="play-encounter">
      <header className="play-encounter-heading"><h2>{inspected.title}</h2><Button variant="ghost" size="icon" aria-label="Close inspection" onClick={() => setInspected(null)}><X /></Button></header>
      <p className="play-speech">{inspected.text}</p><p className="play-note-status">Recorded at tick {inspected.tick}. Kept in your notebook.</p>
          </section>}
    {notice && !paused && <section role="status" className="play-encounter"><p>{notice}</p></section>}

    {paused && <div role="dialog" aria-modal="true" aria-label={pane === 'menu' ? 'Paused' : 'Notebook'} className="play-pause-shade">
      <section className="play-pause-folio">
        {pane === 'menu' ? <>
          <p className="play-eyebrow">The world waits</p><h1>Paused</h1>
          <div className="play-menu-actions">
            <Button disabled={!!busy} onClick={() => setPaused(false)}><Play /> Resume</Button>
            <Button variant="outline" disabled={!!busy} onClick={() => setPane('notebook')}><BookOpen /> Notebook ({notes.length})</Button>
            <Button variant="outline" disabled={!!busy || !!pending} onClick={() => void passTime('rest')}><Clock3 /> {busy === 'rest' ? 'Resting…' : 'Rest · 24 ticks'}</Button>
            <Button variant="outline" disabled={!!busy || !!pending} onClick={() => void passTime('sleep')}><Moon /> {busy === 'sleep' ? 'Sleeping…' : 'Sleep · 100 ticks'}</Button>
          </div>
          {world.lite && pending && <p className="play-menu-note">Gathering the recorded world; {pending === 'rest' ? 'resting' : 'sleeping'} begins when it arrives.</p>}
          <p className="play-menu-note">Walking, talking and waiting here do not advance the world.</p>
          {message && <p role="status" className="play-time-message">{message}</p>}
          {saveError && <p role="alert" className="text-vermilion">{saveError}</p>}
          <Button variant="ghost" disabled={!!busy} onClick={onLeave}>Leave to world archive</Button>
        </> : <>
          <div className="play-notebook-heading"><div><p className="play-eyebrow">Only what you have met</p><h1>Notebook</h1></div><span>{notes.length}</span></div>
          {notes.length ? <ol className="play-notebook-list">{notes.slice().reverse().map(note => <li key={note.id}>
            <h2>{note.title}</h2><p>{note.text}</p><span>{note.kind === 'person' ? 'Heard' : 'Inspected'} · tick {note.tick}</span>
            {leadsFromNote(world, note).length > 0 && <div className="play-note-leads" aria-label="People to ask">
              <span>Follow this account</span>
              {leadsFromNote(world, note).map(lead => <Button key={lead.id} variant="link" className="h-auto whitespace-normal px-0 text-left"
                onClick={() => { setPaused(false); setPane('menu'); setMet(lead.targetId); setInquiry({ personId: lead.targetId, eventId: lead.eventId }); }}>
                <ArrowUpRight /> {lead.question}
              </Button>)}
            </div>}
          </li>)}</ol> : <p className="play-empty-notebook">Nothing yet. Speak to someone or inspect an object in the world.</p>}
          <Button variant="outline" onClick={() => setPane('menu')}>Back to pause menu</Button>
        </>}
      </section>
    </div>}
  </main>;
}
