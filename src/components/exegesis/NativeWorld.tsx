import { useState } from 'react';
import { ArrowLeft, BookOpen, GitBranch, Save, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { NativeCivilization, NativeStory } from '@/lib/native-civilization';
import { nativeAccount } from '@/lib/native-civilization';
import { saveNativeWorld } from '@/lib/native-storage';
import { glossText as g_, glossForm } from '@/lib/native-gloss';

export function NativeWorld({ initial, onReplay, onNewWorld }: { initial: NativeCivilization; onReplay?: () => void; onNewWorld?: () => void }) {
  const [world, setWorld] = useState(initial), [personId, setPersonId] = useState(initial.people[0]?.id ?? '');
  const [storyId, setStoryId] = useState(''), [recordId, setRecordId] = useState(''), [notebook, setNotebook] = useState(false), [saving, setSaving] = useState(false), [saveError, setSaveError] = useState('');
  const person = world.people.find(p => p.id === personId), story = person?.stories.find(s => s.id === storyId) ?? person?.stories.filter(s => s.kind === 'witnessed').at(-1);
  const account = person && story ? nativeAccount(world, person, story) : null;
  const record = world.records.find(n => n.id === recordId) ?? world.descent.records.find(n => n.id === recordId);
  const episode = world.episodes.find(e => e.id === recordId);
  const remembered = person?.stories.filter(s => s.episodeId === recordId) ?? [];
  const organism = world.descent.radiation.nodes.find(n => n.id === person?.ancestorId);
  const peopleAt = (id: string) => world.people.filter(p => p.siteId === id);
  const inspectStory = (s: NativeStory) => { setStoryId(s.id); setRecordId(''); setNotebook(false); };
  const remember = async () => {
    if (!person || !story || saving) return;
    const next = { ...world, notebook: world.notebook.some(n => n.personId === person.id && n.storyId === story.id) ? world.notebook : [...world.notebook, { personId: person.id, storyId: story.id }] };
    setSaving(true);
    try { await saveNativeWorld(next); setWorld(next); setSaveError(''); } catch { setSaveError('The account could not be saved. Please try again.'); } finally { setSaving(false); }
  };
  const nameOf = (id: string) => world.people.find(p => p.id === id)?.name ?? world.descent.lexicon.find(l => l.referent === id)?.form.units.join(' ') ?? id;
  // Gloss words navigate only through this person's actual account. No dictionary or book router.
  const wordLinks = new Map<string, string>();
  if (account) {
    for (const p of [account.actor, account.listener]) if (p) wordLinks.set(g_(p.name), p.id);
    if (account.referent) wordLinks.set(glossForm(account.referent.form.units), account.episode.referent);
    if (story?.retainedForm.length) { const w = glossForm(story.retainedForm); if (!wordLinks.has(w)) wordLinks.set(w, account.episode.id); }
  }
  return <main className="genesis-page native-world" aria-label="Native living world">
    <header className="genesis-header"><div><span className="genesis-eyebrow">World {world.descent.seed}</span><h1>EXEGESIS</h1></div>
      <div className="flex gap-2">{onReplay && <Button variant="ghost" onClick={onReplay}>Replay descent</Button>}{onNewWorld && <Button variant="ghost" onClick={onNewWorld}>New world</Button>}<Button variant="ghost" onClick={() => setNotebook(false)}><Users size={16} /> People</Button><Button variant="ghost" onClick={() => setNotebook(v => !v)}><BookOpen size={16} /> Notebook · {world.notebook.length}</Button></div></header>
    <div className="native-layout">
      <section aria-label="Inhabited atlas" className="native-atlas"><svg viewBox="0 0 1000 700" role="img" aria-label="Native settlements and inherited organisms">
        <path d="M180 140 L820 140 L500 570 Z" className="genesis-hatching" fill="none" />
        {world.sites.map(site => <g key={site.id} transform={`translate(${site.x} ${site.y})`}>
          <ellipse rx="65" ry="28" className="genesis-mark genesis-envelope" />
          <path d="M-42 0 Q0 -90 42 0 M-30 -15 L30 -15 M0 -60 L0 20" className="genesis-mark genesis-matrix" />
          <text y="55" textAnchor="middle" className="native-map-label">{g_(site.name)}</text>
          {peopleAt(site.id).map((p, i) => <g key={p.id} transform={`translate(${(i - (peopleAt(site.id).length - 1) / 2) * 35} 95)`}>
            <ellipse rx="9" ry="18" className="genesis-mark genesis-envelope" /><path d="M-15 12 L0 -15 L15 12 M-16 2 L16 2" className="genesis-mark" />
          </g>)}
        </g>)}
      </svg><div className="native-residents">{world.sites.map(site => <div key={site.id}><h2>{g_(site.name)}</h2><div className="flex flex-wrap gap-2">{peopleAt(site.id).map(p => <Button variant={p.id === personId ? 'default' : 'outline'} key={p.id} onClick={() => { setPersonId(p.id); setStoryId(''); setRecordId(''); setNotebook(false); }}>{g_(p.name)}</Button>)}</div></div>)}</div></section>
      <section className="native-conversation" aria-label="Resident accounts">
        {notebook ? <><h2>Notebook</h2>{world.notebook.map(n => { const p = world.people.find(p => p.id === n.personId), s = p?.stories.find(s => s.id === n.storyId); return p && s ? <div className="native-notebook-entry" key={`${n.personId}:${n.storyId}`}><Button variant="link" onClick={() => { setPersonId(p.id); inspectStory(s); }}>{g_(p.name)}</Button><p>{g_(nativeAccount(world, p, s)?.text ?? '')}</p><span className="genesis-seed">{s.episodeId}</span></div> : null; })}</>
        : person && <><div className="native-person-heading"><h2>{g_(person.name)}</h2><svg viewBox="-60 -60 120 150" role="img" aria-label="Inherited resident body">
          <ellipse rx={18 + (organism?.traits.size ?? 0) * 15} ry="38" className="genesis-mark genesis-envelope" />
          {Array.from({ length: 2 + Math.floor((organism?.traits.cohesion ?? 0) * 5) }, (_, i) => <g key={i} transform={`translate(0 ${-22 + i * 13})`}><ellipse rx="20" ry="9" className="genesis-mark genesis-compartment" /><path d={`M-18 0 L-${24 + (organism?.traits.manipulation ?? 0) * 20} -12 M18 0 L${24 + (organism?.traits.manipulation ?? 0) * 20} -12`} className="genesis-mark" /></g>)}
          <path d="M-9 -30 L9 -30 M0 -45 L0 -25" className="genesis-mark genesis-aperture" /></svg></div>
          <div className="flex flex-wrap gap-2 native-games">{person.games.map(id => { const g = world.practices.find(g => g.id === id); return g ? <Button key={id} variant="outline" onClick={() => { const s = person.stories.find(s => g.usages.includes(s.episodeId)); if (s) inspectStory(s); }}><GitBranch size={13} /> {glossForm(g.sequence)} · {g.criterion === 'repetition' ? 'repeating' : 'working'}</Button> : null; })}</div>
          {recordId ? <div className="native-evidence"><Button variant="ghost" onClick={() => setRecordId('')}><ArrowLeft size={15} /> Account</Button>
            <h3>{g_(nameOf(recordId))}</h3>
            {world.people.some(p => p.id === recordId) ? <><p>{g_(world.people.find(p => p.id === recordId)?.name ?? '')}</p><Button variant="outline" onClick={() => { setPersonId(recordId); setStoryId(''); setRecordId(''); }}>Listen</Button></>
            : episode ? <><p>{episode.response} · {episode.success ? 'matched' : 'unmatched'} · {glossForm(episode.form)}</p>{remembered.map(s => <Button key={s.id} variant="link" onClick={() => inspectStory(s)}>Remembered contact {episode.tick}</Button>)}</>
            : record ? <><p>{record.process}</p><p>{record.reason}</p></> : <p>No further recorded cause is held here.</p>}
            <div className="flex flex-wrap gap-2">{(record?.parents ?? episode?.parentIds ?? []).map(id => <Button key={id} variant="link" onClick={() => setRecordId(id)}>{g_(nameOf(id))}</Button>)}</div>
          </div> : account && <><p className="native-speech">{g_(account.text).split(/(\s+)/).map((piece, i) => { const clean = piece.replace(/[.,;!?]/g, ''), target = wordLinks.get(clean); return target ? <Button key={i} variant="link" className="native-word" onClick={() => setRecordId(target)}>{piece}</Button> : <span key={i}>{piece}</span>; })}</p>
            <div className="flex justify-between gap-4"><span className="genesis-seed">{story?.kind} · {story?.episodeId}</span><Button variant="outline" onClick={remember} disabled={saving}><Save size={14} /> {saving ? 'Saving' : 'Record'}</Button></div>
            <Button variant="ghost" onClick={() => setRecordId(account.episode.id)}><GitBranch size={14} /> Contact and causes</Button>{saveError && <p role="alert" className="text-vermilion">{saveError}</p>}</>}
          <div className="native-story-list" aria-label="Remembered contacts">{person.stories.filter(s => s.kind === 'witnessed').slice(-8).reverse().map(s => <Button key={s.id} variant="ghost" onClick={() => inspectStory(s)}>{glossForm(s.retainedForm)} <span className="genesis-seed">{s.episodeId}</span></Button>)}</div>
        </>}
      </section>
    </div>
  </main>;
}