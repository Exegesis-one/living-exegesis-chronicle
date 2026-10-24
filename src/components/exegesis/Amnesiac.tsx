import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AMNESIAC_SAVE_KEY, FIELDS, NUMERIC, PHASES, PHASE_GUIDE, SECTIONS, addCharacter, advancePhase, applyRoll, characterName, chartPlace,
  characterStats, drawCard, flipCoin, inscribe, keywords, omen, readOn, recordCoin, resolveAction, rollDice,
  suggestEntry, toggleCard, writeJournal, visitCommunity, advanceLivingAtlas, type AmnesiacState, type CharacterCard, type Section,
} from '@/lib/amnesiac';
import { getBook, TOTAL_BOOKS } from '@/lib/library';
import { Conflict } from './Conflict';
import { Portrait } from './Portrait';
import { LandscapePlate } from './Landscape';
import { SurveyAtlas } from './SurveyAtlas';
import { Communities } from './Communities';
import { SettlementBuildings } from './SettlementBuildings';
import { MAX_STAKE } from '@/lib/naming';
import { hash } from '@/lib/library';
import { combatVitals } from '@/lib/conflict';
import { Inventory, inventoryOwners } from './Inventory';
import { createItem, itemDraft } from '@/lib/inventory';
import { ITEM_WORDS, type ItemKind } from '@/lib/name-banks';

type Target = 'journal' | 'place' | 'character' | 'quest' | 'revelation' | 'action' | 'item';
type Tab = 'journal' | 'characters' | 'atlas' | 'map' | 'cards' | 'shelf';
const TARGETS: [Target, string][] = [['journal', 'Journal'], ['place', 'Place'], ['character', 'Character'], ['item', 'Item'], ['quest', 'Quest card'], ['revelation', 'Revelation card'], ['action', 'Action outcome']];

