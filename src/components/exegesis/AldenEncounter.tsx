import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, RotateCcw, Undo2, Feather, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ALDEN_NODES, ALDEN_EDGES, horizonOf, speakerOf, speechParts, type EncounterState } from '@/lib/alden-encounter';
import { beginScholarEncounter, currentFrame, touchScholarTopic, stepBackScholar, recordScholarPassage } from '@/lib/alden-scholar';
import { AldenScholarFolio } from './AldenScholarFolio';

function AldenPlate() {
  return <svg viewBox="0 0 180 260" role="img" aria-label="Alden, a quarry worker with a wedge in his hand" className="alden-plate">
    <path d="M5 225 40 198 66 211 103 175 172 213M0 241 58 220 99 235 180 219" fill="none" stroke="var(--indigo)" strokeWidth="1"/>
    <g fill="var(--ink)" stroke="var(--ink)" strokeWidth="1.2">
      <path d="M67 87 54 96 43 140 56 150 69 120 66 180 112 181 108 119 129 151 141 144 125 100 105 86Z"/>
      <path d="M69 180 68 225 59 242 80 242 89 193 96 231 96 243 121 243 110 226 111 180Z"/>
      <path d="M74 74 76 91 98 92 103 72"/>
      <path d="M66 51Q66 25 90 25Q113 27 111 54L105 77 91 85 72 71Z" fill="var(--paper)"/>
      <path d="M64 49Q56 17 88 17Q117 13 116 48L105 43 101 31 77 37 73 55Z"/>
      <path d="M77 60 83 60M96 57 102 58M90 60 88 70 93 71M85 77 98 75" fill="none"/>
      <path d="M54 146 47 160 41 157 44 142M133 148 145 163 151 157 143 140" fill="var(--paper)"/>
      <path d="M145 155 155 176 161 146Z" fill="var(--indigo)"/>
    </g>
    <g fill="none" stroke="var(--paper)" strokeWidth=".7"><path d="M69 102 90 113 108 100M76 114 73 166M95 120 98 169M79 184 75 215M100 183 104 219"/>{Array.from({length:9},(_,i)=><path key={i} d={`M${61+i*5} 143 l-3 22`}/>)}</g>
    <path d="M12 249H168" stroke="var(--ink)"/><text x="90" y="257" textAnchor="middle" className="alden-plate-caption">I · THE QUARRYMAN</text>
  </svg>;
}

function EnergyGraph({state}:{state:EncounterState}) {
  const top=new Set(horizonOf(state).map(n=>n.id));
  return <svg viewBox="-10 -5 1400 1020" role="img" aria-label={`Live attention network, ${ALDEN_NODES.length} nodes and their directed connections`} className="alden-network">
    <defs><marker id="alden-arrow" viewBox="0 0 10 10" refX="12" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 10 5 0 10" fill="var(--indigo)"/></marker></defs>
    {ALDEN_EDGES.map((e,i)=> {
      const from=ALDEN_NODES.find(n=>n.id===e.from),to=ALDEN_NODES.find(n=>n.id===e.to);
      if(!from||!to)return null;
      return <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={e.mode==='constitutive'?'var(--indigo)':'var(--ink)'} strokeWidth={e.mode==='constitutive'?1.7:.8} strokeDasharray={e.mode==='associative'?'3 4':undefined} opacity={.12+(state.energy[e.from]??0)*.65} markerEnd="url(#alden-arrow)"/>;
    })}
    {ALDEN_NODES.map(n=> {
      const value=state.energy[n.id]??0,active=top.has(n.id),touched=n.id===state.touched;
      return <g key={n.id} className="alden-graph-node"><title>{`${n.label}: ${value.toFixed(3)} activation · ${n.conductance.toFixed(2)} conductance`}</title>
        <circle cx={n.x} cy={n.y} r={8+value*16} fill={active?'var(--vermilion)':'var(--indigo)'} fillOpacity={.07+value*.35}/>
        <circle cx={n.x} cy={n.y} r={3+value*5} fill={active?'var(--vermilion)':'var(--indigo)'}/>
        {touched&&<circle cx={n.x} cy={n.y} r={12+value*16} fill="none" stroke="var(--vermilion)" strokeWidth="1"/>}
        <text x={n.x} y={n.y+32} textAnchor="middle" fill={active?'var(--vermilion)':'var(--ink)'} className="alden-graph-label">{n.label}</text>
      </g>;
    })}
  </svg>;
}

