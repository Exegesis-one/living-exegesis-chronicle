import { PersonWiki } from './PersonWiki';
import { codexCitation, codexAddress } from '@/lib/codex';
import { LineageNotes } from './LineageNotes';
import { CulturalThreads } from './CulturalThreads';
import { becomingOf } from '@/lib/becoming';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { EncounterTarget } from './Encounter';
import { characterName, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { Inventory } from './Inventory';
import { Figure } from './Portrait';
import { biographyOf, lifeEpochs } from '@/lib/biography';
import { mythCycle } from '@/lib/mythos';
import { resemblance } from '@/lib/portrait';
import { ambitionOf, incidentsOf, lifeStage, neighbourhoodOf, wornFigure } from '@/lib/upbringing';
import { kinAge } from '@/lib/kinship';
import { DRIVE_LABEL, lifeOf, moodOf } from '@/lib/livelihood';
import { characterReading } from '@/lib/recursive-reading';
import { playerCommunity } from '@/lib/community-text';
import { endLife, fragmentIn, rebirth } from '@/lib/rebirth';
import { TextFolio } from './TextFolio';
import { DerivationPanel, TalesPanel } from './Derivation';

export const occupationOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation' || e.field === 'Class')?.value;

/** Residents grouped by community (with its nearest charted region), the party first; names alphabetical. */
export function peopleByTown(s: AmnesiacState) {
  const groups = new Map<string, CharacterCard[]>();
  const label = (c: CharacterCard) => {
    const g = s.world?.communities.find(x => x.id === c.communityId);
    if (!g) return 'The party';
    const site = s.world?.infill.find(p => p.id === g.siteId);
    const region = s.places.find(p => p.id === site?.anchors[0])?.name.split(',')[0];
    return region ? `${g.name} — near ${region}` : g.name;
  };
  s.characters.forEach(c => { const k = label(c); groups.set(k, [...(groups.get(k) ?? []), c]); });
  return [...groups.entries()].map(([town, people]) => [town, [...people].sort((a, b) => characterName(a, 0).localeCompare(characterName(b, 0)))] as const)
    .sort((a, b) => a[0] === 'The party' ? -1 : b[0] === 'The party' ? 1 : a[0].localeCompare(b[0]));
}

/** Small searchable list replacing long dropdowns: party and nearby people first, everyone by search. */
export function PersonPicker({ s, value, onChange, label, exclude, allowNew }: { s: AmnesiacState; value: string; onChange: (id: string) => void; label: string; exclude?: string | undefined; allowNew?: boolean }) {
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const pool = s.characters.filter(c => c.id !== exclude);
    if (q.trim()) return pool.filter(c => characterName(c, s.characters.indexOf(c)).toLowerCase().includes(q.toLowerCase())).slice(0, 8);
    const party = pool.filter(c => !c.communityId);
    const recent = pool.filter(c => c.communityId).slice(-4).reverse();
    return [...party, ...recent].slice(0, 8);
  }, [s.characters, q, exclude]);
  const chosen = s.characters.find(c => c.id === value);
  return <div className="min-w-0 space-y-1" role="group" aria-label={label}>
    <p className="label">{label}{chosen ? ` · ${characterName(chosen, s.characters.indexOf(chosen))}` : value === 'new' ? ' · a new figure' : ''}</p>
    <input className="field" placeholder="Search residents" aria-label={`Search ${label.toLowerCase()}`} value={q} onChange={e => setQ(e.target.value)} />
    <div className="flex flex-wrap gap-1">
      {shown.map(c => <Button key={c.id} size="sm" variant={c.id === value ? 'default' : 'outline'} onClick={() => onChange(c.id)}>{characterName(c, s.characters.indexOf(c))}</Button>)}
      {allowNew && <Button size="sm" variant={value === 'new' ? 'default' : 'outline'} onClick={() => onChange('new')}>+ New figure</Button>}
    </div>
  </div>;
}