export function Amnesiac({ initial, onExit }: { initial: AmnesiacState; onExit: () => void }) {
  const [s, setS] = useState(initial);
  const [tab, setTab] = useState<Tab>('journal');
  const [coin, setCoin] = useState<string | null>(null);
  useEffect(() => { try { localStorage.setItem(AMNESIAC_SAVE_KEY, JSON.stringify(s)); } catch { /* storage full */ } }, [s]);
  useEffect(() => {
    let previous = performance.now();
    const resetClock = () => { previous = performance.now(); };
    document.addEventListener('visibilitychange', resetClock);
    const timer = window.setInterval(() => {
      const now = performance.now(), elapsed = now-previous;
      previous = now;
      // Suspended or hidden tabs never accumulate time to replay later.
      if (document.visibilityState !== 'visible' || elapsed > 2_000) return;
      setS(current => advanceLivingAtlas(current, elapsed));
    }, 1_000);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', resetClock); };
  }, []);
  const r = s.current?.roll;
  return (
    <div className="mx-auto grid min-h-screen max-w-[1500px] gap-6 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:p-6">
      <section className="min-w-0 space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
          <div><p className="label">EXEGESIS AMNESIAC · Chapter {s.chapter} · {s.rolls} rolls</p><h1 className="mt-1 text-2xl md:text-3xl">The Master's Desk</h1></div>
          <Button variant="outline" onClick={onExit}>Close book</Button>
        </header>
        <nav aria-label="Phase" className="grid grid-cols-3 border border-ink">
          {PHASES.map((p, i) => <div key={p} className={`px-3 py-2 text-center ${p === s.phase ? 'bg-ink text-paper' : i < PHASES.indexOf(s.phase) ? 'text-muted-foreground line-through' : ''}`}><span className="label">{i + 1}</span> <span className="font-display capitalize">{p}</span></div>)}
        </nav>
        <div className="panel p-4">
          <ul className="list-disc space-y-1 pl-5 text-sm">{PHASE_GUIDE[s.phase].map(g => <li key={g}>{g}</li>)}</ul>
          <Button variant="outline" className="mt-3" onClick={() => setS(advancePhase(s))}>{s.phase === 'resolution' ? `Close Chapter ${s.chapter}` : `Advance to ${PHASES[PHASES.indexOf(s.phase) + 1]}`}</Button>
        </div>

        <div className="panel space-y-4 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button className="btn-ink" onClick={() => setS(applyRoll(s, rollDice()))}>Roll the dice</Button>
            <Button variant="outline" onClick={() => { const f = flipCoin(); setCoin(f); setS(recordCoin(s, f, '')); }}>Flip the Coin of Fate</Button>
            {coin && <span className="seal">{coin}</span>}
          </div>
          {r && s.current ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2" aria-label="Dice">
                {[['D6', r.d6], ['D50', r.d50], ['D9', r.d9]].map(([k, v]) => <div key={k} className="w-16 border-2 border-ink py-1 text-center"><p className="label">{k}</p><p className="font-display text-2xl">{v}</p></div>)}
                <div className="flex-1 text-sm"><p><span className="label">Book </span>{getBook(r.bookId).title}</p><p><span className="label">Page </span>{r.d50}×10 + {r.d9} = {r.raw}{r.halvings ? ` → halved ${r.halvings}× → ${r.page}` : ''} (of {getBook(r.bookId).pages})</p></div>
              </div>
              <blockquote className="border-l-2 border-indigo pl-3 text-lg italic text-indigo">“{s.current.text}”<footer className="label mt-1 not-italic">{s.current.cite}</footer></blockquote>
              <div className="flex flex-wrap items-center gap-3 text-sm"><Button size="sm" variant="ghost" className="btn-ghost" onClick={() => setS(readOn(s))}>Read the next sentence</Button>
                <span className="label">Keywords: {keywords(s.current.text).join(' · ') || '—'}</span><span className="label">Omen: {omen(s.current.text)}</span></div>
              <Interpret s={s} setS={setS} />
            </div>
          ) : <p className="text-muted-foreground">Roll the dice: the D6 chooses a book, the D50 and D9 a page. The first full sentence on that page is yours to interpret.</p>}
        </div>
        <Conflict s={s} setS={setS} />
      </section>

      <aside className="min-w-0 lg:h-[calc(100vh-3rem)] lg:overflow-y-auto">
        <nav aria-label="Records" className="flex flex-wrap border-b border-ink/40">
          {([['journal', 'Journal'], ['characters', 'Characters'], ['atlas', 'Building Atlas'], ['map', 'World Map'], ['cards', 'Cards'], ['shelf', 'Six Books']] as const).map(([k, v]) => <Button key={k} variant="ghost" className={`tab ${tab === k ? 'tab-active' : ''}`} onClick={() => setTab(k)}>{v}</Button>)}
        </nav>
        <div className="space-y-4 py-4">
          {tab === 'journal' && (s.journal.length ? [...s.journal].reverse().map((j, i) => (
            <article key={i} className="border-b border-ink/20 pb-3"><p className="label">Chapter {j.chapter} · {j.phase}</p><h3 className="text-lg">{j.heading}</h3>
              {j.citation && <p className="label text-indigo">{j.citation.cite}</p>}
              <p className="whitespace-pre-line">{j.text}</p></article>)) : <p className="text-muted-foreground">The journal is blank. You remember nothing.</p>)}
          {tab === 'characters' && <>
            <Button variant="outline" onClick={() => setS(addCharacter(s))}>+ New amnesiac card</Button>
            {s.characters.map((c, i) => <Sheet key={c.id} c={c} i={i} s={s} setS={setS} />)}
          </>}
          {tab === 'atlas' && <>{(s.places.length ? s.places.map(p => (
            <article key={p.id} className="panel p-4"><LandscapePlate name={p.name} description={p.description} terrain={p.terrain} seed={hash(p.name)} /><div className="mt-3 flex gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap justify-between gap-2"><h3 className="break-words text-xl">{p.name}</h3><span className="label">{p.terrain ?? p.kind} · ch. {p.chapter}</span></div>
              {!!p.attributes?.length && <p className="label mt-1">{p.attributes.map(a => `${a.name} ${a.value >= 0 ? '+' : ''}${a.value} (${a.face})`).join(' · ')}</p>}</div></div>
              <p className="mt-2 whitespace-pre-line">{p.description}</p><p className="label mt-2">{p.citation.cite}</p><Inventory s={s} setS={setS} owner={{kind:'place',id:p.id}} /></article>)) : <p className="text-muted-foreground">No place has been charted.</p>)}<SettlementBuildings buildings={s.world?.buildings ?? []} renderInventory={b => <Inventory s={s} setS={setS} owner={{kind:'building',id:b.id}} />} /></>}
           {tab === 'map' && <><SurveyAtlas places={s.places} world={s.world} /><Communities s={s} onVisit={(community,resident,topic,questionId) => { setS(current => visitCommunity(current,community,resident,topic,questionId)); setTab('journal'); }} /></>}
          {tab === 'cards' && <><Inventory s={s} setS={setS} />{(['quest', 'revelation'] as const).map(k => (
            <section key={k}><h3 className="label mb-2">{k === 'quest' ? 'Quest cards' : 'Revelation cards'}</h3>
              <div className="grid gap-3 sm:grid-cols-2">{s.cards.filter(c => c.kind === k).map(c => (
                <article key={c.id} className={`panel p-3 ${c.done ? 'opacity-60' : ''}`}><h4 className={`text-lg ${c.done ? 'line-through' : ''}`}>{c.title}</h4><p className="text-sm">{c.text}</p><p className="label mt-1">{c.citation.cite}</p>
                  <Button size="sm" variant="ghost" className="btn-ghost mt-2" onClick={() => setS(toggleCard(s, c.id))}>{c.done ? 'Reopen' : k === 'quest' ? 'Complete' : 'Unveil'}</Button></article>))}</div>
            </section>))}</>}
          {tab === 'shelf' && Array.from({ length: TOTAL_BOOKS }, (_, i) => getBook(i)).map(b => <p key={b.id}><span className="seal">{b.id + 1}</span> <span className="font-display">{b.title}</span> — {b.author}, {b.year} · {b.pages} pages · <a className="underline" href={b.source} target="_blank" rel="noreferrer">source</a></p>)}
        </div>
      </aside>
    </div>
  );
}

