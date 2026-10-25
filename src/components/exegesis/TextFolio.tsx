import { createContext, useContext, useState } from 'react';
import type { AmnesiacState, Community } from '@/lib/amnesiac';
import { addressLabel, calculateIntelligibility, playerCommunity, sourceForm, textOf, type IntelligibilityResult } from '@/lib/community-text';
import { inspectReading, type RecursiveReading } from '@/lib/recursive-reading';
export const ManuscriptReadingContext = createContext<((communityId: string, reading: RecursiveReading) => void) | null>(null);

export function IntelligibilityNote({ result }: { result?: IntelligibilityResult | undefined }) {
  if (!result) return null;
  return <div className="mt-2 border-l border-indigo/40 pl-3 text-sm" aria-label="Intelligibility">
    <p className="font-display text-indigo">{result.degreeLabel} · {(result.score * 100).toFixed(1)}%</p>
    {result.semanticFalseMatches.map(c => <p key={c.word} className="mt-1 italic text-vermilion">⌁ “{c.word}”: {c.meaningInA} / {c.meaningInB} — apparent agreement, different meanings.</p>)}
  </div>;
}
export function TextFolio({ s, community }: { s: AmnesiacState; community: Community }) {
  const [q, setQ] = useState('');
  const text = textOf(community), home = playerCommunity(s);
  const changed = text.passages.map((p, i) => ({ p, i })).filter(({ p }) => p.transmissionLog.length);
  const listed = q.trim() ? text.passages.map((p, i) => ({ p, i })).filter(({ p }) => `${p.currentForm} ${addressLabel(p.sourceAddress)}`.toLowerCase().includes(q.toLowerCase())).slice(0, 20)
    : [...changed.slice(-12).reverse(), ...text.passages.map((p, i) => ({ p, i })).filter(({ p }) => !p.transmissionLog.length).slice(0, 3)];
  return <details className="mt-4 border-t border-ink/20 pt-3">
    <summary className="label cursor-pointer text-indigo">The manuscript of {community.name} · {(text.overallDivergence * 100).toFixed(2)}% divergence</summary>
    <p className="label mt-2">{text.passages.length} passages · {changed.length} changed leaves · {text.passages.filter(p => p.currentForm === '[lost]').length} lacunae</p>
    {home && home.id !== community.id && <IntelligibilityNote result={calculateIntelligibility(home, community)} />}
    <input className="field mt-3" aria-label="Search community passages" placeholder="Find a word or folio…" value={q} onChange={e => setQ(e.target.value)} />
    <div className="mt-3 space-y-3">{listed.map(({ p, i }) => <details key={p.localId ?? i}>
      <summary className="cursor-pointer text-sm text-indigo">{addressLabel(p.sourceAddress)}{p.sacred ? ' · sacred' : ''} · {(p.divergenceScore * 100).toFixed(1)}%</summary>
      <p className="mt-2 whitespace-pre-line font-display">{p.currentForm}</p>
      {p.sourceAddress && <details className="mt-2 text-sm"><summary className="cursor-pointer text-muted-foreground">Source leaf</summary><p className="mt-1 italic">{sourceForm(p.sourceAddress)}</p></details>}
      {p.semanticLayer.map(e => <p key={e.word} className="mt-2 text-sm text-vermilion">“{e.word}” · {e.sourceDenotation} → {e.localDenotation} · tick {e.divergedAt}</p>)}
      <ol className="mt-2 space-y-2 border-l border-ink/30 pl-3 text-sm">{p.transmissionLog.map((m, n) => <li key={n}><p className="label">Tick {m.tick} · {m.kind} · {m.cause}</p><p className="text-muted-foreground">{m.before || '[no preceding leaf]'}</p><p>→ {m.after}</p></li>)}</ol>
      <ReadingPasses community={community} index={i} tick={s.world?.ticks ?? 0} />
    </details>)}</div>
  </details>;
}
function ReadingPasses({ community, index, tick }: { community: Community; index: number; tick: number }) {
  const [open, setOpen] = useState(false);
  const retain = useContext(ManuscriptReadingContext);
  // Explicit inspection is the only trigger; collapsed leaves do not run lenses.
  const r = open ? inspectReading(community, index, tick) : null;
  return <details className="mt-2" onToggle={e => { const opened = e.currentTarget.open; setOpen(opened); if (opened) { const reading = inspectReading(community, index, tick); if (reading) retain?.(community.id, reading); } }}><summary className="label cursor-pointer">Read through the lenses</summary>
    {r?.passes.map(pass => <div key={pass.kind} className="mt-2 text-sm"><p className="label text-indigo">{pass.kind} · tick {pass.tick}</p>
      <p className="whitespace-pre-line text-muted-foreground">{pass.input}</p><p className="mt-1">{[...pass.output.relationships, ...pass.output.principles, ...pass.output.obligations, ...pass.output.characterTraits, ...pass.output.mythicAccretions].join(' · ') || pass.output.keywords.join(' · ')}</p></div>)}
  </details>;
}