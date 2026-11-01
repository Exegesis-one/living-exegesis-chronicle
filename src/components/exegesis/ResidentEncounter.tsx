import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowUpRight, Check, Feather, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AmnesiacState, CharacterCard } from '@/lib/amnesiac';
import { loadLocalBook, saveLocalBook } from '@/lib/book-storage';
import { horizonIn, speechParts } from '@/lib/alden-encounter';
import { backResident, beginResident, compileResident, followResidentLead, recordResident, residentChronicle, residentNode, selectResident, touchResident, type ResidentSession, type ResidentTestimony } from '@/lib/resident-attention';
import { Figure } from './Portrait';

export function ResidentEncounter({ residentId='', sourceId='' }: { residentId?: string; sourceId?: string }) {
  const [book,setBook]=useState<AmnesiacState|null>(null),[session,setSession]=useState<ResidentSession|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[source,setSource]=useState<ResidentTestimony>();
  useEffect(()=>{let active=true; void loadLocalBook().then(s=>{
    if(!active)return;
    if(!s){setError('Open a book to meet its people.');return;}
    setBook(s);
    const c=residentId?s.characters.find(c=>c.id===residentId):selectResident(s);
    const graph=c?compileResident(s,c):undefined;
    if(graph)setSession(beginResident(graph));else setError(residentId?'This resident cannot offer a working-life account.':'No adult with a trade, recorded history and family connection is ready in this book yet.');
    if(sourceId)setSource(s.residentNotebook?.records.find(r=>r.id===sourceId));
  }).catch(()=>{if(active)setError('The book could not be opened.');}); return()=>{active=false;};},[residentId,sourceId]);
  const open=(c:CharacterCard)=>{if(!book)return;const graph=compileResident(book,c);if(!graph){setError('This person cannot offer a working-life account yet.');return;}setSession(beginResident(graph));setSource(undefined);setError('');};
  const record=async()=>{if(!book||!session||busy)return;setBusy(true);setError('');const next=recordResident(book,session);try{await saveLocalBook(next);setBook(next);}catch{setError('Your testimony could not be saved. Please try again.');}finally{setBusy(false);}};
  const node=session?residentNode(session):undefined,frame=session?.frames.at(-1),graph=session?.graph;
  const resident=book?.characters.find(c=>c.id===graph?.residentId);
  const records=book?.residentNotebook?.records.filter(r=>r.residentId===graph?.residentId)??[];
  const leads=book?.residentNotebook?.leads.filter(l=>l.residentId===graph?.residentId)??[];
  const recorded=!!node&&records.some(r=>r.nodeId===node.id&&r.tick===graph?.tick&&r.quote===speechParts(node.words).map(p=>p.text).join(''));
  const touch=(id:string)=>setSession(old=>old?touchResident(old,id):old);
  return <main className="alden-page">
    <header className="alden-header"><Link to="/amnesiac" className="font-display text-lg">EXEGESIS</Link><span className="alden-eyebrow">The settlement · collected accounts</span><Button variant="ghost" size="icon" asChild title="Return to the world"><Link to="/amnesiac" aria-label="Return to the world"><ArrowLeft/></Link></Button></header>
    {!book||!session||!graph||!node||!frame||!resident?<section className="py-12"><h1 className="font-display text-3xl">The people of the book</h1><p className="my-6" role="status">{error||'Opening the book…'}</p><Button asChild variant="outline"><Link to="/amnesiac">Return to the world</Link></Button></section>:<>
    <div className="alden-heading"><div className="min-w-0"><p className="alden-eyebrow text-vermilion">{graph.trade} · {graph.context}</p><h1 className="break-words">{graph.name}</h1><p className="italic text-muted-foreground">Year {Math.floor(graph.tick/12)+1}</p></div><Button variant="outline" disabled={session.frames.length<2} onClick={()=>setSession(old=>old?backResident(old):old)}><Undo2/> Step Back</Button></div>
    {error&&<p role="alert" className="my-4 text-vermilion">{error}</p>}
    <div className="alden-encounter-grid">
      <aside className="alden-resident"><Figure c={resident}/><p className="alden-eyebrow mt-3">{graph.trade}</p><div className="mt-5 space-y-3 text-left">{graph.basins.map(b=><div key={b.id}><p className="text-sm text-indigo">{b.label}</p><svg viewBox="0 0 100 3" className="alden-energy-bar" aria-label={`${b.label}: ${Math.round(b.share*100)} percent opening attention`}><rect width="100" height="3" fill="var(--paper-deep)"/><rect width={b.share*100} height="3" fill="var(--indigo)"/></svg></div>)}</div></aside>
      <section className="alden-conversation" aria-label={`Conversation with ${graph.name}`}><div className="alden-section-heading"><h2>{graph.name} says</h2><span className="alden-eyebrow">{frame.attention.turn}</span></div><div className="alden-utterance" key={`${graph.residentId}:${frame.attention.turn}`} aria-live="polite">{speechParts(node.words).map((p,i)=>p.target?<Button variant="link" className="alden-word" key={i} onClick={()=>{if(p.target)touch(p.target);}}>{p.text}</Button>:<span key={i}>{p.text}</span>)}</div>
      <Button className="alden-record-action" variant="outline" disabled={recorded||busy} onClick={()=>void record()}>{recorded?<Check/>:<Feather/>}{busy?'Saving…':recorded?'Recorded in Notebook':'Record testimony'}</Button>
      {node.externalId&&book.characters.some(c=>c.id===node.externalId&&c.diedAt===undefined&&c.communityId)&&<Button variant="link" className="mt-3 h-auto whitespace-normal" disabled={busy} onClick={()=>{const c=book.characters.find(c=>c.id===node.externalId);if(c)open(c);}}><ArrowUpRight/> Seek {book.characters.find(c=>c.id===node.externalId)?.entries.filter(e=>e.field==='Name').at(-1)?.value}</Button>}
      <details className="mt-6 border-t border-ink/20 pt-3"><summary className="label cursor-pointer text-indigo">Grounds of this account</summary>{node.sources.map((s,i)=><p key={`${s.id}:${i}`} className="mt-3 break-words text-sm"><span className="label">{s.contact==='inherited'?'Passed on':'Own contact'} · {s.kind}</span><br/>{s.text}</p>)}</details>
      </section>
      <aside className="alden-horizon" aria-label="Active horizon"><div className="alden-section-heading"><h2>Active horizon</h2><span className="alden-eyebrow">5 slots</span></div><ol>{horizonIn(graph,frame.attention).map((n,i)=><li key={n.id}><div className="alden-slot-label"><span className="alden-slot-number">0{i+1}</span><span>{n.label}</span><span className="alden-energy-number">{(frame.attention.energy[n.id]??0).toFixed(3)}</span></div></li>)}</ol></aside>
    </div>
    <div className="alden-scholar-folio">
      <section aria-label="Scholar Notebook"><div className="alden-section-heading"><h2><Feather/> Notebook</h2><span className="alden-eyebrow">{records.length} recorded</span></div><div className="alden-topics">{session.discovered.map(id=><Button key={id} variant="link" className="alden-topic" onClick={()=>touch(id)}>{graph.nodes.find(n=>n.id===id)?.label}</Button>)}</div>
      <h3 className="font-display text-xl">People to seek</h3>{!leads.length&&<p className="alden-empty">No lead recorded yet.</p>}<ul className="space-y-4 py-4">{leads.map(l=><li key={l.id} className="border-l border-indigo pl-3"><p className="text-sm italic">{l.question}</p><Button variant="link" className="h-auto whitespace-normal px-0" disabled={busy} onClick={()=>{const next=followResidentLead(book,l);if(next){setSession(next);setSource(undefined);setError('');}else setError('This person cannot offer a working-life account now.');}}><ArrowUpRight/> Seek {l.targetName}</Button><Button variant="link" className="alden-citation" onClick={()=>setSource(records.find(r=>r.id===l.sourceId))}>Source</Button></li>)}</ul>
      <ol className="alden-records">{records.map(r=><li key={r.id}><p className="alden-eyebrow text-indigo">{r.subject} · Turn {r.turn}</p><blockquote>“{r.quote}”</blockquote></li>)}</ol></section>
      <section aria-label="Cited Chronicle"><div className="alden-section-heading"><h2>Chronicle</h2><span className="alden-eyebrow">Collected testimony</span></div><h3 className="my-5 font-display text-2xl">{graph.name}’s account</h3><p className="italic text-muted-foreground">Uncorroborated testimony</p><ol className="alden-chronicle-claims">{residentChronicle(book,graph.residentId).map(({number,source:r})=><li key={r.id}><p>{graph.name} reports: “{r.quote}” <Button variant="link" className="alden-citation" aria-label={`Read source ${number}`} onClick={()=>setSource(r)}>[{number}]</Button></p></li>)}</ol>{!records.length&&<p className="alden-empty">No testimony inscribed.</p>}
      {source&&<div className="alden-source" aria-label="Testimony source"><p className="alden-eyebrow">{source.name} · {source.context} · Turn {source.turn}</p><blockquote>“{source.quote}”</blockquote><p className="alden-eyebrow text-vermilion">Scholar’s record · not a verified event</p></div>}</section>
    </div></>}
  </main>;
}