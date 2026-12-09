import { ArrowLeft, BookOpen, GitBranch, Save, Activity, StepForward, RotateCw } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import type { NativeCivilization, NativePerson, NativeStory } from '@/lib/native-civilization';
import { nativeAside } from '@/lib/native-voice';
import { basinsOf, PULL_WORDS, type Lean } from '@/lib/native-basins';
import { deedAccounts } from '@/lib/native-deed-testimony';
import { etiologyPhrase, nativeAccount, nativeConcepts, nativeOntology, personConcepts, positPhrase } from '@/lib/native-civilization';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { ConsultationTelemetry } from './ConsultationTelemetry';
import { NativeNaturalHistory } from './NativeNaturalHistory';
import { Testimony } from './Testimony';
import { refOfAccount } from '@/lib/native-inquiry';
import { WorldCanvas } from './WorldCanvas';
import { IsoTerrain, useWorldMap } from './IsoTerrain';
import { hostAdvance, hostHolds, hostInit, hostOnSaveFailed } from '@/lib/world-host';
import { eldestOf, looksOf, lookAt } from '@/lib/native-appearance';
import { JourneyPanel } from './JourneyPanel';
import { loadWorldManifest, type WorldManifest } from '@/lib/static-worlds';
import { ScholarNotebook } from './ScholarNotebook';
import { familiesOf } from '@/lib/native-families';
import { PersonHistory } from './PersonHistory';
import { openingOf } from '@/lib/native-opening';
import { combineMaterials, injectArtifact } from '@/lib/crafting-engine';
import { settlementTensions, tensionWord } from '@/lib/settlement-tension';
import { saveNativeWorld } from '@/lib/native-storage';
import { WorldCustoms } from './WorldCustoms';
/** What the player is shown under a native line. Off by default: the person speaks, the player works out the rest (docs/testimony-design.md). */
const SHOW_GLOSS = { interlinear: false, english: false };
import { deriveGlossProfile, glossText, glossForm as rawGlossForm, glossToken } from '@/lib/native-gloss';
import type { ExplorationState } from '@/lib/player-navigation';

const TIER: Record<number, string> = { 100: 'Tier 100 · Planetary substrate', 80: 'Tier 80 · Biological ground', 60: 'Tier 60 · Social practice', 30: 'Tier 30 · Folk account' };
const channelName = (raw: string) => /[ʘǀǃǁ]/.test(raw) ? 'Click sequence' : raw.includes('@') ? 'Gesture sequence' : 'Voiced sequence';

/** A link is drawn as a button, and a button swallows the spaces at its ends; keep them outside so sentences do not run together. */
const edge = (t: string): [string, string, string] => { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(t); return [m?.[1] ?? '', m?.[2] ?? t, m?.[3] ?? '']; };