function Interpret({ s, setS }: { s: AmnesiacState; setS: (s: AmnesiacState) => void }) {
  const text = s.current?.text ?? '';
  const [target, setTarget] = useState<Target>(s.phase === 'development' ? (s.places.length ? 'character' : 'place') : 'action');
  const [title, setTitle] = useState(''); const [note, setNote] = useState('');
  const [kind, setKind] = useState<'region' | 'building'>('region');
  const [who, setWho] = useState(s.characters[0]?.id ?? 'new');
  const [section, setSection] = useState<Section>('Basics'); const [field, setField] = useState('Name');
  const [points, setPoints] = useState(0);
  const isNum = NUMERIC.includes(section);
  const [variant, setVariant] = useState(0);
  const [gambleOn, setGambleOn] = useState(false); const [attr, setAttr] = useState(''); const [stake, setStake] = useState(1);
  const [lastFlip, setLastFlip] = useState<string | null>(null);
  const [itemKind,setItemKind] = useState<ItemKind | 'auto'>('auto');
  const [itemUse,setItemUse] = useState('');
  const [itemOwner,setItemOwner] = useState('');
  const owners = inventoryOwners(s);
  const owner = owners.find(o => o.value === itemOwner) ?? owners[0];
  useEffect(() => { setVariant(0); setLastFlip(null); }, [text]);
  useEffect(() => { if (section === 'Skills') setField(suggestEntry(text, 'character', { section: 'Skills' }, variant).field ?? ''); }, [text, section, variant]);
  useEffect(() => {
    if (target === 'item') {const draft = itemDraft(text,variant,itemKind === 'auto' ? undefined : itemKind);setTitle(draft.title);setNote(draft.note);setItemUse(draft.use);return;}
    const sg = suggestEntry(text, target, { field, section, kind, placeIndex: s.places.length }, variant);
    setTitle(sg.title); setNote(sg.note); setPoints(sg.points); setAttr(sg.attribute ?? '');
  }, [text, target, field, section, kind, variant, s.places.length, itemKind]);
  const canGamble = target === 'character' || target === 'place';
  const suggest = () => setVariant(v => v + 1);
  const commit = () => {
    const face = flipCoin();
    const gamble = canGamble && gambleOn && attr.trim() ? { name: attr.trim(), stake, face } as const : undefined;
    if (gamble) setLastFlip(`${gamble.name}: coin ${face} → ${face === 'Heads' ? '+' : '−'}${stake}`);
    if (target === 'journal') setS(writeJournal(s, title, note));
    if (target === 'place') setS(chartPlace(s, title, kind, note, gamble));
    if (target === 'quest' || target === 'revelation') setS(drawCard(s, target, title, note));
    if (target === 'action') setS(resolveAction(s, title, note));
    if (target === 'item' && owner) setS(createItem(s,owner.owner,title,note,itemDraft(text,variant,itemKind === 'auto' ? undefined : itemKind).kind,itemUse));
    if (target === 'character') { let n = s, id = who; if (id === 'new') { n = addCharacter(s); const added = n.characters[n.characters.length - 1]; if (!added) return; id = added.id; setWho(id); } setS(inscribe(n, id, section, field, title, isNum ? points : null, note, gamble)); }
  };
  const label = target === 'item' ? 'Item name' : target === 'place' ? 'Place name' : target === 'character' ? 'Value' : target === 'action' ? 'What the characters attempt' : 'Title';
  const ready = target === 'item' ? owner && title.trim() && note.trim() : target === 'journal' || target === 'action' ? note.trim() : target === 'character' ? (isNum || title.trim()) : title.trim();
  return (
    <div className="space-y-3 border-t border-ink/30 pt-3">
      <p className="label">Interpret this passage as…</p>
      <div className="flex flex-wrap gap-1">{TARGETS.map(([k, v]) => <Button key={k} size="sm" variant={target === k ? 'default' : 'outline'} onClick={() => setTarget(k)}>{v}</Button>)}</div>
      {target === 'place' && <select aria-label="Place kind" className="field" value={kind} onChange={e => setKind(e.target.value as 'region')}><option value="region">Region on the World Map</option><option value="building">Building for the Atlas</option></select>}
      {target === 'item' && <div className="grid gap-2 sm:grid-cols-2"><select aria-label="Item type" className="field" value={itemKind} onChange={e => setItemKind(e.target.value as ItemKind | 'auto')}><option value="auto">From the passage</option>{Object.keys(ITEM_WORDS).map(k => <option key={k} value={k}>{k}</option>)}</select><select aria-label="Item owner" className="field" value={owner?.value ?? ''} onChange={e => setItemOwner(e.target.value)}>{!owners.length && <option value="">No character or place yet</option>}{owners.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>}
      {target === 'character' && <div className="grid gap-2 sm:grid-cols-3">
        <select aria-label="Character" className="field" value={who} onChange={e => setWho(e.target.value)}>{s.characters.map((c, i) => <option key={c.id} value={c.id}>{characterName(c, i)}</option>)}<option value="new">+ New amnesiac</option></select>
        <select aria-label="Section" className="field" value={section} onChange={e => { const v = e.target.value as Section; setSection(v); setField(FIELDS[v][0] ?? 'Name'); }}>{SECTIONS.map(x => <option key={x}>{x}</option>)}</select>
        <input aria-label="Field" className="field" list="fields" value={field} onChange={e => setField(e.target.value)} /><datalist id="fields">{FIELDS[section].map(f => <option key={f} value={f} />)}</datalist>
      </div>}
      {!(target === 'character' && isNum) && target !== 'journal' ? <input aria-label={label} className="field" placeholder={label} value={title} onChange={e => setTitle(e.target.value)} />
        : target === 'journal' ? <input aria-label="Heading" className="field" placeholder="Heading (optional)" value={title} onChange={e => setTitle(e.target.value)} />
        : <label className="label flex items-center gap-2">Points <input aria-label="Points" type="number" min={-5} max={10} className="field w-24" value={points} onChange={e => setPoints(Number(e.target.value))} /></label>}
      <textarea aria-label="Interpretation" className="field" rows={4} placeholder="Your interpretation — take artistic license." value={note} onChange={e => setNote(e.target.value)} />
      {target === 'item' && <textarea aria-label="Item function" className="field" rows={2} value={itemUse} onChange={e => setItemUse(e.target.value)} />}
      {canGamble && <fieldset className="space-y-2 border border-ink/40 p-3" aria-label="Attribute gamble">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={gambleOn} onChange={e => setGambleOn(e.target.checked)} />Roll for an attribute? You pick its strength; the Coin of Fate decides if it helps (heads) or harms (tails).</label>
        {gambleOn && <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <input aria-label="Attribute" className="field" placeholder="Attribute — any quality at all" value={attr} onChange={e => setAttr(e.target.value)} />
          <label className="label flex items-center gap-2">Stake {stake}<input aria-label="Stake" type="range" min={1} max={MAX_STAKE} value={stake} onChange={e => setStake(Number(e.target.value))} /></label>
        </div>}
      </fieldset>}
      {lastFlip && <p className="seal inline-block" aria-live="polite">{lastFlip}</p>}
      <div className="flex flex-wrap gap-2"><Button disabled={!ready} onClick={commit}>{canGamble && gambleOn ? 'Inscribe and flip' : 'Inscribe'}</Button><Button variant="ghost" className="btn-ghost" onClick={suggest}>Another reading</Button></div>
    </div>
  );
}

function Sheet({ c, i, s, setS }: { c: CharacterCard; i: number; s: AmnesiacState; setS: (s: AmnesiacState) => void }) {
  const latest = (sec: Section) => { const m = new Map<string, (typeof c.entries)[number]>(); c.entries.filter(e => e.section === sec).forEach(e => m.set(e.field, e)); return [...m.values()]; };
  return (
    <article className="panel space-y-3 p-4">
      <div><h3 className="text-xl">{characterName(c, i)}</h3>
      <p className="font-display text-vermilion">HP {combatVitals(c).hp} / {combatVitals(c).max}{c.guarding ? ' · Guarded (+2 AC)' : ''}</p></div>
      <Portrait c={c} setS={setS} s={s} />
      <Inventory s={s} setS={setS} owner={{kind:'character',id:c.id}} />
      {!c.entries.length && <p className="text-sm text-muted-foreground">Amnesia. Nothing is known yet.</p>}
      <section><h4 className="label border-b border-ink/30">Combat</h4>
        <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{characterStats(c, 'Combat').map(row => <div key={row.field}><dt className="label">{row.field}</dt><dd className="font-display text-lg">{row.value}</dd>{row.entry ? <p className="label text-indigo">{row.entry.citation.cite}</p> : <span className="label text-muted-foreground">Starting stat</span>}</div>)}</dl>
      </section>
      <section><h4 className="label border-b border-ink/30">Skills</h4>
        {!characterStats(c, 'Skills').length && <p className="mt-1 text-sm text-muted-foreground">No skill has been earned yet. Skills appear only through exegesis.</p>}
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">{characterStats(c, 'Skills').map(row => <div key={row.field} className="min-w-0"><div className="flex items-start justify-between gap-2"><dt>{row.field}</dt><dd className="shrink-0 font-display">{row.value}</dd></div>{row.entry && <><p className="label text-indigo">{row.entry.citation.cite}</p>{row.entry.citation.note && <p className="text-xs text-muted-foreground whitespace-pre-line">{row.entry.citation.note}</p>}</>}</div>)}</dl>
      </section>
      {SECTIONS.filter(sec => sec !== 'Combat' && sec !== 'Skills').map(sec => { const rows = sec === 'Basics' ? latest(sec) : c.entries.filter(e => e.section === sec); return rows.length ? (
        <section key={sec}><h4 className="label border-b border-ink/30">{sec}</h4>
          <dl className="mt-1 space-y-1 text-sm">{rows.map((e, k) => <div key={k}><dt className="inline font-display">{e.field}: </dt><dd className="inline">{e.points !== null ? `${e.points >= 0 ? '+' : ''}${e.points}` : e.value}</dd>
            {e.citation.note && <p className="text-xs whitespace-pre-line">{e.citation.note}</p>}</div>)}</dl></section>) : null; })}
    </article>
  );
}

