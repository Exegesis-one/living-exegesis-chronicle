import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ASPECTS, pinEvidence, submitDeduction } from '@/lib/engine';
import type { Deduction, GameState } from '@/lib/game-types';
import { Pin, Check } from 'lucide-react';

export function Ledger({ s, setState }: { s: GameState; setState: (s: GameState) => void }) {
 const [reading, setReading] = useState<Deduction>({ agent: '', relic: '', site: '', motive: '' });
 const [note, setNote] = useState('');
 return <div className="space-y-6">
  <header><p className="label">Exegesis Ledger · {s.pinned.length}/4 witnesses pinned</p><h2 className="mt-2 text-2xl">The disappearance</h2></header>
  <section className="space-y-4"><h3 className="label">Witnesses & citations</h3>
   {!s.evidence.length && <p className="italic text-muted-foreground">The ledger is empty. The torn seal lies in Father’s Workshop.</p>}
   {s.evidence.map(e => <article key={e.id} className="border-l-2 border-indigo pl-4">
    <div className="flex items-start justify-between gap-3"><p>{e.fact}</p><Button variant="ghost" size="icon" title={s.pinned.includes(e.id) ? 'Unpin witness' : 'Pin witness'} aria-label={`${s.pinned.includes(e.id) ? 'Unpin' : 'Pin'} ${e.aspect} witness`} onClick={() => setState(pinEvidence(s, e.id))}>{s.pinned.includes(e.id) ? <Check /> : <Pin />}</Button></div>
    <blockquote className="mt-2 text-sm italic text-indigo">“{e.passage.text}”</blockquote><p className="label mt-2">{e.passage.cite}</p>
   </article>)}
  </section>
  <form className="space-y-3 border-t border-ink pt-4" onSubmit={e => { e.preventDefault(); setState(submitDeduction(s, reading)); }}>
   <h3 className="font-display text-xl">Your reading</h3>
   {ASPECTS.map(k => <label key={k} className="block"><span className="label">{({ agent: 'Who acted?', relic: 'With what relic?', site: 'At which place?', motive: 'For what purpose?' })[k]}</span><select aria-label={k} className="field mt-1" value={reading[k]} onChange={e => setReading({ ...reading, [k]: e.target.value })}><option value="">Unresolved</option>{s.mystery?.options[k].map(v => <option key={v}>{v}</option>)}</select></label>)}
   <Button type="submit" className="btn-ink w-full whitespace-normal" disabled={s.revelationFound || ASPECTS.some(k => !reading[k])}>Submit revelation</Button>
   {s.playerTheories.length > 0 && <p className="text-sm text-muted-foreground">Last reading: {s.playerTheories.at(-1)}</p>}
  </form>
  <section className="border-t border-ink/40 pt-4"><h3 className="label mb-2">Competing accounts</h3>{s.falseTheories.map(f => <p key={f} className="mb-2 text-sm italic text-indigo">{f}</p>)}</section>
  <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (!note.trim()) return; setState({ ...s, annotations: [...s.annotations, { cite: 'Personal marginalia', text: '', note: note.trim() }] }); setNote(''); }}><label className="label" htmlFor="marginalia">Marginalia</label><textarea id="marginalia" className="field" value={note} onChange={e => setNote(e.target.value)} /><Button type="submit" variant="outline" disabled={!note.trim()}>Record note</Button>{s.annotations.map((a, i) => <p key={i} className="text-sm italic">{a.note}</p>)}</form>
  {s.consequences.map((c, i) => <p key={i} className="text-sm text-vermilion">{c}</p>)}
  {s.pastRevelations.map(r => <p key={r.chapter} className="text-sm"><span className="label">Chapter {r.chapter} </span>{r.truth}</p>)}
 </div>;
}