export function AldenEncounter() {
  const [session,setSession]=useState(beginScholarEncounter);
  const {attention:state,passage}=currentFrame(session);
  const history=session.frames.map(frame=>({id:frame.passage.id,turn:frame.attention.turn,words:speakerOf(frame.attention).words,label:speakerOf(frame.attention).label,touched:ALDEN_NODES.find(n=>n.id===frame.attention.touched)?.label}));
  const current=speakerOf(state),horizon=horizonOf(state);
  const touch=(id:string)=>setSession(old=>touchScholarTopic(old,id));
  const recorded=session.records.some(r=>r.nodeId===passage.nodeId&&r.quote===passage.quote);
  const reset=()=>setSession(beginScholarEncounter());
  return <main className="alden-page">
    <header className="alden-header"><Link to="/amnesiac" className="font-display text-lg">EXEGESIS</Link><span className="alden-eyebrow">Encounter studies · I</span><Button variant="ghost" size="icon" asChild title="Return to the world"><Link to="/amnesiac" aria-label="Return to the world"><ArrowLeft/></Link></Button></header>
    <div className="alden-heading"><div><p className="alden-eyebrow text-vermilion">The Alden Test</p><h1>Alden</h1><p className="text-lg italic text-muted-foreground">At the edge of the quarry, before the day’s work.</p></div><div className="alden-navigation"><Button variant="outline" onClick={()=>setSession(stepBackScholar)} disabled={session.frames.length<2} title="Step back to the previous conversation screen"><Undo2/> Step Back</Button><Button variant="ghost" onClick={reset} title="Reset encounter and clear the study notebook"><RotateCcw/> Reset</Button></div></div>
    <div className="alden-encounter-grid">
      <aside className="alden-resident"><AldenPlate/><p className="alden-eyebrow">Quarry worker</p><p className="mt-2 italic text-muted-foreground">Stone dust on his coat.<br/>A split wedge in his hand.</p><p className="alden-fixture-note">Isolated study · authored resident &amp; topology</p></aside>
      <section className="alden-conversation" aria-label="Conversation with Alden">
        <div className="alden-section-heading"><h2>Alden says</h2><span className="alden-eyebrow">{String(state.turn).padStart(2,'0')}</span></div>
        <div key={state.turn} className="alden-utterance" aria-live="polite" aria-atomic="true">
          {speechParts(current.words).map((p,i)=>p.target?<Button key={i} variant="link" className="alden-word" onClick={()=>{if(p.target)touch(p.target);}}>{p.text}</Button>:<span key={i}>{p.text}</span>)}
        </div>
        {!speechParts(current.words).some(p=>p.target)&&<p className="alden-silence">He lets the subject rest.</p>}
        <Button variant="outline" className="alden-record-action" disabled={recorded} onClick={()=>setSession(recordScholarPassage)}>{recorded?<Check/>:<Feather/>}{recorded?'Recorded in Notebook':'Record testimony'}</Button>
        {history.length>1&&<section className="alden-history" aria-label="Earlier conversation"><h3 className="alden-eyebrow">The conversation so far</h3><ol>{history.slice(0,-1).reverse().map(entry=><li key={entry.id}><div className="alden-history-meta"><span>{String(entry.turn).padStart(2,'0')} · {entry.label}</span>{entry.touched&&<span>You mentioned {entry.touched}</span>}</div><p>{speechParts(entry.words).map(p=>p.text).join('')}</p></li>)}</ol></section>}
      </section>
      <aside className="alden-horizon" aria-label="Active horizon"><div className="alden-section-heading"><h2>Active horizon</h2><span className="alden-eyebrow">5 slots</span></div><ol>{horizon.map((n,i)=><li key={n.id}><div className="alden-slot-label"><span className="alden-slot-number">0{i+1}</span><span>{n.label}</span><span className="alden-energy-number">{(state.energy[n.id]??0).toFixed(3)}</span></div><svg viewBox="0 0 240 3" preserveAspectRatio="none" className="alden-energy-bar" aria-hidden="true"><rect width="240" height="3" fill="var(--paper-deep)"/><rect width={(state.energy[n.id]??0)*240} height="3" fill={i===0?'var(--vermilion)':'var(--indigo)'}/></svg></li>)}</ol><div className="alden-stimulus"><p className="alden-eyebrow">Last touch</p><p>{ALDEN_NODES.find(n=>n.id===state.touched)?.label??'First greeting'}</p></div></aside>
    </div>
    <AldenScholarFolio key={session.frames[0]?.passage === passage && session.serial===0?'opening':'study'} session={session} onTouch={touch}/>
    <section className="alden-topology" aria-label="Attention topology"><div className="alden-section-heading"><h2>Attention topology</h2><span className="alden-eyebrow">{ALDEN_NODES.length} nodes · Turn {state.turn}</span></div><div className="alden-graph-layout"><div className="alden-network-scroll" tabIndex={0} role="region" aria-label="Attention network drawing"><EnergyGraph state={state}/></div><aside className="alden-network-key"><p><span className="alden-key-dot"/>Foreground</p><p><span className="alden-key-dot dormant"/>Background</p><hr/><p className="text-indigo">Constitutive ━</p><p>Instrumental ─</p><p>Associative ┄</p></aside></div></section>
  </main>;
}