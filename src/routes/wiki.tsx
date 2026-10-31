import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterName, type AmnesiacState } from '@/lib/amnesiac';
import { loadWikiBook, retainWikiBook } from '@/lib/book-storage';
import { buildCompendiumEntry, epistemicTerms } from '@/lib/compendium';
import { recordCompendiumReading } from '@/lib/settlement-inquiries';
import { WikiLink, WikiScope } from '@/components/exegesis/WikiLink';
import { IllustrationCard } from '@/components/exegesis/CompendiumDrawer';
import { Linked, registryOf } from '@/lib/wiki-linker';
import { CulturalApparatus } from '@/components/exegesis/CulturalApparatus';
export const Route = createFileRoute('/wiki')({
  validateSearch: (s: Record<string,unknown>) => ({ observer: typeof s['observer']==='string'?s['observer']:'',entity:typeof s['entity']==='string'?s['entity']:'',label:typeof s['label']==='string'?s['label']:'' }),
  head: ({match}) => ({ meta:[{title:`${match.search.label || 'Resident accounts'} — EXEGESIS Subjective Wiki`},{name:'description',content:'An observer’s fallible account of the living world, traced through work, memories and local belief.'},{property:'og:title',content:`${match.search.label || 'Resident accounts'} — EXEGESIS`},{property:'og:description',content:'Read situated accounts and follow their first causes in the EXEGESIS world.'},{property:'og:type',content:'article'},{name:'twitter:card',content:'summary'}] }),
  component: WikiPage,
});
function WikiPage() {
  const search=Route.useSearch(), nav=useNavigate(); const [s,setS]=useState<AmnesiacState|null>(null),[error,setError]=useState('');
  useEffect(()=>{let active=true;void loadWikiBook().then(book=>{if(!active)return;if(book)setS(book);else setError('Open a book before reading its accounts.');}).catch(()=>{if(active)setError('This book could not be opened.');});return()=>{active=false;};},[]);
  const c=s?.characters.find(c=>c.id===search.observer);
  const entry=useMemo(()=>s&&c?buildCompendiumEntry(s,c,search.entity,search.label):undefined,[s,c,search.entity,search.label]);
  useEffect(()=>{if(!s||!c||!entry)return;const next=recordCompendiumReading(s,c.id,entry.entityId,entry.entityText); if(next!==s){setS(next);void retainWikiBook(next).catch(()=>setError('This reading could not be saved.'));}},[s,c,entry]);
  if(!s||!c||!entry)return <main className="mx-auto max-w-3xl p-8"><h1 className="font-display text-3xl">EXEGESIS · Resident accounts</h1><p className="my-4">{error || (s?'This observer is not in the open book.':'Opening the book…')}</p><Link to="/amnesiac" className="text-indigo underline">Return to the world</Link></main>;
  const reg=registryOf(s,c),terms=epistemicTerms(s,c);
  const related=['person','specimen','concept','building','practice','place'].flatMap(kind=>terms.filter(t=>t.kind===kind).slice(0,6));
  return <WikiScope s={s} c={c}><main className="min-h-screen bg-paper">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink px-6 py-4"><Link to="/amnesiac" className="font-display text-xl text-ink">EXEGESIS</Link><nav className="flex gap-3"><Button variant="ghost" size="icon" title="Previous page" aria-label="Previous page" onClick={()=>window.history.back()}><ArrowLeft /></Button><Button variant="outline" onClick={()=>nav({to:'/amnesiac'})}><BookOpen /> Return to the world</Button></nav></header>
    <div className="mx-auto grid max-w-6xl gap-8 px-5 py-8 md:grid-cols-[12rem_minmax(0,1fr)]">
      <aside className="space-y-4 border-b border-ink/30 pb-4 md:border-b-0 md:border-r md:pr-5"><p className="label text-vermilion">The observer</p><WikiLink term={{entityId:c.id,text:characterName(c,0)}} /><label className="label block">Read through another mind<select className="field mt-2 max-w-full" aria-label="Observer" value={c.id} onChange={e=>{void nav({to:'/wiki',search:{...search,observer:e.target.value}});}}>{s.characters.filter(p=>p.diedAt===undefined).map(p=><option key={p.id} value={p.id}>{characterName(p,0)}</option>)}</select></label><p className="label text-indigo">{entry.communityName}</p><nav aria-label="Contents" className="flex flex-wrap gap-3 md:flex-col">{['material','social','institutional','mythic'].map(k=><a key={k} href={`#${k}`} className="text-indigo underline capitalize">{k}</a>)}</nav></aside>
      <article className="min-w-0" aria-label="Subjective wiki article">{error && <p role="alert" className="text-vermilion">{error}</p>}<p className="label text-vermilion">A situated account · not established history</p><h1 className="mt-2 break-words border-b border-ink pb-3 font-display text-4xl">{entry.entityText}</h1><p className="my-3 text-sm italic text-indigo">As understood by {entry.residentName}</p><IllustrationCard s={s} entry={entry}/>
        {(['material','social','institutional','mythic'] as const).map(kind=><section id={kind} key={kind} className="mb-7 scroll-mt-4"><h2 className="mb-3 border-b border-ink/25 font-display text-2xl capitalize">{kind==='material'?'Substance & perception':kind==='social'?'People & practice':kind==='institutional'?'Power & obligations':'Belief & remembrance'}</h2>{entry.layers.filter(l=>l.kind===kind).map((l,i)=><div key={`${l.basisId}:${i}`} className="mb-4"><p className="leading-relaxed"><Linked text={l.text} reg={reg} onPerson={()=>{}}/></p><p className="label mt-2 text-muted-foreground">{l.provenance} · confidence {Math.round(l.confidence*100)}%</p></div>)}{!entry.layers.some(l=>l.kind===kind)&&<p className="italic text-muted-foreground">No further account offered.</p>}</section>)}
        <CulturalApparatus key={`${c.id}:${entry.entityId}`} s={s} c={c} nodeId={entry.entityId} setS={next => { setS(next); void retainWikiBook(next).catch(() => setError('This reading could not be saved.')); }} />
        <section className="border-t border-ink pt-4"><h2 className="font-display text-xl">Within this mind’s reach</h2><div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">{related.map((t,i)=><WikiLink key={`${t.entityId}:${i}`} term={t}/>)}</div></section>
      </article>
    </div>
  </main></WikiScope>;
}
