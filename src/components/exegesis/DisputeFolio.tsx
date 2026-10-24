import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { characterName, type AmnesiacState } from '@/lib/amnesiac';
import { askOwnQuestion, openDispute, resolveDispute, type Dispute, type Stance } from '@/lib/dispute';
import { Figure } from './Portrait';

/** A dispute in four turns: the petition, one interjection, the player's ruling, then each speaker's reaction. */
export function DisputeFolio({ s, setS, askerId, questionId, onClose }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; askerId: string; questionId: string; onClose: () => void }) {
  // The dispute is fixed when opened, so the scene never shifts while the player reads it.
  const [d] = useState<Dispute | null>(() => openDispute(s, askerId, questionId));
  const [turn, setTurn] = useState(1);
  const [own, setOwn] = useState(''), [replies, setReplies] = useState<string[]>([]);
  const [decree, setDecree] = useState(''), [reactions, setReactions] = useState<string[]>([]);
  const asker = s.characters.find(c => c.id === d?.askerId), other = s.characters.find(c => c.id === d?.interjectorId);
  const community = s.world?.communities.find(g => g.id === d?.communityId);
  const last = d?.interjection ? 2 : 1;
  const rule = (stance: Stance) => {
    if (!d) return;
    const r = resolveDispute(s, d, stance, decree);
    setS(r.state); setReactions(r.reactions); setTurn(4);
  };
  const ask = (q: string) => {
    if (!asker || !q.trim()) return;
    const r = askOwnQuestion(s, asker.id, q);
    setS(r.state); setReplies(x => [...x, `You: “${q.trim()}”`, r.reply]); setOwn('');
  };
  const Speaker = ({ id, label, children }: { id?: string | undefined; label: string; children: React.ReactNode }) => {
    const c = s.characters.find(x => x.id === id);
    return <div className="grid grid-cols-[3.5rem_1fr] gap-3 border-l-2 border-vermilion pl-3">
      <div className="w-14">{c && <Figure c={c} />}</div>
      <div><p className="label">{label}</p><p className="text-lg leading-snug">{children}</p></div>
    </div>;
  };
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}>
    <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto bg-paper">
      <DialogTitle className="font-display text-2xl">A dispute in {community?.name ?? 'the settlement'}</DialogTitle>
      <DialogDescription className="label">Turn {Math.min(turn, 4)} of 4 · {d?.question.citation.cite}</DialogDescription>
      {!d || !asker ? <p className="text-muted-foreground">This matter has already been settled.</p> : <div className="space-y-4">
        <Speaker id={asker.id} label={`Turn 1 · ${characterName(asker, 0)} petitions`}>{d.petition}</Speaker>
        {turn >= 2 && d.interjection && <Speaker id={other?.id} label={`Turn 2 · ${other ? characterName(other, 0) : 'A neighbour'} interjects`}>{d.interjection}</Speaker>}
        {turn <= last && <Button className="btn-ink" onClick={() => setTurn(turn === last ? 3 : turn + 1)}>{turn < last ? 'Let the neighbour speak' : 'Your turn'}</Button>}
        {turn === 3 && <section className="space-y-3 border-t border-ink/20 pt-3" aria-label="Your turn">
          <p className="label">Turn 3 · Your turn</p>
          {replies.map((r, i) => <p key={i} className={i % 2 ? 'italic text-indigo' : 'text-sm'}>{r}</p>)}
          <div className="flex flex-wrap gap-2">
            {['Why does this matter to you?', 'Who would lose most?', 'Whom do you trust here?'].map(q => <Button key={q} size="sm" variant="outline" onClick={() => ask(q)}>{q}</Button>)}
          </div>
          <div className="flex gap-2"><input className="field" aria-label="Your own question" placeholder="Ask your own question…" value={own} onChange={e => setOwn(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ask(own); }} />
            <Button variant="outline" disabled={!own.trim()} onClick={() => ask(own)}>Ask</Button></div>
          <label className="label block">Your decree (optional)<textarea className="field mt-1" rows={2} aria-label="Your decree" placeholder="Write the ruling in your own words, then choose whom it favours." value={decree} onChange={e => setDecree(e.target.value)} /></label>
          <div className="flex flex-wrap gap-2">{d.options.map(o => <Button key={o.stance} className={o.stance === 'asker' ? 'btn-ink' : ''} variant={o.stance === 'asker' ? 'default' : 'outline'} onClick={() => rule(o.stance)}>{o.label}</Button>)}</div>
        </section>}
        {turn === 4 && <section className="space-y-2 border-t border-ink/20 pt-3" aria-label="Reactions">
          <p className="label">Turn 4 · Each speaker answers</p>
          {reactions.map((r, i) => <p key={i} className="italic text-indigo">{r}</p>)}
          <p className="text-sm text-muted-foreground">They will remember this, and so will those they tell.</p>
          <Button className="btn-ink" onClick={onClose}>Close the folio</Button>
        </section>}
      </div>}
    </DialogContent>
  </Dialog>;
}
