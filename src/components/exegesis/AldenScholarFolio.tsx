import { useState } from 'react';
import { BookOpen, CornerUpLeft, Feather, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ALDEN_NODES } from '@/lib/alden-encounter';
import { chronicleOf, type AldenPassage, type ScholarEncounter } from '@/lib/alden-scholar';

export function AldenScholarFolio({ session, onTouch }: { session: ScholarEncounter; onTouch: (id: string) => void }) {
  const [source, setSource] = useState<AldenPassage | null>(null);
  const chronicle = chronicleOf(session);
  return <section className="alden-scholar-folio" aria-label="Scholar folio">
    <section aria-label="Scholar Notebook" className="alden-notebook">
      <div className="alden-section-heading"><h2><Feather size={17} /> Notebook</h2><span className="alden-eyebrow">Private · {session.discovered.length} topics</span></div>
      <nav aria-label="Discovered topics" className="alden-topics">
        {session.discovered.map(topic => <Button key={topic.id} variant="link" className="alden-topic" onClick={() => onTouch(topic.id)} title={`Return to ${ALDEN_NODES.find(n => n.id === topic.id)?.label ?? topic.id}`}><CornerUpLeft size={12}/>{ALDEN_NODES.find(n => n.id === topic.id)?.label ?? topic.id}</Button>)}
      </nav>
      <h3 className="alden-eyebrow">Recorded testimony</h3>
      {session.records.length === 0 ? <p className="alden-empty">No testimony recorded.</p> : <ol className="alden-records">{session.records.map(record => <li key={record.id} id={`note-${record.id}`}>
        <div className="alden-history-meta"><span>Alden · turn {String(record.turn).padStart(2, '0')}</span><span>{ALDEN_NODES.find(n => n.id === record.nodeId)?.label}</span></div>
        <blockquote>“{record.quote}”</blockquote>
      </li>)}</ol>}
    </section>
    <section aria-label="Chronicle" className="alden-chronicle-section">
      <div className="alden-section-heading"><h2><BookOpen size={17}/> Chronicle</h2><span className="alden-eyebrow">Provisional leaf</span></div>
      <article className="alden-chronicle" aria-label="Chronicle entry">
        <p className="alden-eyebrow text-vermilion">I · {chronicle.status}</p>
        <h3>{chronicle.title}</h3>
        {chronicle.entries.length === 0 ? <p className="alden-empty">This leaf has no sources yet.</p> : <>
          <p className="alden-chronicle-intro">At the quarry, Alden gave the following account. The Scholar collected {chronicle.entries.length === 1 ? 'one statement' : `${chronicle.entries.length} statements`}; no independent account has been collected.</p>
          <ol className="alden-chronicle-claims">{chronicle.entries.map(entry => <li key={entry.source.id}><span className="alden-eyebrow">{entry.subject}</span><p>Alden said: “{entry.source.quote}” <Button variant="link" className="alden-citation" onClick={() => setSource(entry.source)} aria-label={`Read source ${entry.number}`}>[{entry.number}]</Button></p></li>)}</ol>
        </>}
        <footer className="alden-eyebrow">Collected &amp; arranged by the Scholar · Alden study</footer>
      </article>
      {source && <aside className="alden-source" aria-label="Source testimony" tabIndex={-1}>
        <div className="alden-section-heading"><h3>Source testimony</h3><Button variant="ghost" size="icon" aria-label="Close source" title="Close source" onClick={() => setSource(null)}><X/></Button></div>
        <p className="alden-eyebrow">{source.observer} · conversation turn {source.turn}</p>
        <blockquote>“{source.quote}”</blockquote><p className="text-muted-foreground italic">{source.context}.</p>
        <Button variant="link" className="alden-topic" onClick={() => onTouch(source.nodeId)}><CornerUpLeft size={14}/> Return to {ALDEN_NODES.find(n => n.id === source.nodeId)?.label}</Button>
      </aside>}
    </section>
  </section>;
}