import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { characterName, type AmnesiacState } from '@/lib/amnesiac';
import { ATTENDING_CONDITIONS_ORDERED, CONDITION_EVIDENCE_REQUIREMENTS, attendingOf, attendingProgress, deriveAttendingStage, toDismantlingDisplay } from '@/lib/attending';
import { dismantlingEntries, investigateLayer, type SettlementInquiry } from '@/lib/settlement-inquiries';
import { culturalAccount, SCHOLAR_MOVES } from '@/lib/cultural-apparatus';
import { scholarQuestion } from '@/lib/scholar-speech';

/** The unsettled ledger: each lead is an arrangement to take apart, not a quest to complete. */
export function FieldNotes({ s, setS, communityId, onFollow }: { s: AmnesiacState; setS?: (s: AmnesiacState) => void; communityId?: string; onFollow: (lead: SettlementInquiry) => void }) {
  const [note, setNote] = useState<string>();
  const dev = attendingOf(s);
  const all = dismantlingEntries(s);
  const entries = communityId ? all.filter(e => e.communityId === communityId) : all;
  const name = (id: string) => s.world?.communities.find(g => g.id === id)?.name ?? 'elsewhere';
  const progress = attendingProgress(dev, all);
  return <section className="space-y-4" aria-label="Open inquiries">
    <h2 className="font-display text-2xl">Where the reaching stopped</h2>
    {!entries.length && <p className="text-sm italic text-muted-foreground">No unresolved account has surfaced here yet.</p>}
    {note && <p className="label text-vermilion" role="status">{note}</p>}
    {!!s.scholarJudgments?.length && <section aria-label="Scholar judgments" className="space-y-2 border-b border-ink/20 pb-3"><h3 className="font-display text-lg">Readings held open</h3>
      {s.scholarJudgments.filter(j => !communityId || s.characters.find(c => c.id === j.residentId)?.communityId === communityId).slice(-12).reverse().map(j => {
        const keeper = s.characters.find(c => c.id === j.residentId && c.diedAt === undefined);
        const account = keeper ? culturalAccount(s, keeper, j.nodeId) : undefined;
        return <article key={j.id} className="border-l border-indigo pl-3 text-sm"><p className="label text-indigo">{SCHOLAR_MOVES.find(m => m.move === j.move)?.label} · tick {j.tick}</p><p>{j.note || 'No conclusion forced.'}</p>{account && keeper ? <Button size="sm" variant="ghost" className="h-auto max-w-full whitespace-normal px-0 text-left" onClick={() => onFollow({ id: j.id, kind: 'Missing origins', question: scholarQuestion(j, account.title), detail: j.claim, residentId: j.residentId, communityId: keeper.communityId ?? '', weight: 0 })}>Return to the keeper →</Button> : <p className="text-xs italic text-muted-foreground">The keeper or their holding is no longer available.</p>}</article>;
      })}
    </section>}
    {entries.map(e => {
      const d = toDismantlingDisplay(e, dev.conditionsDiscovered, all, name);
      const c = s.characters.find(x => x.id === e.residentId);
      return <article key={e.id} className="space-y-1 border-l-2 border-vermilion pl-3" aria-label={e.title}>
        <div className="flex items-baseline justify-between gap-2"><p className="break-words font-display text-base leading-snug">{d.title}</p><p className="label shrink-0 text-indigo">{d.status}</p></div>
        <p className="label">Ground: {d.ground}</p>
        <p className="text-xs">{d.practice}</p>
        {d.myth && <p className="text-xs italic text-indigo">{d.myth}</p>}
        <p className="label pt-1">Taking the arrangement apart</p>
        <ul className="space-y-0.5 text-xs">{d.layers.map(l => <li key={l.depth} className="flex gap-1">
          <span aria-hidden className="w-6 shrink-0 font-mono">{l.state === 'investigated' ? '[x]' : l.state === 'visible' ? '[ ]' : '[~]'}</span>
          {l.state === 'hidden' ? <span className="italic text-muted-foreground">{l.label} — attending depth required —</span>
            : l.state === 'visible' && setS ? <button type="button" className="text-left underline decoration-dotted underline-offset-2 hover:text-vermilion" onClick={() => { const r = investigateLayer(s, e.id, l.depth); setS(r.state); setNote([r.discovered && `Your attending deepens: ${r.discovered.toLowerCase()}.`, r.recognized].filter(Boolean).join(' ') || undefined); }}>{l.label} — {l.description}</button>
            : <span>{l.label} — {l.description}</span>}
        </li>)}</ul>
        {d.reachingStopped && <p className="text-xs text-vermilion"><span className="label">Where the reaching stopped: </span>{d.reachingStopped}</p>}
        {d.crossDomain && <p className="text-[11px] text-indigo">{d.crossDomain}</p>}
        <Button size="sm" variant="ghost" className="h-auto max-w-full whitespace-normal px-0 text-left" onClick={() => { const lead = { id: e.id, kind: 'Missing origins' as const, question: e.question, detail: e.practice, residentId: e.residentId, communityId: e.communityId, weight: 0 }; onFollow(lead); }}>Attend to {c ? characterName(c, 0) : 'a resident'} →</Button>
      </article>;
    })}
    <div className="space-y-1 border-t border-ink/30 pt-2" aria-label="Attending quality">
      <p className="label">The scholar’s attending quality · stage {deriveAttendingStage(dev)} of 7</p>
      <ul className="text-xs">{ATTENDING_CONDITIONS_ORDERED.map(k => <li key={k}><span className="font-mono">{dev.conditionsDiscovered.includes(k) ? '[x]' : '[ ]'}</span> {CONDITION_EVIDENCE_REQUIREMENTS[k].reads}</li>)}</ul>
      {progress && <p className="text-xs italic text-muted-foreground">{progress}</p>}
    </div>
  </section>;
}
