import { codexCitation } from '@/lib/codex';
import { DerivationPanel } from './Derivation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { characterName, type AmnesiacState } from '@/lib/amnesiac';
import { openDispute, resolveDispute, PLAYER_ID, type Dispute, type Stance } from '@/lib/dispute';
import { adjournCouncil, councilRecord, councilRound, firmness, openCouncil, rememberCouncil, PLAYER_MOVES, speakersOf, type Council, type PlayerMove } from '@/lib/council';
import { Figure } from './Portrait';
import { IntelligibilityNote } from './TextFolio';
import { councilJurisdictions, councilRegisterConflict, demarcateCouncil } from '@/lib/council-jurisdiction';
import { REGIME_LABELS } from '@/lib/cultural-apparatus';
import type { PhraseRegime } from '@/lib/phrase-regimes';

const PRESETS = ['Why does this matter to you?', 'Who would lose most?', 'Whom do you trust here?'];

/** A council that keeps turning: you speak or act, then every participant takes a turn, until you rule or adjourn. */
export function DisputeFolio({ s, setS, askerId, questionId, onClose }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; askerId: string; questionId: string; onClose: () => void }) {
  // The scene is fixed when opened, so the world never shifts while the council sits.
  const [d] = useState<Dispute | null>(() => openDispute(s, askerId, questionId));
  const [council, setCouncil] = useState<Council | null>(() => d ? openCouncil(d) : null);
  const [own, setOwn] = useState(''), [to, setTo] = useState<string>(''), [decree, setDecree] = useState('');
  const [done, setDone] = useState<string[] | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [council?.log.length, done]);
  const community = s.world?.communities.find(g => g.id === d?.communityId);
  const nameOf = (id: string) => { const c = s.characters.find(x => x.id === id); return c ? characterName(c, 0) : 'A neighbour'; };

  const play = (move: PlayerMove, said = '') => {
    if (!d || !council || (move === 'ask' && !said.trim())) return;
    setCouncil(councilRound(s, d, council, move, said, to || undefined)); setOwn('');
  };
  const rule = (stance: Stance) => {
    if (!d || !council) return;
    const pledged = council.pledges.length ? ` Pledged in council: ${council.pledges.join('; ')}.` : '';
    const remembered = rememberCouncil(s, d, council);
    const base = council.round ? { ...remembered, journal: [...s.journal, councilRecord(s, d, council, false)] } : remembered;
    const r = resolveDispute(base, d, stance, decree.trim() ? decree.trim() + pledged : pledged.trim());
    setS(r.state); setDone(r.reactions);
  };
  const adjourn = () => { if (d && council && !done) setS(adjournCouncil(s, d, council)); onClose(); };

  return <Dialog open onOpenChange={o => { if (!o) adjourn(); }}>
    <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto bg-paper">
      <DialogTitle className="font-display text-2xl">A council in {community?.name ?? 'the settlement'}</DialogTitle>
      <DialogDescription className="label">Round {council?.round ?? 0} · {codexCitation(s, d?.question.citation.cite ?? '', community?.id)} · the world holds still while the council sits</DialogDescription>
      {!d || !council ? <p className="text-muted-foreground">This matter has already been settled.</p> : <div className="space-y-4">
        <IntelligibilityNote result={d.intelligibility} />
        {!!d.intelligibility?.semanticFalseMatches.length && <p className="text-sm italic text-vermilion">The arbiter’s note: this may be a quarrel over meanings, not interests. A ruling without clarification may not hold.</p>}
        <div className="flex flex-wrap gap-4">{speakersOf(d).map(id => { const c = s.characters.find(x => x.id === id); const f = firmness(council, id); return c && <div key={id} className="flex items-center gap-2">
          <div className="w-10"><Figure c={c} /></div><div><p className="font-display">{nameOf(id)}</p><p className="label">{f > 0 ? `digging in · ${f}` : f < 0 ? `ready to yield · ${-f}` : 'undecided'}</p></div></div>; })}</div>
        <ol className="space-y-3" aria-label="The council so far">{council.log.map((l, i) => <li key={i} className={l.speakerId === PLAYER_ID ? 'border-l-2 border-ink pl-3 text-sm' : `border-l-2 pl-3 ${l.kind === 'action' ? 'border-vermilion' : l.kind === 'question' ? 'border-indigo' : 'border-ink/30'}`}>
          <p className="label">{l.round === 0 ? 'Opening' : `Round ${l.round}`} · {l.speakerId === PLAYER_ID ? 'You' : `${nameOf(l.speakerId)} · ${l.kind === 'action' ? 'acts' : l.kind === 'question' ? 'asks' : 'speaks'}`}</p>
          <p className={l.speakerId === PLAYER_ID ? '' : 'text-lg leading-snug'}>{l.text}</p>{l.citation && <p className="label mt-1 text-indigo">{codexCitation(s, l.citation, community?.id)}</p>}{l.warning && <p className="label mt-1 text-vermilion" role="note">⚠ {l.warning}</p>}</li>)}</ol>
        <details className="text-sm"><summary className="label cursor-pointer">Trace each speaker's position</summary>{speakersOf(d).map(id => { const c = s.characters.find(x => x.id === id); return c && <div key={id}><p className="font-display mt-2">{nameOf(id)}</p><DerivationPanel s={s} c={c} /></div>; })}</details>
        <details className="space-y-2 border-t border-ink/20 pt-3 text-sm"><summary className="cursor-pointer text-indigo">Which kind of question is being judged?</summary>
          <p className="mt-2">{d.question.text}</p>
          {councilJurisdictions(s, d).map(a => <div key={`${a.residentId}:${a.nodeId}`} className="border-l border-indigo pl-3"><p className="label">{nameOf(a.residentId)} · {REGIME_LABELS[a.utterance.intent]} · {a.warrant.verdict}</p><p>{a.claim}</p></div>)}
          {!councilJurisdictions(s, d).length && <p className="italic text-muted-foreground">No held cultural account is grounded in the events relevant to this case.</p>}
          {councilRegisterConflict(s, d).map((conflict, i) => <p key={i} className="label text-indigo">{conflict.kind === 'plural-registers' ? 'Different registers remain in play.' : conflict.kind === 'ordinary-disagreement' ? 'A disagreement within one register.' : 'No shared subject established.'}</p>)}
          <label className="label block">Demarcate this question<select aria-label="Council jurisdiction" className="field mt-1 w-full" value={council.jurisdiction?.regime ?? ''} disabled={!!done} onChange={e => { const regime = e.target.value as PhraseRegime; if (regime in REGIME_LABELS) setCouncil(demarcateCouncil(council, regime, d.question.text)); }}><option value="" disabled>Leave jurisdiction open</option>{(Object.keys(REGIME_LABELS) as PhraseRegime[]).map(regime => <option key={regime} value={regime}>{REGIME_LABELS[regime]}</option>)}</select></label>
          {council.jurisdiction && <p role="status" className="text-xs text-indigo">{REGIME_LABELS[council.jurisdiction.regime]} for this question; no speaker is excluded.</p>}
        </details>
        {done ? <section className="space-y-2 border-t border-ink/20 pt-3" aria-label="Reactions">
          <p className="label">The ruling is given</p>
          {done.map((r, i) => <p key={i} className="italic text-indigo">{r}</p>)}
          <p className="text-sm text-muted-foreground">They will remember this, and so will those they tell.</p>
          <Button className="btn-ink" onClick={onClose}>Close the folio</Button>
        </section> : <section className="space-y-3 border-t border-ink/20 pt-3" aria-label="Your turn">
          <p className="label">Your turn — speak or act, and each of them will answer in turn</p>
          <label className="label flex items-center gap-2">Speak to
            <select className="field w-auto" value={to} onChange={e => setTo(e.target.value)} aria-label="Speak to">
              <option value="">the whole council</option>{speakersOf(d).map(id => <option key={id} value={id}>{nameOf(id)}</option>)}</select></label>
          <div className="flex flex-wrap gap-2">{PRESETS.map(q => <Button key={q} size="sm" variant="outline" onClick={() => play('ask', q)}>{q}</Button>)}</div>
          <div className="flex gap-2"><input className="field" aria-label="Your own question" placeholder="Ask or say something of your own…" value={own} onChange={e => setOwn(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') play('ask', own); }} />
            <Button variant="outline" disabled={!own.trim()} onClick={() => play('ask', own)}>Ask</Button></div>
          <div className="flex flex-wrap gap-2">{PLAYER_MOVES.map(m => <Button key={m.move} size="sm" variant="ghost" className="btn-ghost" onClick={() => play(m.move)}>{m.label}</Button>)}</div>
          <details className="border-t border-ink/20 pt-3"><summary className="label cursor-pointer">Give a ruling and end the council</summary>
            <textarea className="field mt-2" rows={2} aria-label="Your decree" placeholder="Write the ruling in your own words (optional), then choose whom it favours." value={decree} onChange={e => setDecree(e.target.value)} />
            <div className="mt-2 flex flex-wrap gap-2">{d.options.map(o => <Button key={o.stance} className={o.stance === 'asker' ? 'btn-ink' : ''} variant={o.stance === 'asker' ? 'default' : 'outline'} onClick={() => rule(o.stance)}>{o.label}</Button>)}</div>
          </details>
          <Button variant="ghost" onClick={adjourn}>Adjourn without a ruling</Button>
        </section>}
        <div ref={end} />
      </div>}
    </DialogContent>
  </Dialog>;
}
