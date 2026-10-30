import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { characterName, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { worldModelOf, weave, LOCK_CONVICTION, type Posit } from '@/lib/sellarsian';
import { heritageOf } from '@/lib/corpus-reasoning';
import { termsFor } from '@/lib/folio-lexicon';
import { dictionaryEntry } from '@/lib/dictionary';
import { webOf } from '@/lib/belief-web';
import { barter, heroOf, itemWorth, recruit } from '@/lib/encounter';
import { ownedItems } from '@/lib/inventory';

/** A period word, glossed from the bundled dictionary on click. */
function Term({ w }: { w: string }) {
  const [open, setOpen] = useState(false), e = dictionaryEntry(w);
  return <span><button className="underline decoration-dotted text-indigo" onClick={() => setOpen(o => !o)}>{w}</button>
    {open && <span className="ml-1 text-xs italic text-muted-foreground">({e ? `${e.gloss.slice(0, 160)} — ${e.cite}` : 'no entry in the dictionary'})</span>}</span>;
}

function PositList({ s, ps, onPerson, act }: { s: AmnesiacState; ps: Posit[]; onPerson: (id: string) => void; act?: ((p: Posit) => React.ReactNode) | undefined }) {
  const who = (id: string) => s.characters.find(x => x.id === id);
  const [open, setOpen] = useState<string | null>(null);
  if (!ps.length) return <p className="text-sm italic text-muted-foreground">Nothing posited yet.</p>;
  return <ul className="space-y-2 text-sm">{ps.map(p => { const about = p.aboutId && who(p.aboutId);
    return <li key={p.id} className={p.confidence >= LOCK_CONVICTION ? 'border-l-2 border-vermilion pl-2' : 'border-l border-ink/30 pl-2'}>
      <span className="label">{p.kind}{p.intake ? ` · ${p.intake}` : ''} · {Math.round(p.confidence * 100)}%</span> {p.claim}. <Term w={p.term} />
      {about && about.id !== p.holderId && <> · <button className="underline text-indigo" onClick={() => onPerson(about.id)}>{characterName(about, 0)}</button></>}
      {!!p.deedIds.length && <button className="ml-1 label underline" onClick={() => setOpen(open === p.id ? null : p.id)}>{p.deedIds.length} deeds</button>}
      {open === p.id && <ul className="ml-3 list-disc text-xs">{(s.world?.events ?? []).filter(e => p.deedIds.includes(e.id)).map(e => <li key={e.id}>{e.text} <span className="label">{e.citation.cite}</span></li>)}</ul>}
      {act?.(p)}
    </li>; })}</ul>;
}

/** The character wiki: their own model of the world, built from public deeds. No text box. */
export function PersonWiki({ s, setS, c, onPerson }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; c: CharacterCard; onPerson: (id: string) => void }) {
  const hero = heroOf(s), isHero = hero?.id === c.id, m = worldModelOf(s, c), h = heritageOf(c), t = termsFor(h.id);
  const mine = hero ? worldModelOf(s, hero) : undefined, web = webOf(s, c);
  const [give, setGive] = useState<string[]>([]), [take, setTake] = useState<string[]>([]), [reply, setReply] = useState('');
  const self = m.posits.filter(p => p.kind === 'self' || p.kind === 'inherited'), others = m.posits.filter(p => p.kind === 'other');
  const woven = new Set(hero?.woven ?? []);
  const toggle = (set: (f: (x: string[]) => string[]) => void, id: string) => set(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id]);
  const heroItems = hero ? ownedItems(s, { kind: 'character', id: hero.id }) : [], theirs = ownedItems(s, { kind: 'character', id: c.id });
  return <article className="space-y-4" aria-label="Character wiki">
    <header><p className="label">{isHero ? 'Your world-model' : 'Their world-model'} · reads as {h.label} · <Term w={t.strain} /> · <Term w={t.radiance} /></p>
      <p className="text-sm italic">{h.worldview}.</p></header>
    <section className={m.drag > 0.4 ? 'panel border-vermilion p-3' : 'panel p-3'} aria-label="Strain of belief">
      <p className={m.drag > 0.4 ? 'label text-vermilion' : 'label text-indigo'}>Strain of belief · {Math.round(m.drag * 100)}%</p>
      <div className="mt-1 h-1.5 w-full bg-muted"><div className={m.drag > 0.4 ? 'h-full bg-vermilion' : 'h-full bg-indigo'} style={{ width: `${m.drag * 100}%` }} /></div>
      <p className="mt-1 text-xs italic text-muted-foreground">{m.drag === 0 ? 'Nothing seen has yet contradicted what they believed.'
        : m.drag > 0.4 ? 'Things seen keep contradicting what they believed; the strain slows the gears of their ground.'
        : 'Some of what they saw sits uneasily against what they believed.'}</p></section>
    <section><h3 className="font-display text-lg">Self-conception</h3><PositList s={s} ps={self} onPerson={onPerson} /></section>
    <section><h3 className="font-display text-lg">Theories of others</h3><PositList s={s} ps={others} onPerson={onPerson}
      act={!isHero && hero ? p => woven.has(p.id) ? <span className="ml-1 label text-indigo">woven into yours</span>
        : <Button size="sm" variant="ghost" className="btn-ghost ml-1 h-6 px-1" onClick={() => setS(weave(s, hero.id, p.id))}>Weave into your model</Button> : undefined} /></section>
    {!!m.faults.length && <section><h3 className="font-display text-lg text-vermilion">Fault lines</h3>
      <ul className="text-sm">{m.faults.map(f => <li key={f.a + f.b} className="text-vermilion">{f.why}</li>)}</ul></section>}
    <section><h3 className="font-display text-lg">Public deeds</h3>{!m.deeds.length ? <p className="text-sm italic text-muted-foreground">No recorded deed yet.</p>
      : <ul className="space-y-1 text-sm">{m.deeds.slice(0, 12).map(d => { const a = d.actorId && s.characters.find(x => x.id === d.actorId);
        return <li key={d.id}><span className="label">{d.witnessed ? 'saw' : 'did'}</span> {d.text}{a && a.id !== c.id && <> — <button className="underline text-indigo" onClick={() => onPerson(a.id)}>{characterName(a, 0)}</button></>}</li>; })}</ul>}</section>
    <section><h3 className="font-display text-lg">Web of belief</h3><p className="label">reasons like a {web.stance}</p>
      <ul className="space-y-1 text-sm">{web.nodes.filter(n => n.layer !== 'core').slice(0, 8).map(n => <li key={n.id}><span className="label">{n.layer}</span> {n.claim} <span className="text-muted-foreground">— because {n.ground.text}</span></li>)}</ul></section>
    {!isHero && mine && <section className="panel p-3"><h3 className="font-display text-lg">Against your own model</h3>
      <div className="grid grid-cols-2 gap-3"><div><p className="label">You</p><PositList s={s} ps={mine.posits.filter(p => !p.aboutId || p.aboutId === c.id).slice(0, 5)} onPerson={onPerson} /></div>
        <div><p className="label">{characterName(c, 0)}</p><PositList s={s} ps={m.posits.filter(p => p.aboutId === hero!.id || p.kind === 'self').slice(0, 5)} onPerson={onPerson} /></div></div></section>}
    {!isHero && hero && <section className="space-y-2"><h3 className="font-display text-lg">Dealings</h3>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div><p className="label">You offer</p>{heroItems.map(i => <label key={i.id} className="flex gap-1"><input type="checkbox" checked={give.includes(i.id)} onChange={() => toggle(setGive, i.id)} />{i.name}</label>)}</div>
        <div><p className="label">You ask for</p>{theirs.map(i => <label key={i.id} className="flex gap-1"><input type="checkbox" checked={take.includes(i.id)} onChange={() => toggle(setTake, i.id)} />{i.name} <span className="label">worth {itemWorth(c, i)}</span></label>)}</div></div>
      <div className="flex gap-2"><Button size="sm" disabled={!give.length && !take.length} onClick={() => { const r = barter(s, c.id, give, take); setS(r.state); setReply(r.reply); setGive([]); setTake([]); }}>Propose the exchange</Button>
        <Button size="sm" variant="outline" onClick={() => { const r = recruit(s, c.id); setS(r.state); setReply(r.reply); }}>Ask them to follow you</Button></div>
      {reply && <p className="text-sm italic">{reply}</p>}</section>}
  </article>;
}