export function Directory({ s, onOpen }: { s: AmnesiacState; onOpen: (id: string) => void }) {
  const [q, setQ] = useState('');
  const groups = peopleByTown(s).map(([town, people]) => [town, people.filter(c => characterName(c, 0).toLowerCase().includes(q.toLowerCase()))] as const).filter(([, p]) => p.length);
  return <article className="mx-auto max-w-3xl px-6 py-10">
    <p className="label text-center">The Register</p><h2 className="mt-1 text-center text-3xl">People of the survey</h2>
    <input className="field mx-auto mt-6 block max-w-sm" placeholder="Search by name" aria-label="Search people" value={q} onChange={e => setQ(e.target.value)} />
    {groups.map(([town, people]) => <section key={town} className="mt-8"><h3 className="border-b border-ink pb-1 font-display text-xl">{town}</h3>
      <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">{people.map(c => <li key={c.id}><button className="w-full py-1 text-left hover:text-vermilion" onClick={() => onOpen(c.id)}><span className="font-display">{characterName(c, s.characters.indexOf(c))}</span> <span className="label">{(() => { const st = lifeStage(s, c); return st === 'child' || st === 'youth' ? `${st} · ${kinAge(c, s)}` : occupationOf(c) ?? ''; })()}</span></button></li>)}</ul>
    </section>)}
  </article>;
}

