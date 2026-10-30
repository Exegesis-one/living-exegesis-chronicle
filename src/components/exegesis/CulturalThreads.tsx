import { Button } from '@/components/ui/button';
import { characterName, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { adoptedReplicators, ancestryOf, originDescription, renderReplicator } from '@/lib/replicators';
import { identityClusters } from '@/lib/clustering';
import { useState } from 'react';
export function CulturalThreads({ s, c, onAsk, onOpen }: { s: AmnesiacState; c: CharacterCard; onAsk?: (question: string) => void; onOpen?: ((id: string) => void) | undefined }) {
  const [expanded, setExpanded] = useState(false);
  const nodes = adoptedReplicators(s, c).sort((a, b) => Number(!!c.cultural?.positions[b.id]?.fromId) - Number(!!c.cultural?.positions[a.id]?.fromId) || b.generation - a.generation); if (!nodes.length) return null;
  const cluster = c.communityId ? identityClusters(s, c.communityId).find(g => g.memberIds.includes(c.id)) : undefined;
  return <section className="mt-8 border-t border-ink/20 pt-4" aria-label="Transmitted practices">
    <h3 className="font-display text-xl">Cultural horizons</h3>
    <p className="label mt-1">{nodes.length} living threads · {new Set(nodes.map(n => n.domain)).size} kinds of understanding</p>
    {cluster && <p className="mt-2 text-sm text-indigo">Works and family ties with {cluster.memberIds.filter(id => id !== c.id).map(id => characterName(s.characters.find(p => p.id === id) ?? { id, entries: [] }, 0)).join(', ')} · {cluster.trades.join(', ')}</p>}
    <div className="mt-3 space-y-4">{(expanded ? nodes : nodes.slice(0, 6)).map(n => {
      const pos = c.cultural?.positions[n.id]; const source = s.characters.find(p => p.id === pos?.fromId);
      const rejected = s.characters.filter(p => p.diedAt === undefined && p.communityId === c.communityId && (p.cultural?.positions[n.id]?.rejection ?? 0) > 0.2);
      return <div key={n.id} className="border-l-2 border-indigo/30 pl-3">
        <p className="label">{n.domain} · {n.generation ? `transmission ${n.generation}` : 'first recorded form'}{n.parentIds.length > 1 ? ` · ${n.parentIds.length} joined threads` : ''}</p>
        <p className="mt-1 italic">{renderReplicator(s, n)}</p>
        {source && <Button variant="link" size="sm" className="h-auto px-0 text-indigo" onClick={() => onOpen?.(source.id)}>Received from {characterName(source, 0)}</Button>}
        {!!rejected.length && <p className="mt-1 text-sm text-vermilion">Rejected by {rejected.map(p => characterName(p, 0)).join(', ')}</p>}
        <details className="mt-2 text-sm"><summary className="label cursor-pointer">Trace the transmission</summary>
          <p className="mt-2">{originDescription(s, n)}</p>
          {n.domain === 'etiology' && <p className="text-vermilion">Retold explanation · not established cause</p>}
          <ol className="mt-2 space-y-2">{ancestryOf(s, n).map(a => <li key={a.id}><span className="label">Tick {a.tick} · {characterName(s.characters.find(p => p.id === a.contributorId) ?? { id: a.contributorId, entries: [] }, 0)}</span><p>{renderReplicator(s, a)}</p>{a.extinctAt !== undefined && <p className="label text-vermilion">No living holder · tick {a.extinctAt}</p>}</li>)}</ol>
          <p className="label mt-2">Fidelity {Math.round(n.fidelity * 100)}% · prestige {Math.round(n.prestige * 100)}% · salience {Math.round(n.salience * 100)}%</p>
        </details>
        {onAsk && <Button variant="outline" size="sm" className="mt-2" onClick={() => onAsk(`What practices do you keep? ${renderReplicator(s, n)}`)}>Ask about this practice</Button>}
      </div>;
    })}</div>
    {nodes.length > 6 && <Button variant="outline" size="sm" className="mt-4" onClick={() => setExpanded(v => !v)}>{expanded ? 'Show fewer threads' : `Show all ${nodes.length} threads`}</Button>}
  </section>;
}