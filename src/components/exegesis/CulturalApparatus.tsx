import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { AmnesiacState, CharacterCard } from '@/lib/amnesiac';
import { culturalAccount, recordScholarJudgment, scholarMoveAvailable, REGIME_LABELS, SCHOLAR_MOVES } from '@/lib/cultural-apparatus';
import { WikiLink } from './WikiLink';
import { askOwnQuestion } from '@/lib/dispute';
import { conversationOf, followUps } from '@/lib/followups';
import { scholarQuestion } from '@/lib/scholar-speech';
import { DialogueReply } from './DialogueReply';
import { heroOf } from '@/lib/encounter';

export function CulturalApparatus({ s, c, nodeId, setS }: { s: AmnesiacState; c: CharacterCard; nodeId: string; setS: (s: AmnesiacState) => void | Promise<void> }) {
  const account = culturalAccount(s, c, nodeId);
  const saved = s.scholarJudgments?.find(j => j.nodeId === nodeId && j.residentId === c.id);
  const [note, setNote] = useState(saved?.note ?? ''), [status, setStatus] = useState(''), [saving, setSaving] = useState(false);
  const memory = conversationOf(c);
  const spoken = memory?.thread?.kind === 'cultural' && memory.culturalExchange?.nodeId === nodeId ? memory : undefined;
  const canSpeak = c.diedAt === undefined && heroOf(s)?.id !== c.id;
  const speak = async (question: string) => {
    setSaving(true);
    try { await setS(askOwnQuestion(s, c.id, question).state); setStatus('Reading discussed.'); }
    catch { setStatus('The conversation could not be saved.'); }
    finally { setSaving(false); }
  };
  if (!account) return null;
  const percent = (n: number) => `${Math.round(n * 100)}%`;
  return <section aria-label="Cultural evidence trail" className="space-y-3 border-t border-ink/30 pt-4">
    <h3 className="font-display text-xl">Form, reason & afterlife</h3>
    <p className="label text-indigo">{REGIME_LABELS[account.utterance.intent]} · {account.utterance.modality} · {account.knowledge === 'remembered' ? 'Witnessed origin; interpretation separate' : account.knowledge}</p>
    <p className="text-sm leading-relaxed">{account.claim}</p>
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
      <div><dt className="label">Warrant</dt><dd>{account.warrant.verdict === 'unknown' ? 'Untested' : account.warrant.verdict}</dd></div>
      <div><dt className="label">Resonance</dt><dd>{percent(account.fitness.resonanceFitness)}</dd></div>
      <div><dt className="label">Recoverable geometry</dt><dd>{account.fitness.coherentBindings ? 'Source → form → keeper' : 'Broken source edge'}</dd></div>
      <div><dt className="label">Prestige</dt><dd>{percent(account.authority.prestige)}</dd></div>
      <div><dt className="label">Living keepers</dt><dd>{account.holders} · {account.rejections} rejections</dd></div>
      <div><dt className="label">Permission to speak</dt><dd>Not established</dd></div>
    </dl>
    {account.drift.map(text => <p key={text} className="text-xs italic text-vermilion">{text}</p>)}
    <details><summary className="cursor-pointer text-sm text-indigo">Trace down to the surviving ground</summary>
      <ol className="mt-3 space-y-3 border-l border-ink/30 pl-3 text-sm">{account.trace.map((step, i) => <li key={`${step.id}:${i}`}><p className="label text-indigo">{step.label}</p><p className={step.missing ? 'italic text-muted-foreground' : ''}>{step.text}</p>{step.cite && <p className="label text-muted-foreground">{step.cite}</p>}</li>)}</ol>
    </details>
    {!!account.alternatives.length && <div><h4 className="label">Other living bindings</h4><ul className="mt-2 space-y-2 text-sm">{account.alternatives.map(a => <li key={a.nodeId}><WikiLink term={{ entityId: a.residentId, text: a.name }} />: <WikiLink term={{ entityId: a.nodeId, text: a.text }} /></li>)}</ul></div>}
    <div className="space-y-2 border-t border-ink/20 pt-3">
      <label className="label block">Scholar’s reading<textarea aria-label="Scholar’s reading" className="field mt-1 w-full" rows={2} maxLength={500} value={note} onChange={e => setNote(e.target.value)} /></label>
      <div className="flex flex-wrap gap-2">{SCHOLAR_MOVES.map(({ move, label }) => <Button key={move} size="sm" variant={saved?.move === move ? 'default' : 'outline'} disabled={saving || !scholarMoveAvailable(account, move) || (['restore', 'dissolve', 'cultivate'].includes(move) && !note.trim())}
        onClick={async () => { setSaving(true); setStatus('Recording…'); try { await setS(recordScholarJudgment(s, c.id, nodeId, move, note)); setStatus(move === 'suspend' ? 'Uncertainty retained.' : `${label}: reading recorded.`); } catch { setStatus('The reading could not be saved.'); } finally { setSaving(false); } }}>{label}</Button>)}</div>
      {saved && <p className="text-xs text-indigo">Recorded: {SCHOLAR_MOVES.find(m => m.move === saved.move)?.label}{saved.note ? ` — ${saved.note}` : ''}</p>}
      {saved && canSpeak && <Button size="sm" variant="outline" disabled={saving} onClick={() => void speak(scholarQuestion(saved, account.title))}>Put your reading to the keeper</Button>}
      {status && <p role="status" className="label text-indigo">{status}</p>}
    </div>
    {spoken && <div className="space-y-2 border-l-2 border-vermilion pl-3" aria-label="Keeper response">
      <p className="text-xs text-indigo break-words">You: “{spoken.asked}”</p>
      <DialogueReply s={s} resident={c} text={spoken.reply} memory={spoken} active={canSpeak} onAsk={q => void speak(q)} />
      {canSpeak && <details><summary className="cursor-pointer text-sm text-indigo">Follow up</summary><div className="mt-2 flex flex-wrap gap-2">{followUps(s, c, spoken).map(f => <Button key={f.id} size="sm" variant="ghost" disabled={saving} className="h-auto max-w-full whitespace-normal text-left" onClick={() => void speak(f.question)}>{f.label}</Button>)}</div></details>}
    </div>}
  </section>;
}