/** One person, one page. */
export function PersonPage({ s, setS, id, onBack, renderSheet, onAsk, onOpen, onVisit }: { onVisit: (t: EncounterTarget) => void; onAsk: (askerId: string, questionId: string) => void; onOpen?: (id: string) => void; s: AmnesiacState; setS: (s: AmnesiacState) => void; id: string; onBack: () => void; renderSheet: (c: CharacterCard) => React.ReactNode }) {
  const [sheet, setSheet] = useState(false);
  const c = s.characters.find(x => x.id === id);
  if (!c) return null;
  const community = s.world?.communities.find(g => g.id === c.communityId);
  const vector = Object.entries(c.motifVector ?? {}).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  return <article className="mx-auto max-w-2xl px-6 py-10">
    <Button variant="ghost" className="btn-ghost px-0" onClick={onBack}>← The register</Button>
    <div className="mt-4 grid gap-6 sm:grid-cols-[10rem_1fr]">
      <div className="mx-auto w-40"><Figure c={{ ...c, figure: wornFigure(s, c) }} />
        {community && <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => document.getElementById('person-wiki')?.scrollIntoView({ behavior: 'smooth' })}>Interact</Button>}
      </div>
      <div className="min-w-0">
        <h2 className="break-words text-3xl">{characterName(c, s.characters.indexOf(c))}</h2>
        {(() => { const am = ambitionOf(s, c); return am
          ? <p className="mt-1 font-display text-lg text-indigo">{lifeStage(s, c) === 'child' ? 'Child' : 'Youth'}, age {kinAge(c, s)} · dreams of being a {am.aim}</p>
          : occupationOf(c) && <p className="mt-1 font-display text-lg text-indigo">{occupationOf(c)}</p>; })()}
        {(() => { const am = ambitionOf(s, c); return am ? <p className="mt-1 text-sm">Spends every spare hour on {am.interest}.</p> : null; })()}
        {incidentsOf(s, c).map((i, n) => <p key={n} className="mt-1 text-sm"><span className="label">Quirk</span> {i.quirk.replace(/^./, x => x.toUpperCase())} — since age {i.age}.</p>)}
        {c.kin?.parents?.length === 2 && (() => { const [mo, fa] = c.kin!.parents!.map(id => s.characters.find(x => x.id === id)); const r = mo && fa ? resemblance(c, characterName(mo, 0), characterName(fa, 0), c.kin!.lineage) : null; return r ? <p className="mt-2 text-sm">{r}</p> : null; })()}
        {c.memory && <p className="mt-4 italic">Remembers: “{c.memory.text}.”</p>}
        {!!c.heard?.length && <p className="mt-2 text-sm text-muted-foreground">Has heard told: {c.heard.map(h => `“${h}”`).join(' · ')}</p>}
        {!!vector.length && <dl className="mt-4 grid grid-cols-2 gap-x-6 sm:grid-cols-3">{vector.map(([m, n]) => <div key={m} className="flex justify-between border-b border-ink/20"><dt className="capitalize">{m}</dt><dd className="font-display">{n}</dd></div>)}</dl>}
      </div>
    </div>
    <div id="person-wiki" className="mt-6"><PersonWiki s={s} setS={setS} c={c} onPerson={id => onOpen?.(id)} /></div>
    <div className="mt-6"><LineageNotes s={s} c={c} /></div>
    <BecomingSection s={s} c={c} />
    <CulturalThreads s={s} c={c} onOpen={onOpen} />
    <ReadingSection s={s} c={c} setS={setS} onOpen={onOpen} />
    {c.communityId && <BiographySection s={s} c={c} />}
    {c.communityId && <LifeSection c={c} />}
    <div className="mt-8"><Inventory s={s} setS={setS} owner={{kind: 'character', id: c.id}} /></div>
    {community && <CycleSection s={s} id={community.id} />}
    {community && <TextFolio s={s} community={community} />}
    {!!community?.beliefs?.length && <section className="mt-8"><h3 className="label">What {community.name} holds</h3><ul className="mt-2 space-y-1">{community.beliefs.map(b => <li key={b.motif} className="italic">{b.text}</li>)}</ul></section>}
    {!!c.attentional?.beliefs.length && <section className="mt-8" aria-label="Unproven folk explanations"><h3 className="label">Accounts held · not established history</h3>
      {c.attentional.beliefs.map(b => <div key={b.id} className="mt-3 border-l border-ink/20 pl-3">
        <p className="italic text-indigo">{b.rationalization.claim}.</p>
        <p className="mt-1 text-sm text-muted-foreground">{b.fromId ? `Heard from ${characterName(s.characters.find(p => p.id === b.fromId) ?? { id: b.fromId, entries: [] }, 0)}` : 'Personal conjecture'} · {b.rationalization.primary} · retelling {b.generation}</p>
        <details className="mt-1 text-sm"><summary className="label cursor-pointer">Thread of attention</summary><p>{b.question}</p><p>Practice: {b.citation.note || 'The practice itself was not recorded'}</p><p>Transformations: {b.rationalization.transformations.join(' → ')}</p><p>Omitted: {b.rationalization.omitted.join(', ') || 'none'} · Local anchor: {b.rationalization.imported}</p><p className="citation">Practice folio: {codexCitation(s, b.citation, c.communityId)} · not proof of the explanation</p></details>
        {community && <Button size="sm" variant="outline" className="mt-2" onClick={() => onVisit({ communityId: community.id, residentId: c.id, topic: 'greeting', question: b.question })}>Ask about this account</Button>}
      </div>)}
      {!!c.attentional.episodes.length && <details className="mt-3 text-sm"><summary className="label cursor-pointer">Recent inquiries</summary>{c.attentional.episodes.map((e, i) => <p key={`${e.tick}:${i}`} className="mt-1">{e.occasion} · “{e.fragment}” · {e.outcome === 'open' ? 'question left open' : e.outcome}</p>)}</details>}
    </section>}
    {!!c.questions?.length && <section className="mt-8"><h3 className="label">Questions</h3>{c.questions.map(q => <div key={q.id} className="mt-2">
      <p className="text-lg text-indigo">{q.text.replace(/^(At|Concerning) [^:]+:\s*/, '')}</p>
      {community && <Button size="sm" variant="outline" className="mt-1" onClick={() => onAsk(c.id, q.id)}>Hear the dispute</Button>}
    </div>)}</section>}
    {!!c.recollections?.length && <section className="mt-8"><h3 className="label">Remembers of late</h3><ul className="mt-2 space-y-1">{[...c.recollections].reverse().map((r, i) => <li key={i} className={r.stance === 'denied' ? 'text-vermilion' : r.stance === 'favoured' ? 'text-indigo' : ''}>{r.text}</li>)}</ul></section>}
    {(() => { const ns = neighbourhoodOf(s, c); return ns.length ? <section className="mt-8"><h3 className="label">Neighbours · about {ns.reduce((n, m) => n + m.count, 0).toLocaleString()} meetings</h3><ul className="mt-2 space-y-1 text-sm">{ns.slice(0, 10).map(m => { const o = s.characters.find(x => x.id === m.otherId)!; return <li key={m.otherId}>
      <button className="font-display underline decoration-ink/30 underline-offset-2" onClick={() => onOpen?.(o.id)}>{characterName(o, 0)}</button> <span className={m.tone === 'bitter' || m.tone === 'wary' ? 'text-vermilion' : 'text-indigo'}>{m.tone}</span> · {m.count.toLocaleString()} times{m.episodes[0] ? ` — year ${m.episodes.at(-1)!.year}: ${m.episodes.at(-1)!.text}` : ''}</li>; })}</ul></section> : null; })()}
    {!!Object.keys(c.bonds ?? {}).length && <section className="mt-8"><h3 className="label">Ties</h3><ul className="mt-2 space-y-1">{Object.entries(c.bonds ?? {}).filter(([, v]) => v).map(([id, v]) => {
      const other = s.characters.find(x => x.id === id);
      const label = id === 'player' ? 'You' : id === 'neighbours' ? 'The neighbours' : other ? characterName(other, 0) : 'Someone gone';
      return <li key={id} className="flex justify-between border-b border-ink/20"><span>{other ? <button className="underline decoration-ink/30 underline-offset-2" onClick={() => onOpen?.(id)}>{label}</button> : label}</span><span className={v < 0 ? 'text-vermilion' : 'text-indigo'}>{v < 0 ? `grievance ${-v}` : `trust ${v}`}</span></li>;
    })}</ul></section>}
    {community && <section className="mt-8"><h3 className="label">Belongs to</h3><p className="font-display text-xl">{community.name}</p></section>}
    {!community && <div className="mt-8"><Button variant="outline" onClick={() => setSheet(v => !v)}>{sheet ? 'Close the full sheet' : 'Open the full sheet'}</Button>{sheet && <div className="mt-4">{renderSheet(c)}</div>}</div>}
  </article>;
}

