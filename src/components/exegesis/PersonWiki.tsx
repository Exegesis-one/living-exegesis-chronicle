import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { characterName, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { worldModelOf, weave, LOCK_CONVICTION, type Posit } from '@/lib/sellarsian';
import { heritageOf } from '@/lib/corpus-reasoning';
import { termsFor } from '@/lib/folio-lexicon';
import { WikiLink, WikiScope } from './WikiLink';
import { epistemicTerms } from '@/lib/compendium';
import { webOf } from '@/lib/belief-web';
import { barter, heroOf, itemWorth, recruit } from '@/lib/encounter';
import { ownedItems } from '@/lib/inventory';
import { Linked, registryOf, type LinkTarget } from '@/lib/wiki-linker';
import { useMemo } from 'react';
import { customAccount } from '@/lib/superstition';
import { functionalProfile } from '@/lib/functional-niches';
import { adoptedReplicators, ancestryOf, renderReplicator, originDescription } from '@/lib/replicators';
import { FUNCTIONAL_NICHES, SENSORY_MEDIA } from '@/lib/apparatus-types';
import { displayName, excavate } from '@/lib/counterform';
import { griefSpeech } from '@/lib/counterform-speech';
import { askOwnQuestion } from '@/lib/dispute';
import { DialogueReply } from './DialogueReply';
import type { ConversationMemory } from '@/lib/dialogue';
import { CulturalApparatus } from './CulturalApparatus';
import { saveLocalBook } from '@/lib/book-storage';
import { culturalAccount } from '@/lib/cultural-apparatus';
import { scholarQuestion } from '@/lib/scholar-speech';
import { refugeInPassing, refugeQuestion } from '@/lib/refugia-speech';
import { conversationOf, followUps } from '@/lib/followups';
import { tellTale, repertoireSize } from '@/lib/procedural-lore';
import { inventionsOf } from '@/lib/material-invention';

/** A word is a resident's model, not an external definition. */
function Term({ w }: { w: string }) {
  return <WikiLink term={{entityId:`concept:${w.toLowerCase()}`,text:w}} />;
}

function PositList({ s, ps, onPerson, act, reg }: { reg: LinkTarget[]; s: AmnesiacState; ps: Posit[]; onPerson: (id: string) => void; act?: ((p: Posit) => React.ReactNode) | undefined }) {
  const who = (id: string) => s.characters.find(x => x.id === id);
  const [open, setOpen] = useState<string | null>(null);
  if (!ps.length) return <p className="text-sm italic text-muted-foreground">Nothing posited yet.</p>;
  return <ul className="space-y-2 text-sm">{ps.map(p => { const about = p.aboutId && who(p.aboutId);
    return <li key={p.id} className={p.confidence >= LOCK_CONVICTION ? 'border-l-2 border-vermilion pl-2' : 'border-l border-ink/30 pl-2'}>
      <p className="leading-relaxed"><span className="label mr-2">{p.kind}{p.intake ? ` · ${p.intake}` : ''} · {Math.round(p.confidence * 100)}%</span><Linked text={p.claim + '.'} reg={reg} onPerson={onPerson} /> <Term w={p.term} /></p>
      <div className="mt-1 inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      {about && about.id !== p.holderId && <WikiLink term={{entityId:about.id,text:characterName(about,0)}} />}
      {!!p.deedIds.length && <button className="label underline" onClick={() => setOpen(open === p.id ? null : p.id)}>{p.deedIds.length} deeds</button>}
      {act?.(p)}</div>
      {open === p.id && <ul className="ml-3 mt-1 list-disc text-xs">{(s.world?.events ?? []).filter(e => p.deedIds.includes(e.id)).map(e => <li key={e.id}><Linked text={e.text} reg={reg} onPerson={onPerson} /> <span className="label text-vermilion">{e.citation.cite}</span></li>)}</ul>}
    </li>; })}</ul>;
}

/** The character wiki: their own model of the world, built from public deeds. No text box. */
export function PersonWiki({ s, setS, c, onPerson, initialQuestion }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; c: CharacterCard; onPerson: (id: string) => void; initialQuestion?: string | undefined }) {
  const hero = heroOf(s), isHero = hero?.id === c.id, m = worldModelOf(s, c), h = heritageOf(c), t = termsFor(h.id);
  const mine = hero ? worldModelOf(s, hero) : undefined, web = webOf(s, c);
  const [give, setGive] = useState<string[]>([]), [take, setTake] = useState<string[]>([]), [reply, setReply] = useState('');
  const [taleN, setTaleN] = useState(0);
  const [spoken, setSpoken] = useState<{ id: string; question: string; memory: ConversationMemory }>();
  const askSaying = (id: string, question: string) => {
    const result = askOwnQuestion(s, c.id, question);
    const memory = result.state.characters.find(p => p.id === c.id)?.recollections?.at(-1)?.conversation;
    setS(result.state);
    if (memory) setSpoken({ id, question, memory });
    void saveLocalBook(result.state);
  };
  const self = m.posits.filter(p => p.kind === 'self' || p.kind === 'inherited'), others = m.posits.filter(p => p.kind === 'other');
  const woven = new Set(hero?.woven ?? []);
  const reg = useMemo(() => registryOf(s,c), [s,c]);
  const community = s.world?.communities.find(g => g.id === (c.communityId ?? (isHero ? s.playerCommunityId : undefined)));
  const functionProfile = useMemo(() => community ? functionalProfile(s, community) : undefined, [s, community]);
  const apparatuses = adoptedReplicators(s, c).filter(n => n.domain === 'apparatus');
  const passing = !isHero ? refugeInPassing(s, c) : undefined;
  const savedConversation = conversationOf(c);
  const passingMemory = spoken && passing && spoken.id === passing.id ? spoken.memory : passing && savedConversation?.thread?.id === passing.id ? savedConversation : undefined;
  const leadNode = s.scholarJudgments?.find(j => {
    if (j.residentId !== c.id || !initialQuestion) return false;
    const account = culturalAccount(s, c, j.nodeId);
    return account && scholarQuestion(j, account.title) === initialQuestion;
  })?.nodeId;
  const fragments = adoptedReplicators(s, c).filter(n => n.domain !== 'lexicon');
  const shownFragments = leadNode ? [...fragments.filter(n => n.id === leadNode), ...fragments.filter(n => n.id !== leadNode)].slice(0, 6) : fragments.slice(0, 6);
  const toggle = (set: (f: (x: string[]) => string[]) => void, id: string) => set(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id]);
  const heroItems = hero ? ownedItems(s, { kind: 'character', id: hero.id }) : [], theirs = ownedItems(s, { kind: 'character', id: c.id });
  return <WikiScope s={s} c={c}><article className="space-y-4" aria-label="Character wiki">
    {!isHero && <Button asChild variant="outline"><Link to="/resident" search={{person:c.id,source:''}}>Hear their account</Link></Button>}
    <header><p className="label">{isHero ? 'Your world-model' : 'Their world-model'} · reads as {h.label} · <Term w={t.strain} /> · <Term w={t.radiance} /></p>
      <p className="text-sm italic">{h.worldview}.</p></header>
    {!isHero && (() => { const tale = tellTale(s, c, taleN); return tale ? <section aria-label="Hearth tales" className="border-l border-vermilion pl-3 text-sm space-y-2">
      <p className="label text-vermilion">Told at the fire · {tale.genre} · tale {taleN + 1} of ~{repertoireSize(s, c)} · a telling, not a record</p>
      <h3 className="font-display text-lg">{tale.title}</h3>
      {tale.paragraphs.map((t, i) => <p key={i} className="leading-relaxed"><Linked text={t} reg={reg} onPerson={onPerson} /></p>)}
      <details className="text-xs text-muted-foreground"><summary className="cursor-pointer text-indigo">What it grew from</summary><p>{tale.seed}</p><p>Reshaped by: {tale.operations.join(', ')}</p><p>This teller dramatizes {tale.beta < 1.2 ? 'little' : tale.beta < 2.4 ? 'somewhat' : 'heavily'} (β {tale.beta.toFixed(2)}).</p></details>
      <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => setTaleN(n => n + 1)}>Another tale</Button>{taleN > 0 && <Button size="sm" variant="ghost" onClick={() => setTaleN(n => n - 1)}>Previous</Button>}</div>
    </section> : null; })()}
    {(() => { const inv = inventionsOf(s, c); return inv.length ? <section aria-label="What they made" className="border-l border-indigo pl-3 text-sm space-y-2">
      <p className="label">What they made, and why</p>
      {inv.map(i => <div key={i.stress}><p><span className="font-display">{i.name}</span>, worn on the {i.anchor}: it {i.job}.</p><p className="text-xs text-muted-foreground">Made after: “{i.crisis.text}” (tick {i.crisis.tick}). Tried {i.tried} pairings of {i.materials.join(' and ')}.</p></div>)}
    </section> : null; })()}
    {passing && <section aria-label="In passing" className="border-l border-indigo pl-3 text-sm">
      <p className="label text-indigo">In passing</p>
      <DialogueReply s={s} resident={c} text={passing.body} active={false} onAsk={q => askSaying(passing.id, q)} onState={setS} />
      <div className="mt-2 flex flex-wrap gap-3"><Button size="sm" variant="ghost" className="h-auto whitespace-normal px-0 text-indigo" onClick={() => askSaying(passing.id, refugeQuestion(passing))}>Ask about these words</Button><WikiLink term={{ entityId: passing.id, text: 'Trace this form' }} /></div>
      {passingMemory && <div className="mt-2"><DialogueReply s={s} resident={c} text={passingMemory.reply} memory={passingMemory} active onAsk={q => askSaying(passing.id, q)} onState={setS} /><div className="mt-2 flex flex-wrap gap-2" aria-label="Follow up">{followUps(s, c, passingMemory).map(f => <Button key={f.id} size="sm" variant="ghost" className="h-auto whitespace-normal text-indigo" onClick={() => askSaying(passing.id, f.question)}>{f.label}</Button>)}</div></div>}
    </section>}
    <section aria-label="Known subjects"><h3 className="font-display text-lg">Within this mind’s reach</h3>{(['item','specimen','concept','building'] as const).map(kind=>{ const ts=epistemicTerms(s,c).filter(t=>t.kind===kind).slice(0,6); return !!ts.length && <div key={kind} className="mt-2"><p className="label text-muted-foreground">{kind==='item'?'Things in their keeping':kind==='specimen'?'Living things':kind==='concept'?'Words of their work and reading':'Built places'}</p><div className="mt-1 flex flex-wrap gap-x-3 gap-y-2 text-sm">{ts.map((term,i)=><span key={`${term.entityId}:${i}`} title={term.contact?.why}><WikiLink term={term}/></span>)}</div></div>; })}</section>
    <section className={m.drag > 0.4 ? 'panel border-vermilion p-3' : 'panel p-3'} aria-label="Strain of belief">
      <p className={m.drag > 0.4 ? 'label text-vermilion' : 'label text-indigo'}>Strain of belief · {Math.round(m.drag * 100)}%</p>
      <div className="mt-1 h-1.5 w-full bg-muted"><div className={m.drag > 0.4 ? 'h-full bg-vermilion' : 'h-full bg-indigo'} style={{ width: `${m.drag * 100}%` }} /></div>
      <p className="mt-1 text-xs italic text-muted-foreground">{m.drag === 0 ? 'Nothing seen has yet contradicted what they believed.'
        : m.drag > 0.4 ? 'Things seen keep contradicting what they believed; the strain slows the gears of their ground.'
        : 'Some of what they saw sits uneasily against what they believed.'}</p></section>
    {community && <section aria-label="Customs and first causes"><h3 className="font-display text-lg">Customs and first causes</h3>
      <p className="label"><Linked text={community.name} reg={reg} onPerson={onPerson} /></p>
      <ul className="mt-2 space-y-3 text-sm">{community.customs.filter(x => x.atomic).map(custom => {
        const atomic = custom.atomic; if (!atomic) return null;
        const account = customAccount(atomic, community.atomic?.history);
        return <li key={atomic.id} className="border-l border-indigo pl-3"><p className="label text-indigo">{account.stage} · depth {account.depth.toFixed(2)} · {account.type}</p>
          <p><Linked text={custom.text} reg={reg} onPerson={onPerson} /></p>
          <p className="mt-1 italic text-muted-foreground"><Linked text={account.explanation} reg={reg} onPerson={onPerson} /></p>
          <details className="mt-1 text-xs"><summary className="cursor-pointer text-indigo">Trace the first causes</summary>
            <p className="mt-1"><Linked text={`${atomic.atoms.terrain} · ${atomic.atoms.resource} · ${atomic.atoms.trade} · ${atomic.atoms.heritage}`} reg={reg} onPerson={onPerson} /></p>
            <WikiLink term={{entityId:atomic.atoms.founderId,text:'Founding reader'}} />
            <p>{atomic.atoms.citation.cite}</p><p>{atomic.warrant}</p>
            {community.atomic?.history?.samples.map(sample => <p key={sample.tick}>Tick {sample.tick} · {sample.duration} active ticks · {sample.values[atomic.channel].toFixed(2)} pressure</p>)}
            {account.evidence.slice(-8).map(id => { const event = s.world?.events?.find(e => e.id === id); return event ? <p key={id}><Linked text={event.text} reg={reg} onPerson={onPerson} /> — {event.citation.cite}</p> : null; })}
            {atomic.mutations.map(mutation => <p key={mutation.tick}>Tick {mutation.tick}: {mutation.slot} → {mutation.value}</p>)}
          </details></li>;
      })}</ul></section>}
    {community && functionProfile && <section aria-label="Civilization metabolism" className="border-t border-ink/20 pt-4">
      <h3 className="font-display text-lg">Problems & instruments</h3>
      <p className="label mt-1">{community.name} · attention favours {[...SENSORY_MEDIA].sort((a,b)=>functionProfile.media[b]-functionProfile.media[a]).slice(0,2).join(' & ')}</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">{[...FUNCTIONAL_NICHES].sort((a,b)=>functionProfile.pressures[b]-functionProfile.pressures[a]).slice(0,4).map(n=><div key={n} className="flex justify-between gap-2"><dt>{n}</dt><dd className="font-mono text-indigo">{functionProfile.pressures[n].toFixed(2)}</dd></div>)}</dl>
      {!apparatuses.length && <p className="mt-2 text-sm italic text-muted-foreground">No apparatus design in this person’s keeping.</p>}
      <ul className="mt-3 space-y-3 text-sm">{apparatuses.map(n=>{ const install=community.apparatuses?.find(i=>i.nodeId===n.id); return <li key={n.id} className="border-l border-indigo pl-3">
        <WikiLink term={{entityId:n.id,text:n.payload.name}}/><p className="label mt-1">{n.payload.medium} · {n.payload.niche} · {install ? `${install.operations} operations` : 'design only'}</p>
        <details className="mt-1"><summary className="cursor-pointer text-indigo">Trace the instrument</summary><p className="mt-1">{originDescription(s,n)}</p><ol className="mt-2 space-y-2">{ancestryOf(s,n).map(parent=><li key={parent.id}><span className="label">{parent.domain} · tick {parent.tick}</span><p>{renderReplicator(s,parent)}</p></li>)}</ol><p className="mt-2">Uses {n.payload.maintenance} {n.payload.material} each operation. {install ? 'A completed local house holds this design.' : 'Knowing the design does not make it operational.'}</p></details>
      </li>;})}</ul>
    </section>}
    <section aria-label="Living cultural fragments" className="border-t border-ink/20 pt-4"><h3 className="font-display text-lg">Living cultural fragments</h3>
      <ul className="mt-2 space-y-3 text-sm">{shownFragments.map(n => <li key={n.id}>
        <WikiLink term={{ entityId: n.id, text: renderReplicator(s, n) }} />
        <details className="mt-1" open={n.id === leadNode ? true : undefined}><summary className="cursor-pointer text-indigo">Examine this fragment</summary><CulturalApparatus s={s} c={c} nodeId={n.id} setS={async next => { setS(next); await saveLocalBook(next); }} /></details>
      </li>)}</ul>
      {!adoptedReplicators(s, c).length && <p className="text-sm italic text-muted-foreground">No transmitted fragment in this person’s keeping.</p>}
    </section>
    {(() => { const forms = adoptedReplicators(s, c).filter(n => n.domain === 'counterform'); return !!forms.length && <section aria-label="Counterforms" className="border-t border-ink/20 pt-4">
      <h3 className="font-display text-lg">Sayings, mockeries & rites</h3>
      <ul className="mt-2 space-y-3 text-sm">{forms.map(n => n.domain === 'counterform' && <li key={n.id} className="border-l border-vermilion pl-3">
        {n.payload.species === 'grief' && <div className="mb-2 space-y-2">
          <DialogueReply s={s} resident={c} text={griefSpeech(s,c,n).body} active={false} onAsk={q=>askSaying(n.id,q)} onState={setS} />
          {!isHero && <div className="flex flex-wrap gap-2"><Button size="sm" variant="ghost" className="h-auto whitespace-normal px-0 text-left text-indigo" onClick={()=>askSaying(n.id,`What do you mean by “${griefSpeech(s,c,n).phrase}”?`)}>What do you mean?</Button><Button size="sm" variant="ghost" className="h-auto whitespace-normal text-indigo" onClick={()=>askSaying(n.id,`Who passed you “${griefSpeech(s,c,n).phrase}”?`)}>Who passed it to you?</Button></div>}
          {spoken?.id === n.id && <div className="space-y-1"><p className="label text-indigo">You: “{spoken.question}”</p><DialogueReply s={s} resident={c} text={spoken.memory.reply} memory={spoken.memory} active onAsk={q=>askSaying(n.id,q)} onState={setS}/></div>}
        </div>}
        <WikiLink term={{entityId:n.id,text:displayName(s,n)}}/><p className="label mt-1">{n.payload.species} counterform · {n.payload.medium}</p>
        <details className="mt-1"><summary className="cursor-pointer text-vermilion">Excavate the meaning</summary><ol className="mt-2 space-y-2">{excavate(s,n).map(l => <li key={l.label}><span className="label">{l.label}{l.year !== undefined ? ` · year ${l.year}` : ''}</span><p className={l.missing ? 'italic text-muted-foreground' : ''}>{l.text}</p></li>)}</ol></details>
      </li>)}</ul></section>; })()}
    <section><h3 className="font-display text-lg">Self-conception</h3><PositList s={s} ps={self} onPerson={onPerson} reg={reg} /></section>
    <section><h3 className="font-display text-lg">Theories of others</h3><PositList s={s} ps={others} onPerson={onPerson} reg={reg}
      act={!isHero && hero ? p => woven.has(p.id) ? <span className="label text-indigo">woven into yours</span>
        : <Button size="sm" variant="ghost" className="btn-ghost h-6 px-1" onClick={() => setS(weave(s, hero.id, p.id))}>Weave into your model</Button> : undefined} /></section>
    {!!m.faults.length && <section><h3 className="font-display text-lg text-vermilion">Fault lines</h3>
      <ul className="space-y-2 text-sm">{m.faults.slice(0, 10).map(f => { const [seen, prior] = f.why.split(/,? (?:against|contradicting|but)\s/i);
        return <li key={f.a + f.b} className="border-l-2 border-vermilion pl-3"><p><span className="label text-vermilion mr-2">clash</span><Linked text={seen ?? f.why} reg={reg} onPerson={onPerson} /></p>
          {prior && <p className="ml-4 text-xs italic text-muted-foreground">Contradicts: <Linked text={prior} reg={reg} onPerson={onPerson} /></p>}</li>; })}</ul>
      {m.faults.length > 10 && <p className="label">and {m.faults.length - 10} older clashes</p>}</section>}
    <section><h3 className="font-display text-lg">Public deeds</h3>{!m.deeds.length ? <p className="text-sm italic text-muted-foreground">No recorded deed yet.</p>
      : <ul className="space-y-1 text-sm">{m.deeds.slice(0, 12).map(d => { const a = d.actorId && s.characters.find(x => x.id === d.actorId);
        return <li key={d.id}><span className="label">{d.witnessed ? 'saw' : 'did'}</span> <Linked text={d.text} reg={reg} onPerson={onPerson} />{a && a.id !== c.id && <> — <WikiLink term={{entityId:a.id,text:characterName(a,0)}} /></>}</li>; })}</ul>}</section>
    <section><h3 className="font-display text-lg">Web of belief</h3><p className="label">reasons like a {web.stance}</p>
      <ul className="space-y-1 text-sm">{web.nodes.filter(n => n.layer !== 'core').slice(0, 8).map(n => <li key={n.id}><span className="label">{n.layer}</span> <Linked text={n.claim} reg={reg} onPerson={onPerson} /> <span className="text-muted-foreground">— because <Linked text={n.ground.text} reg={reg} onPerson={onPerson} /></span></li>)}</ul></section>
    {!isHero && mine && <section className="panel p-3"><h3 className="font-display text-lg">Against your own model</h3>
      <div className="grid grid-cols-2 gap-3"><div><p className="label">You</p><PositList s={s} ps={mine.posits.filter(p => !p.aboutId || p.aboutId === c.id).slice(0, 5)} onPerson={onPerson} reg={reg} /></div>
        <div><p className="label">{characterName(c, 0)}</p><PositList s={s} ps={m.posits.filter(p => p.aboutId === hero?.id || p.kind === 'self').slice(0, 5)} onPerson={onPerson} reg={reg} /></div></div></section>}
    {!isHero && hero && <section className="space-y-2"><h3 className="font-display text-lg">Dealings</h3>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div><p className="label">You offer</p>{heroItems.map(i => <label key={i.id} className="flex gap-1"><input type="checkbox" checked={give.includes(i.id)} onChange={() => toggle(setGive, i.id)} />{i.name}</label>)}</div>
        <div><p className="label">You ask for</p>{theirs.map(i => <label key={i.id} className="flex gap-1"><input type="checkbox" checked={take.includes(i.id)} onChange={() => toggle(setTake, i.id)} />{i.name} <span className="label">worth {itemWorth(c, i)}</span></label>)}</div></div>
      <div className="flex gap-2"><Button size="sm" disabled={!give.length && !take.length} onClick={() => { const r = barter(s, c.id, give, take); setS(r.state); setReply(r.reply); setGive([]); setTake([]); }}>Propose the exchange</Button>
        <Button size="sm" variant="outline" onClick={() => { const r = recruit(s, c.id); setS(r.state); setReply(r.reply); }}>Ask them to follow you</Button></div>
      {reply && <p className="text-sm italic">{reply}</p>}</section>}
  </article></WikiScope>;
}