export function NativeWorld({ initial, onReplay, onNewWorld, onOpenSeed }: { initial: NativeCivilization; onReplay?: () => void; onNewWorld?: () => void; onOpenSeed?: (seed: number) => void }) {
  const [baked, setBaked] = useState<WorldManifest['seeds']>([]);
  useEffect(() => { let live = true; loadWorldManifest().then(m => { if (live && m) setBaked(m.seeds.slice().sort((a, b) => a.seed - b.seed)); }); return () => { live = false; }; }, []);
  const [world, setWorld] = useState(initial), [personId, setPersonId] = useState(eldestOf(initial)?.id ?? initial.people[0]?.id ?? '');
  const exploration = useRef<ExplorationState | null>(null);
  useEffect(() => hostOnSaveFailed(() => setSaveError('The new history could not be saved. Your previous history is unchanged.')), []);
  const [telemetry, setTelemetry] = useState(false), [advancing, setAdvancing] = useState(false);
  const worldMap = useWorldMap(initial.descent.seed, initial), [terrain, setTerrain] = useState(true), [oldAtlas, setOldAtlas] = useState(false);
  const looks = useMemo(() => worldMap ? looksOf(world, worldMap as unknown as { w: number; temp: number[]; sites: { id: string; tx: number; ty: number }[] }) : undefined, [world, worldMap]), appOf = (p: NativePerson) => looks ? lookAt(p, looks.get(p.id), Math.min(world.ticks, p.diedAt ?? world.ticks)) : undefined;
  const [tab, setTab] = useState('world');
  const naturalHistory = tab === 'nature', directory = tab === 'people', notebook = tab === 'notebook';
  const setNaturalHistory = (v: boolean) => { if (v) setTab('nature'); };
  const setDirectory = (v: boolean) => { if (v) setTab('people'); };
  const setNotebook = (v: boolean | ((old: boolean) => boolean)) => setTab((typeof v === 'function' ? v(notebook) : v) ? 'notebook' : 'world');
  const inquire = (id: string) => { setTab('world'); setRecordId(''); setAside({ id, n: 0 }); };
  // The world lives in one background worker (world-host.ts): advancing grows and saves it there and returns it in small pieces, so the controls keep answering.
  // A world the worker does not hold yet (one just generated on this page) crosses to it once.
  const advance = async () => {
    if (advancing || saving) return;
    setAdvancing(true);
    try {
      if (!hostHolds(world) && !(await hostInit(world))) throw new Error('init');
      const out = await hostAdvance(); if (!out) throw new Error('advance');
      setWorld(out.world); setSaveError(out.saved ? '' : 'The new history could not be saved. Your previous history is unchanged.');
    } catch { setSaveError('The world could not advance. Your previous history is unchanged.'); }
    setAdvancing(false);
  };
  const profile = useMemo(() => world.glossProfile ?? deriveGlossProfile(world.descent), [world]);
  const graph = useMemo(() => nativeOntology(world), [world]);
  const g_ = (text: string) => glossText(text, profile);
  const glossForm = (units: readonly string[]) => rawGlossForm(units, profile);
  const [storyId, setStoryId] = useState(''), [recordId, setRecordId] = useState(''), [saving, setSaving] = useState(false), [saveError, setSaveError] = useState('');
  const person = world.people.find(p => p.id === personId), story = person?.stories.find(s => s.id === storyId) ?? person?.stories.filter(s => s.kind === 'witnessed').at(-1);
  const [stage, setStage] = useState(0), [telling, setTelling] = useState(0), [memoryPage, setMemoryPage] = useState(0), [aside, setAside] = useState<{ id: string; n: number; from?: string } | null>(null);
  const reply = useMemo(() => person && aside ? nativeAside(world, person, aside.id, aside.n, aside.from) : null, [world, person, aside]);
  const opening = useMemo(() => person ? openingOf(world, person, telling) : null, [world, person, telling]);
  const deedTales = useMemo(() => person ? deedAccounts(world, person) : [], [world, person]);
  const account = useMemo(() => person && story ? nativeAccount(world, person, story, telling) : null, [world, person, story, telling]);
  const record = world.records.find(n => n.id === recordId) ?? world.descent.records.find(n => n.id === recordId);
  const episode = world.episodes.find(e => e.id === recordId);
  const remembered = person?.stories.filter(s => s.episodeId === recordId) ?? [];
  const peopleAt = (id: string) => world.people.filter(p => p.siteId === id && p.diedAt === undefined);
  const inspectStory = (s: NativeStory) => { setTab('world'); setAside(null); setStoryId(s.id); setRecordId(''); setNotebook(false); setTelling(0); };
  const remember = async () => {
    if (!person || !story || !account || saving || advancing) return;
    const next = { ...world, notebook: world.notebook.some(n => n.personId === person.id && n.storyId === story.id && (n.telling ?? 0) === telling) ? world.notebook : [...world.notebook, { personId: person.id, storyId: story.id, telling, text: account.text }] };
    setSaving(true);
    try { await saveNativeWorld(next); setWorld(next); setSaveError(''); } catch { setSaveError('The account could not be saved. Please try again.'); } finally { setSaving(false); }
  };
  const nameOf = (id: string) => world.people.find(p => p.id === id)?.name ?? world.descent.lexicon.find(l => l.referent === id)?.form.units.join(' ') ?? id;
  const positHit = world.people.flatMap(h => (h.posits ?? []).map(x => ({ h, x }))).find(({ x }) => x.id === recordId);
  const etioHit = world.people.flatMap(h => (h.etiologies ?? []).map(x => ({ h, x }))).find(({ x }) => x.id === recordId);
  const goPerson = (id: string) => { setTab('world'); setStage(0); setAside(null); setPersonId(id); setStoryId(''); setRecordId(''); setTelling(0); setMemoryPage(0); };
  const concepts = useMemo(() => nativeConcepts(world), [world]);
  const held = useMemo(() => person ? personConcepts(world, person) : [], [world, person]);
  const basins: Record<string, Lean[]> = useMemo(() => basinsOf(world), [world.ticks, world.people.length]), leans: [string, Lean[]][] = Object.entries(basins);
  const [conceptFilter, setConceptFilter] = useState(''), [journey, setJourney] = useState(false);
  const [picked, setPicked] = useState<string[]>([]), [crafted, setCrafted] = useState('');
  const craftable = person ? [...concepts.values()].filter(c => ['organism', 'remains', 'ground', 'tool'].includes(c.kind) && c.siteIds.includes(person.siteId)).slice(0, 18) : [];
  const combo = picked.length >= 2 ? combineMaterials(world, picked) : null;
  const conceptHit = concepts.get(recordId);
  const semanticNode = graph.nodes[recordId];
  const token = semanticNode ? glossToken(world.descent, semanticNode, graph, profile) : null;
  const chains = graph.edges.filter(e => e.personId === person?.id && e.conceptId === recordId);
  const storiesOn = (p: typeof person, id: string) => p ? p.stories.filter(s => (s.referent ?? world.episodes.find(e => e.id === s.episodeId)?.referent) === id) : [];
  // Where this person actually met the thing: their earliest recorded story on it, never a fixed phrase.
  const livedContext = (p: NonNullable<typeof person>, id: string) => {
    const first = storiesOn(p, id)[0], e = first && world.episodes.find(x => x.id === first.episodeId);
    const form = glossForm(p.known[id]?.form ?? []);
    if (!first || !e) return `${p.name} holds it as ${form}.`;
    const site = world.sites.find(x => x.id === (e.visitSiteId ?? world.people.find(q => q.id === e.actor)?.siteId))?.name;
    const at = site ? ` at ${site}` : '', game = world.practices.find(g => g.id === e.gameId);
    if (first.kind === 'received') return `${p.name} holds it as ${form}, received from ${world.people.find(q => q.id === first.fromId)?.name ?? 'another'}${at}.`;
    const partner = world.people.find(q => q.id === (e.actor === p.id ? e.listener : e.actor))?.name;
    return `${p.name} holds it as ${form}, known from working ${game ? glossForm(game.sequence) : 'it'}${partner ? ` beside ${partner}` : ''}${at}.`;
  };
  const shown = held.filter(id => !conceptFilter || concepts.get(id)?.kind === conceptFilter);
  return <main className="genesis-page native-world" aria-label="Native living world">
    <header className="native-topbar"><h1>EXEGESIS</h1>
      <Tabs value={tab} onValueChange={setTab}><TabsList aria-label="World views" className="native-tabs">{([['world', 'World'], ['people', 'People'], ['nature', 'Natural History'], ['memories', 'Memories'], ['mind', 'Known things'], ['customs', 'Custom'], ['journey', 'Journey'], ['craft', 'Craft'], ['notebook', 'Notebook'], ['settings', 'World controls']] as const).map(([id, label]) => <TabsTrigger key={id} value={id}>{label}</TabsTrigger>)}</TabsList></Tabs>
    </header>
    {tab === 'settings' && <section className="native-tab-panel" aria-label="World controls"><div className="flex flex-wrap gap-2">{onReplay && <Button variant="ghost" disabled={advancing} onClick={onReplay}>Replay descent</Button>}{onNewWorld && <Button variant="ghost" disabled={advancing} onClick={onNewWorld}>New world</Button>}{onOpenSeed && baked.length > 0 && <select aria-label="Open a baked world" className="border border-border bg-background px-2 py-1 text-sm" disabled={advancing} value={baked.some(b => b.seed === world.descent.seed) ? world.descent.seed : ''} onChange={e => { const n = Number(e.target.value); if (Number.isInteger(n) && n !== world.descent.seed) onOpenSeed(n); }}><option value="" disabled>Baked worlds</option>{baked.map(b => <option key={b.seed} value={b.seed}>{`World ${b.seed} · ${b.people} people`}</option>)}</select>}<Button variant="outline" disabled={advancing || saving} onClick={advance}><StepForward size={16} />{advancing ? 'Advancing…' : '100 ticks'}</Button><Button variant="ghost" onClick={() => setTelemetry(true)}><Activity size={16} />Consultation</Button></div></section>}
    <ConsultationTelemetry world={world} open={telemetry} onOpenChange={setTelemetry} nameOf={id => g_(nameOf(id))} />
    {saveError && <p role="alert" className="text-vermilion">{saveError}</p>}
    {<div className={tab === 'world' ? 'native-layout native-focus' : 'native-layout native-panel-layout'}>
      {tab === 'world' && <section aria-label="Terrain" className="native-terrain">{worldMap ? <IsoTerrain map={worldMap} world={world} personId={personId} onPerson={goPerson} onInquire={inquire} exploration={exploration} compact /> : <WorldCanvas seed={world.descent.seed} frames={[]} index={0} paused={false} speed={1} world={world} prologue={false} onPrologueDone={() => {}} resetKey={0} settled interact={{ personId, label: g_, onPerson: goPerson, onRecord: inquire, groundOf: siteId => [...concepts.values()].find(c => c.kind === 'ground' && c.siteIds.includes(siteId))?.id }} />}</section>}
      {tab === 'journey' && person && worldMap && <JourneyPanel key={person.id} world={world} person={person} label={g_} map={worldMap as never} />}
      {tab === 'customs' && leans.some(([, l]) => l.length) && <details aria-label="What pulls at each place" className="mt-2"><summary>What pulls at each place</summary><ul>{world.sites.filter(x => leans.some(([id, l]) => id === x.id && l.length)).map(x => <li key={x.id}>{g_(x.name)}: {(basins[x.id] ?? []).slice(0, 2).map(l => PULL_WORDS[l.pull]).join(', ')}</li>)}</ul></details>}
      {tab === 'customs' && <WorldCustoms world={world} g_={g_} />}
      {tab === 'craft' && <section aria-label="Inhabited atlas" className="native-atlas">{(!worldMap || !terrain || oldAtlas) && <WorldCanvas seed={world.descent.seed} frames={[]} index={0} paused={false} speed={1} world={world} prologue={false} onPrologueDone={() => {}} resetKey={0} settled interact={{ personId, label: g_, onPerson: id => { setNaturalHistory(false); setDirectory(false); setPersonId(id); setStoryId(''); setRecordId(''); setNotebook(false); }, onRecord: id => { setRecordId(id); setNotebook(false); }, groundOf: siteId => [...concepts.values()].find(c => c.kind === 'ground' && c.siteIds.includes(siteId))?.id }} />}{(!worldMap || !terrain || oldAtlas) && <div className="native-residents">{world.sites.map(site => <div key={site.id}><h2>{g_(site.name)}</h2><div className="flex flex-wrap gap-2">{peopleAt(site.id).map(p => <Button variant={p.id === personId ? 'default' : 'outline'} key={p.id} onClick={() => { setPersonId(p.id); setStoryId(''); setRecordId(''); setNotebook(false); }}>{g_(p.name)}</Button>)}</div></div>)}</div>}
        {person && <div className="native-craft" aria-label="Craft"><h2>Shape with {g_(person.name)}</h2>
          <p className="native-subtitle">Choose two or three things at {g_(world.sites.find(x => x.id === person.siteId)?.name ?? '')}.</p>
          <div className="flex flex-wrap gap-2">{craftable.map(c => <Button key={c.id} disabled={advancing} size="sm" variant={picked.includes(c.id) ? 'default' : 'outline'} onClick={() => { setCrafted(''); setPicked(p => p.includes(c.id) ? p.filter(x => x !== c.id) : p.length < 3 ? [...p, c.id] : p); }}>{g_(nameOf(c.id))}</Button>)}</div>
          {combo && (combo.candidates.length ? <div className="flex flex-col gap-2 mt-2">{combo.candidates.map(c => <Button key={c.role} disabled={advancing} variant="secondary" className="h-auto whitespace-normal text-left justify-start" onClick={() => { const next = injectArtifact(world, person.id, c); setWorld(next); setPicked([]); setCrafted(`Shaped ${g_(c.describe)}. Neighbours now call it ${glossForm(next.descent.lexicon.at(-1)?.form.units ?? [])}.`); }}>Shape into {g_(c.describe)} — {c.why}</Button>)}</div>
            : <p>{g_(combo.failure?.describe ?? '')}.</p>)}
          {crafted && <p className="native-subtitle">{crafted}</p>}
          {(() => { const ts = settlementTensions(world, person.siteId); const L = { ecological: 'Ground', schism: 'Accord', hollowing: 'Meaning' } as const; return <div className="mt-3" aria-label="Settlement tensions"><div className="flex flex-wrap gap-2">{ts.map(t => <span key={t.kind} className="native-pill">{L[t.kind]} · {tensionWord(t.level)}</span>)}</div>{ts.flatMap(t => { const voice = t.voice; return voice ? [<p key={t.kind} className="native-subtitle"><Button variant="link" className="h-auto p-0" onClick={() => goPerson(voice.personId)}>{g_(nameOf(voice.personId))}</Button>: “{g_(voice.text)}”</p>] : []; })}</div>; })()}</div>}
      </section>}
      {!['settings', 'customs', 'journey', 'craft'].includes(tab) && <section className="native-conversation" aria-label="Resident accounts">
        {directory ? <div aria-label="People by family"><h2>People by family</h2>{familiesOf(world).map(f => <section key={f.rootId} className="mt-4"><h3 className="border-b border-ink pb-1 font-display">Line of {g_(nameOf(f.rootId))} · {f.members.length}</h3><ul className="mt-1">{f.members.map(p => <li key={p.id}><Button variant="link" className="h-auto px-0" onClick={() => { goPerson(p.id); setDirectory(false); setNaturalHistory(false); setNotebook(false); }}>{g_(p.name)}</Button> <span className="label">{p.bornAt === undefined ? 'founder' : (p.parentIds ?? []).length ? `child of ${(p.parentIds ?? []).map(id => g_(nameOf(id))).join(' & ')}` : 'budded'} · {g_(world.sites.find(x => x.id === p.siteId)?.name ?? '')}{p.diedAt !== undefined ? ' · dead' : ''}</span></li>)}</ul></section>)}</div> : naturalHistory ? <NativeNaturalHistory world={world} /> : notebook ? <><ScholarNotebook world={world} nameOf={nameOf} g_={g_} onOpen={(r, pid) => { if (pid) setPersonId(pid); const rememberedSource = world.people.flatMap(p => p.stories).find(s => s.id === r); setRecordId(rememberedSource?.episodeId ?? r); setNotebook(false); }} /><h2>Saved accounts</h2>{world.notebook.map(n => { const p = world.people.find(p => p.id === n.personId), s = p?.stories.find(s => s.id === n.storyId); return p && s ? <div className="native-notebook-entry" key={`${n.personId}:${n.storyId}:${n.telling ?? 0}`}><Button variant="link" onClick={() => { setPersonId(p.id); inspectStory(s); setTelling(n.telling ?? 0); }}>{g_(p.name)}</Button><p>{g_(n.text ?? nativeAccount(world, p, s, n.telling ?? 0)?.text ?? '')}</p><span className="genesis-seed">{s.episodeId}</span></div> : null; })}</>
        : person && <>{tab === 'world' && <div className="native-person-heading"><h2>{g_(person.name)}</h2></div>}
          {tab === 'mind' && <div className="flex flex-wrap gap-2 native-games">{[...person.games].sort((a, b) => (world.practices.find(g => g.id === b)?.successes ?? 0) - (world.practices.find(g => g.id === a)?.successes ?? 0)).slice(0, 10).map(id => { const g = world.practices.find(g => g.id === id); return g ? <Button key={id} variant="outline" onClick={() => { const s = person.stories.find(s => g.usages.includes(s.episodeId)); if (s) inspectStory(s); }}><GitBranch size={13} /> {glossForm(g.sequence)} · {g.criterion === 'repetition' ? 'repeating' : 'working'}</Button> : null; })}</div>}
          {tab === 'memories' && <PersonHistory world={world} person={person} nameOf={nameOf} g_={g_} onPerson={goPerson} />}
          {tab === 'world' && (recordId ? <div className="native-evidence"><Button variant="ghost" onClick={() => setRecordId('')}><ArrowLeft size={15} /> Account</Button>
            <h3>{g_(nameOf(recordId))}</h3>
            {token && <div><p className="native-subtitle">{g_(token.glossMeaning)}</p><div className="flex flex-wrap gap-2"><span className="native-pill">{TIER[token.rigidity] ?? `Tier ${token.rigidity}`}</span>{token.rawChannelForm && <span className="native-pill">{channelName(token.rawChannelForm)} · {token.rawChannelForm}</span>}</div>
              {chains.map(edge => <div key={edge.id}>{([edge.calibration, edge.adultVerification, edge.folkEtiology] as const).map(id => <Button key={id} variant="link" onClick={() => setRecordId(id)}>{g_(graph.nodes[id]?.label ?? id)}</Button>)}</div>)}
              {token.divergenceId && <Button variant="link" onClick={() => setRecordId(token.divergenceId ?? '')}>How the reason was lost</Button>}</div>}
            {conceptHit && person ? <>{!token && <p className="native-subtitle">{g_(conceptHit.describe)}.</p>}
              {person.known[conceptHit.id] ? <p>{g_(livedContext(person, conceptHit.id))}</p> : <p>{g_(person.name)} has never met or heard of this.</p>}
              <h4 className="genesis-eyebrow">Their accounts of it</h4>
              {storiesOn(person, conceptHit.id).slice(-12).reverse().map(s => <Button key={s.id} variant="link" onClick={() => inspectStory(s)}>{s.kind === 'received' ? `Told by ${g_(world.people.find(p => p.id === s.fromId)?.name ?? '')}` : 'Remembered contact'} · {s.episodeId}</Button>)}
              <h4 className="genesis-eyebrow">Others hold it differently</h4>
              {world.people.filter(o => o.id !== person.id && o.known[conceptHit.id]).map(o => <p key={o.id}><Button variant="link" onClick={() => goPerson(o.id)}>{g_(o.name)}</Button>: {glossForm(o.known[conceptHit.id]?.form ?? [])}{o.known[conceptHit.id]?.form.join('|') !== person.known[conceptHit.id]?.form.join('|') ? ' — a different form' : ''}</p>)}</>
            : positHit ? <><p>{g_(positHit.h.name)} believes: {g_(positPhrase(world, positHit.h, positHit.x))}</p><p>What was seen, not what was felt:</p>
              {positHit.x.grounds.map(id => <Button key={id} variant="link" onClick={() => setRecordId(id)}>{g_(nameOf(id))}</Button>)}
              {world.people.filter(o => o.id !== positHit.h.id).flatMap(o => (o.posits ?? []).filter(x => x.aboutId === positHit.x.aboutId).slice(-1).map(x => <p key={x.id}><Button variant="link" onClick={() => goPerson(o.id)}>{g_(o.name)}</Button> holds: {g_(positPhrase(world, o, x))}</p>))}</>
            : etioHit ? <><p>{g_(etioHit.h.name)} keeps the form {g_(etiologyPhrase(world, etioHit.x))}. The first reason was never received, so this cause is their own.</p>
              {world.people.filter(o => o.id !== etioHit.h.id).flatMap(o => (o.etiologies ?? []).filter(x => x.practiceId === etioHit.x.practiceId).map(x => <p key={x.id}><Button variant="link" onClick={() => goPerson(o.id)}>{g_(o.name)}</Button>: {g_(etiologyPhrase(world, x))}</p>))}</>
            : world.people.some(p => p.id === recordId) ? <><p>{g_(world.people.find(p => p.id === recordId)?.name ?? '')}</p><Button variant="outline" onClick={() => { setPersonId(recordId); setStoryId(''); setRecordId(''); }}>Listen</Button></>
            : episode ? <><p>{episode.response} · {episode.success ? 'matched' : 'unmatched'} · {glossForm(episode.form)}</p>{remembered.map(s => <Button key={s.id} variant="link" onClick={() => inspectStory(s)}>Remembered contact {episode.tick}</Button>)}</>
            : graph.divergences.some(x => x.id === recordId) ? graph.divergences.filter(x => x.id === recordId).map(x => <div key={x.id}><p>{x.originalReason} The form reached another person without that reason.</p>{x.conflictingMemories.map((m, i) => <p key={`${m.personId}:${i}`}><Button variant="link" onClick={() => goPerson(m.personId)}>{g_(nameOf(m.personId))}</Button> · {m.isTraditionalist ? 'holds an attributed explanation' : 'retained the earlier account'}{m.sourceIds.map(id => <Button key={id} variant="link" onClick={() => setRecordId(world.people.flatMap(p => p.stories).find(s => s.id === id)?.episodeId ?? id)}>{id}</Button>)}</p>)}</div>)
            : record ? <><p>{record.process}</p><p>{record.reason}</p></> : semanticNode ? <><p>{g_(semanticNode.label)}</p>{semanticNode.status === 'conjecture' && <p>This is an attributed explanation, not an observed cause.</p>}{semanticNode.sourceIds.filter(id => world.episodes.some(e => e.id === id)).map(id => <Button key={id} variant="link" onClick={() => setRecordId(id)}>Recorded contact · {id}</Button>)}</> : <p>No further recorded cause is held here.</p>}
            <div className="flex flex-wrap gap-2">{[...new Set(conceptHit?.parents ?? record?.parents ?? episode?.parentIds ?? etioHit?.x.grounds ?? semanticNode?.parentIds ?? [])].filter(id => id !== recordId).map(id => <Button key={id} variant="link" onClick={() => setRecordId(id)}>{g_(nameOf(id))}</Button>)}</div>
          </div> : reply && aside ? <div aria-label="Reply"><Button variant="ghost" onClick={() => setAside(null)}><ArrowLeft size={15} /> Back to the telling</Button>
            <p className="native-speech">{reply.segments.map((seg, i) => seg.target && seg.target !== person.id && !(reply.sourceIds.length === 1 && !person.known[aside.id] && !world.people.some(p => p.id === aside.id) && !world.episodes.some(e => e.id === aside.id)) ? <Fragment key={i}>{edge(seg.text)[0]}<Button variant="link" className="native-word" onClick={() => setAside({ id: seg.target ?? '', n: 0, ...(aside ? { from: aside.id } : {}) })}>{g_(edge(seg.text)[1])}</Button>{edge(seg.text)[2]}</Fragment> : <span key={i}>{g_(seg.text)}</span>)}</p>
            {storiesOn(person, aside.id).slice(-6).reverse().map(s => <Button key={s.id} variant="link" className="native-word" onClick={() => inspectStory(s)}>{s.kind === 'received' ? `What ${g_(nameOf(s.fromId))} told me` : `Tell of ${glossForm(s.retainedForm)}`}</Button>)}
            <div className="flex flex-wrap gap-2"><Button variant="ghost" onClick={() => setAside(a => a && { ...a, n: a.n + 1 })}><RotateCw size={14} /> Ask more</Button>{world.people.some(o => o.id === aside.id && o.id !== person.id) && <Button variant="ghost" onClick={() => goPerson(aside.id)}>Listen to them instead</Button>}<Button variant="ghost" onClick={() => { setRecordId(aside.id); setAside(null); }}><GitBranch size={14} /> Examine evidence</Button></div></div>
          : opening && !opening.skipped && !storyId && stage < 2 ? <div aria-label="Opening" className="grid gap-3">
            <p className="native-speech">{[...opening.probe, { text: ' ' }, ...opening.segments].map((seg, i) => seg.target ? <Fragment key={i}>{edge(seg.text)[0]}<Button variant="link" className="native-word" onClick={() => { const t = seg.target ?? ''; if (t === person.id) return; setAside({ id: t, n: 0 }); }}>{g_(edge(seg.text)[1])}</Button>{edge(seg.text)[2]}</Fragment> : <span key={i}>{g_(seg.text)}</span>)}</p>
            <div className="flex flex-wrap gap-2">{opening.topic === 'lived' ? <><Button variant="ghost" onClick={() => setTelling(n => n + 1)}><RotateCw size={14} /> What else stays with you?</Button><Button variant="ghost" onClick={() => setStage(2)}>Tell of the work</Button></> : stage === 0 ? <><Button variant="outline" onClick={() => setStage(1)}>Answer them</Button><Button variant="ghost" onClick={() => setStage(2)}>Say nothing, ask about the work</Button></> : <><Button variant="outline" onClick={() => setStage(2)}>Ask what they know</Button><Button variant="ghost" onClick={() => { setStage(0); setTelling(n => n + 1); }}><RotateCw size={14} /> Start again</Button></>}</div>
          </div>
          : account && <><p className="native-speech">{account.segments.map((seg, i) => seg.target ? <Fragment key={i}>{edge(seg.text)[0]}<Button variant="link" className="native-word" onClick={() => { const t = seg.target ?? ''; if (t === person.id) return; setAside({ id: t, n: 0, ...(aside ? { from: aside.id } : {}) }); }}>{g_(edge(seg.text)[1])}</Button>{edge(seg.text)[2]}</Fragment> : <span key={i}>{g_(seg.text)}</span>)}</p>
            <div className="flex justify-between gap-4"><span className="genesis-seed">{story?.kind} · {story?.episodeId}</span><Button variant="outline" onClick={remember} disabled={saving}><Save size={14} /> {saving ? 'Saving' : 'Record'}</Button></div>
            <div className="flex flex-wrap gap-2"><Button variant="ghost" onClick={() => setRecordId(account.episode.id)}><GitBranch size={14} /> Contact and causes</Button><Button variant="ghost" onClick={() => setTelling(n => n + 1)}><RotateCw size={14} /> Tell me another way</Button></div>{saveError && <p role="alert" className="text-vermilion">{saveError}</p>}</>)}
          {tab === 'memories' && deedTales.length > 0 && <div className="native-deeds" aria-label="Deeds and customs"><h3>What {g_(person.name)} says of deeds and customs · {deedTales.length}</h3>{deedTales.slice(0, 8).map(a => <p key={a.id + a.role} className="native-speech"><span className="genesis-eyebrow">{a.role}</span> <Testimony world={world} person={person} text={a.text} about={refOfAccount(world, a.id)} />{a.spoken && <span className="native-tongue" style={{ display: 'block', marginTop: 4, fontSize: '0.9em', opacity: 0.85 }}><span lang="x-native" style={{ display: 'block', fontStyle: 'italic' }}>{a.spoken.native}</span>{SHOW_GLOSS.interlinear && <span style={{ display: 'block', fontFamily: 'monospace', fontSize: '0.85em' }}>{a.spoken.interlinear}</span>}{SHOW_GLOSS.english && <span style={{ display: 'block' }}>“{a.spoken.english}”</span>}</span>}</p>)}</div>}
          {tab === 'mind' && <div className="native-concepts" aria-label="Things this person can tell of"><div className="flex flex-wrap items-center gap-2"><h3>Things {g_(person.name)} can tell of · {held.length}</h3>
            {(['', 'organism', 'remains', 'ground', 'tool', 'body'] as const).map(k => <Button key={k || 'all'} size="sm" variant={conceptFilter === k ? 'default' : 'ghost'} onClick={() => setConceptFilter(k)}>{k ? { organism: 'living', remains: 'remains', ground: 'ground', tool: 'tools', body: 'body' }[k] : 'all'}</Button>)}</div>
            <div className="native-concept-grid">{shown.slice(0, 240).map(id => <Button key={id} variant="outline" size="sm" onClick={() => inquire(id)} title={concepts.get(id)?.describe}>{glossForm(person.known[id]?.form ?? [])}</Button>)}</div></div>}
          {tab === 'memories' && <div className="native-story-list" aria-label="Remembered contacts"><h3>Memories · {person.stories.length}</h3>{person.stories.slice().reverse().slice(Math.min(memoryPage, Math.max(0, Math.ceil(person.stories.length / 12) - 1)) * 12, (Math.min(memoryPage, Math.max(0, Math.ceil(person.stories.length / 12) - 1)) + 1) * 12).map(s => <Button key={s.id} variant="ghost" className="h-auto whitespace-normal text-left justify-start" onClick={() => inspectStory(s)}>{glossForm(s.retainedForm)} <span className="genesis-seed">{s.kind === 'received' ? `from ${g_(nameOf(s.fromId))}` : 'lived'} · {s.episodeId}</span></Button>)}<div className="flex items-center gap-2"><Button variant="ghost" size="sm" disabled={memoryPage === 0} onClick={() => setMemoryPage(n => Math.max(0, n - 1))}>Newer</Button><Button variant="ghost" size="sm" disabled={(memoryPage + 1) * 12 >= person.stories.length} onClick={() => setMemoryPage(n => n + 1)}>Earlier</Button></div></div>}
        </>}
      </section>}
    </div>}
  </main>;
}