function ReadingSection({ s, c, setS, onOpen }: { s: AmnesiacState; c: CharacterCard; setS: (s: AmnesiacState) => void; onOpen?: ((id: string) => void) | undefined }) {
  const [confirm, setConfirm] = useState(false);
  const [destination, setDestination] = useState(c.communityId ?? playerCommunity(s)?.id ?? '');
  const r = characterReading(s, c), home = c.communityId ?? playerCommunity(s)?.id;
  return <section className="mt-6 border-t border-ink/20 pt-3" aria-label="Inherited reading">
    <DerivationPanel s={s} c={c} />
    {c.communityId && <TalesPanel s={s} communityId={c.communityId} />}
    {r && <><p className="label text-indigo">Lens depth {r.depth} · {r.passes.at(-1)?.kind}{r.depth === 6 ? ' · ✧ mythic' : ''}{!c.reading ? ' · reconstructed legacy reading' : ''}</p>
      <p className="label mt-1">{codexAddress(r.sourceAddress, playerCommunity(s))}</p>
      {!!r.finalOutput.obligations.length && <p className="mt-2 text-sm">{r.finalOutput.obligations.join(' · ')}</p>}
      {r.finalOutput.mythicAccretions.map((m, i) => <p key={i} className="mt-2 italic text-indigo">✧ {m}</p>)}
      <details className="mt-3"><summary className="label cursor-pointer">Layers of this reading</summary>{r.passes.map(pass => <div key={pass.kind} className="mt-2 border-l border-ink/20 pl-3 text-sm"><p className="label">{pass.kind} · tick {pass.tick} · {pass.communityId}</p><p>{[...pass.output.keywords, ...pass.output.relationships, ...pass.output.principles, ...pass.output.obligations, ...pass.output.characterTraits, ...pass.output.mythicAccretions].join(' · ')}</p></div>)}</details></>}
    {(c.rebirthFragments ?? []).map((f, i) => { const carried = home ? fragmentIn(s, f, home) : null; return <div key={i} className="mt-4 border-l-2 border-indigo/30 pl-4 font-mono text-sm italic text-ink/60" aria-label="Previous-life fragment">
      <p className="label">A different hand · depth {f.passDepth} · {f.communityOrigin} · death tick {f.tick}</p>
      <p className="mt-1">{carried?.status === 'unknown' ? '[fragment in unknown form]' : f.fragmentText}</p>
      <p className={carried?.status === 'sole-copy' ? 'mt-1 text-vermilion' : 'mt-1'}>{carried?.divergenceNote}</p>
      {carried?.status === 'readable' && <details className="mt-2"><summary className="cursor-pointer">Read in this life</summary><p>{carried.reading}</p></details>}
      <p className="label mt-1">{codexAddress(f.sourceAddress, playerCommunity(s))}</p>
    </div>; })}
    {c.previousLifeId && <Button size="sm" variant="ghost" className="mt-2" onClick={() => onOpen?.(c.previousLifeId ?? '')}>The previous life</Button>}
    {c.rebornAs ? <Button size="sm" variant="ghost" className="mt-2" onClick={() => onOpen?.(c.rebornAs ?? '')}>The returning life</Button> : c.diedAt !== undefined ? <div className="mt-3"><p className="label text-vermilion">Died at tick {c.diedAt}</p>
      <select className="field mt-2" aria-label="Community for rebirth" value={destination} onChange={e => setDestination(e.target.value)}>{s.world?.communities.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
      <Button variant="outline" className="mt-2" disabled={!destination} onClick={() => { const next = rebirth(s, c.id, destination); setS(next); const id = next.characters.find(x => x.previousLifeId === c.id)?.id; if (id) onOpen?.(id); }}>Begin the returning life</Button></div>
      : c.id === s.characters[0]?.id && r && <div className="mt-3"><Button size="sm" variant="ghost" onClick={() => setConfirm(v => !v)}>End this life…</Button>{confirm && <div className="mt-2"><p className="text-sm text-vermilion">This death is permanent. The sheet remains in the register; only its deepest fragments return.</p><Button size="sm" variant="outline" className="mt-2" onClick={() => { setS(endLife(s, c.id)); setConfirm(false); }}>Confirm death</Button></div>}</div>}
  </section>;
}

function LifeSection({ c }: { c: CharacterCard }) {
  const l = lifeOf(c); const m = moodOf(c);
  const stores = Object.entries(l.stores).filter(([, n]) => n);
  return <section className="mt-8"><h3 className="label">Wants and fortunes</h3>
    <p className="mt-2">Wants most {DRIVE_LABEL[l.drive]}.</p>
    <p className="mt-1 text-sm text-muted-foreground">Fed: {m.sustenance} · Spirits: {m.morale} · Temper: <span className={m.temper === 'composed' ? '' : 'text-vermilion'}>{m.temper}</span></p>
    {!!stores.length && <p className="mt-1 text-sm">Holds: {stores.map(([k, n]) => `${n} ${k}`).join(' · ')}</p>}
    {!!l.log.length && <ul className="mt-3 space-y-1">{[...l.log].reverse().filter((e, i, xs) => xs.findIndex(x => x.text === e.text) === i).map((e, i) => <li key={i} className={e.kind === 'tale' ? 'italic' : ''}>{e.text}</li>)}</ul>}
    {!!l.tales?.length && <p className="mt-3 text-sm text-muted-foreground">Tells: {l.tales.map(t => `“${t}”`).join(' · ')}</p>}
    {l.coins !== undefined && <p className="mt-3 text-sm">Coins: {l.coins}</p>}
    {!!l.stories?.length && <div className="mt-3 text-sm"><p className="label">Stories known</p><ul className="space-y-1">{l.stories.map((st, i) => <li key={i}><span className={st.held === 'believes' ? 'text-indigo' : st.held === 'doubts' ? 'text-muted-foreground line-through' : ''}>“{st.text}”</span> <span className="text-muted-foreground">— {st.held === 'believes' ? 'believes it' : st.held === 'doubts' ? 'doubts it' : `believes in part: ${st.tenet}`}</span></li>)}</ul></div>}
  </section>;
}

function CycleSection({ s, id }: { s: AmnesiacState; id: string }) {
  const cy = mythCycle(s, id); if (!cy) return null;
  return <details className="mt-8"><summary className="label cursor-pointer hover:text-vermilion">{cy.title} — {cy.recension}</summary>
    <div className="mt-3 space-y-4 border-l-2 border-ink pl-4">{cy.cantos.map(k => <div key={k.title}><p className="font-display text-indigo">{k.title}</p>{k.verses.map((v, i) => <p key={i} className="italic">{v}</p>)}</div>)}</div>
  </details>;
}

function BiographySection({ s, c }: { s: AmnesiacState; c: CharacterCard }) {
  const b = biographyOf(s, c);
  const epochs = useMemo(() => lifeEpochs(s, c), [s, c]);
  const [open, setOpen] = useState<number | null>(null);
  return <section className="mt-8"><h3 className="label">A life · age {b.age}</h3>
    <ol className="mt-2 space-y-1">{epochs.map(ep => <li key={ep.from}>
      <div className="flex gap-3">
        <button aria-expanded={open === ep.from} className="w-20 shrink-0 text-left font-display text-indigo underline decoration-indigo/30 underline-offset-2 hover:text-vermilion" onClick={() => setOpen(open === ep.from ? null : ep.from)}>{open === ep.from ? '▾' : '▸'} age {ep.from}</button>
        <span>{b.archive.filter(m => m.age === ep.from).map(m => m.text).join(' ')}</span>
      </div>
      {open === ep.from && <div className="panel my-2 ml-6 p-4 ink-in">
        <p className="label">{ep.heading}</p>
        {ep.sections.map(sec => <div key={sec.label} className="mt-3"><p className={sec.label === 'Wounds' ? 'label text-vermilion' : 'label'}>{sec.label}</p><ul className="mt-1 space-y-1 text-sm">{sec.lines.map((l, i) => <li key={i}>{l}</li>)}</ul></div>)}
      </div>}
    </li>)}</ol>
    <dl className="mt-4 space-y-2 text-sm">
      <div><dt className="label">Believes</dt><dd className="italic">{b.belief}</dd></div>
      <div><dt className="label">Because</dt><dd>{b.because}</dd></div>
      <div><dt className="label">Would change their mind</dt><dd>{b.unless}</dd></div>
    </dl></section>;
}

function BecomingSection({ s, c }: { s: AmnesiacState; c: CharacterCard }) {
  const sections = useMemo(() => becomingOf(s, c), [s, c]);
  if (!sections.length) return null;
  return <section className="mt-8" aria-label="How they became who they are"><h3 className="label">How they became who they are</h3>
    {sections.map(sec => <div key={sec.label} className="mt-3"><p className="label text-indigo">{sec.label}</p><ul className="mt-1 space-y-1 text-sm">{sec.lines.map((l, i) => <li key={i}>{l}</li>)}</ul></div>)}
  </section>;
}
