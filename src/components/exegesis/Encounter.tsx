import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { characterName, type AmnesiacState, type CommunityTopic } from '@/lib/amnesiac';
import { askOwnQuestion } from '@/lib/dispute';
import { lendAHand } from '@/lib/encounter';
import { Figure } from './Portrait';
import { playerCommunity } from '@/lib/community-text';
import { interactionBetween } from '@/lib/text-interactions';
import { IntelligibilityNote } from './TextFolio';

export interface EncounterTarget { communityId: string; residentId: string; topic: CommunityTopic }

/** A visit you can see: the resident answers, and you can carry the conversation on. */
export function Encounter({ s, setS, target, onClose }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; target: EncounterTarget; onClose: () => void }) {
  const c = s.characters.find(x => x.id === target.residentId);
  const community = s.world?.communities.find(g => g.id === target.communityId);
  const [lines, setLines] = useState<string[]>(() => []);
  const [own, setOwn] = useState('');
  const opened = useRef(false);
  const topic = (t: CommunityTopic) => {
    const q = t === 'work' ? 'What has your work taught you?' : t === 'custom' ? 'What customs do you follow?' : 'Hello';
    const r = askOwnQuestion(s, target.residentId, q);
    setS(r.state); setLines(l => [...l, r.reply]);
  };
  useEffect(() => { if (!opened.current) { opened.current = true; topic(target.topic); } }); // eslint-disable-line react-hooks/exhaustive-deps
  const ask = (q: string) => { if (!q.trim()) return; const r = askOwnQuestion(s, target.residentId, q); setS(r.state); setLines(l => [...l, `You: “${q.trim()}”`, r.reply]); setOwn(''); };
  const help = () => { const r = lendAHand(s, target.residentId); setS(r.state); setLines(l => [...l, r.reply]); };
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}>
    <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto bg-paper">
      <DialogTitle className="font-display text-2xl">{c ? characterName(c, 0) : 'A resident'}{community ? ` · ${community.name}` : ''}</DialogTitle>
      <DialogDescription className="label">A visit · everything said is written into the journal</DialogDescription>
      <IntelligibilityNote result={interactionBetween(s, playerCommunity(s)?.id, community?.id)} />
      {c && <div className="grid grid-cols-[4rem_1fr] gap-3"><div className="w-16"><Figure c={c} /></div>
        <div className="space-y-2">{lines.map((l, i) => <p key={i} className={l.startsWith('You:') ? 'text-sm' : 'text-lg leading-snug'}>{l}</p>)}</div></div>}
      <div className="flex flex-wrap gap-2 border-t border-ink/20 pt-3">
        <Button size="sm" variant="outline" onClick={() => topic('greeting')}>Sit at the table</Button>
        <Button size="sm" variant="outline" onClick={() => topic('work')}>Ask about work</Button>
        <Button size="sm" variant="outline" onClick={() => topic('custom')}>Ask about customs</Button>
        <Button size="sm" variant="outline" onClick={help}>Lend a hand</Button>
      </div>
      <div className="flex gap-2"><input className="field" aria-label="Ask your own question" placeholder="Ask something of your own…" value={own} onChange={e => setOwn(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ask(own); }} />
        <Button variant="outline" disabled={!own.trim()} onClick={() => ask(own)}>Ask</Button></div>
      <Button className="btn-ink" onClick={onClose}>Take your leave</Button>
    </DialogContent>
  </Dialog>;
}
