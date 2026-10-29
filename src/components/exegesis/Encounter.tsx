import { codexCitation } from '@/lib/codex';
import { useEffect, useRef, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { characterName, type AmnesiacState, type CommunityTopic } from '@/lib/amnesiac';
import { askOwnQuestion, contradictResident } from '@/lib/dispute';
import { GROUND_OPTIONS, TONE_OPTIONS, contestableNow, type ToneOption } from '@/lib/contest';
import type { GroundKind } from '@/lib/belief-web';
import { barter, heroOf, itemWorth } from '@/lib/encounter';
import { freshParley, parley, type ParleyState } from '@/lib/parley';
import { freshLesson, lessonTurn, startLesson, type Lesson } from '@/lib/instruction';
import { ownedItems } from '@/lib/inventory';
import { playerCommunity } from '@/lib/community-text';
import { interactionBetween } from '@/lib/text-interactions';
import { resolveIntents, hypotheticalReply, type Intent } from '@/lib/intent';
import { cluesNow, type Clue } from '@/lib/clues';
import { IntelligibilityNote } from './TextFolio';
import { DialogueReply } from './DialogueReply';
import type { ConversationMemory } from '@/lib/dialogue';
import { applyNamingFunction, dismantlingEntries, recordCompendiumReading } from '@/lib/settlement-inquiries';
import { buildCompendiumEntry, type LinkedTerm } from '@/lib/compendium';
import { CompendiumDrawer } from './CompendiumDrawer';
import { namingPrompt } from '@/lib/attending';
import { mindOf } from '@/lib/mind';

export interface EncounterTarget { communityId: string; residentId: string; topic: CommunityTopic; question?: string }

/** Ask anything, barter item cards, or try to recruit — the resident answers from their own disposition. */
export function Conversation({ s, setS, residentId, initialQuestion, onSource }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; residentId: string; initialQuestion?: string | undefined; onSource?: (residentId: string, question: string) => void }) {
  const c = s.characters.find(x => x.id === residentId);
  const hero = heroOf(s);
  const [lines, setLines] = useState<{ who: 'you' | 'them' | 'act'; text: string; cite?: string | undefined; memory?: ConversationMemory | undefined }[]>([]);
  const [talk, setTalk] = useState<ParleyState>(freshParley);
  const [own, setOwn] = useState(initialQuestion ?? '');
  const [lesson, setLesson] = useState<Lesson>(freshLesson);
  const [trading, setTrading] = useState(false);
  const [contra, setContra] = useState(false);
  const [tone, setTone] = useState<ToneOption>('plain');
  const [ground, setGround] = useState<GroundKind | undefined>('witnessed');
  const [give, setGive] = useState<string[]>([]), [take, setTake] = useState<string[]>([]);
  const [spent, setSpent] = useState<string[]>([]), [clue, setClue] = useState<Clue | undefined>();
  const [intentText, setIntentText] = useState(''), [intent, setIntent] = useState<Intent | undefined>();
  const askRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [entries, setEntries] = useState<Pick<LinkedTerm, 'entityId' | 'text'>[]>([]);
  // New replies (including barter outcomes) must scroll into view, or they look like nothing happened.
  useEffect(() => { const el = scrollRef.current; if (el) el.scrollTop = el.scrollHeight; }, [lines.length, trading]);
  if (!c) return null;
  const community = s.world?.communities.find(g => g.id === c.communityId);
  const follow = (term: Pick<LinkedTerm, 'entityId' | 'text'>) => { setEntries(xs => [...xs, term]); setS(recordCompendiumReading(s, c.id, term.entityId, term.text)); };
  const current = entries.at(-1);
  const compendium = current ? buildCompendiumEntry(s, c, current.entityId, current.text) : undefined;
  const say = (who: 'you' | 'them' | 'act', text: string, cite?: string, memory?: ConversationMemory) => setLines(l => [...l, { who, text, cite, memory }].slice(-40));
  const ask = (question = own, fragment = false) => {
    const q = question.trim(); if (!q) return;
    say('you', q); setOwn(''); if (clue) { setSpent(x => [...x, clue.id]); setClue(undefined); }
    const chosen = fragment ? undefined : intent; setIntent(undefined); setIntentText('');
    // An explicitly named hypothetical is answered as one, even mid-lesson.
    if (chosen?.id === 'hypothesize') { say('them', hypotheticalReply(c, q)); return; }
    if (lesson.active) { const r = lessonTurn(s, c.id, q, lesson); setLesson(r.lesson); setS(r.state); say('them', r.reply); if (r.learned) say('act', `${characterName(c, 0)} learned ${r.learned.name} (depth ${r.learned.depth}).`); if (!r.lesson.active) say('act', 'The lesson ends.'); return; }
    const p = parley(s, c.id, q, talk);
    setTalk(p.parley);
    if (p.handled) { setTalk(p.parley); setS(p.state); say(p.joined ? 'act' : 'them', p.reply); return; }
    const r = askOwnQuestion(s, c.id, q); setS(r.state);
    const memory = r.state.characters.find(x => x.id === c.id)?.recollections?.at(-1)?.conversation;
    say('them', memory?.reply ?? r.reply, memory?.fact?.cite, memory);
  };
  const nameIt = (q: string) => { say('you', q); const r = applyNamingFunction(s, c.id, q); setS(r.state); say('them', r.reply); if (r.discovered) say('act', `Your attending deepens: ${r.discovered.toLowerCase()}.`); if (r.recognized) say('act', r.recognized); };
  const entry = dismantlingEntries(s).find(e => e.residentId === c.id);
  const naming = entry ? namingPrompt(c, entry, mindOf(s, c).trust) : undefined;
  const toggleLesson = () => { if (lesson.active) { setLesson(l => ({ ...l, active: false })); say('act', 'You end the lesson.'); return; } const r = startLesson(c); setLesson(r.lesson); say('act', r.reply); };
  const doRecruit = () => ask2('Will you come with me?');
  const ask2 = (q: string) => { const p = parley(s, c.id, q, talk); setTalk(p.parley); setS(p.state); say('you', q); say('act', p.reply); };
  const doBarter = () => { const r = barter(s, c.id, give, take); setS(r.state); say('act', r.reply); if (r.accepted) { setTalk(p => ({ ...p, frame: 'idle' })); setGive([]); setTake([]); setTrading(false); } };
  const doContradict = () => { const q = own.trim(); const r = contradictResident(s, c.id, ground, q || undefined, tone); setS(r.state); if (r.said) say('you', r.said); say('them', r.reply); setOwn(''); setContra(false); };
  const choose = (i: Intent) => {
    setIntent(i);
    if (i.action === 'barter') { setTrading(true); return; }
    if (i.action === 'contradict') { setContra(true); return; }
    if (i.action === 'teach' && !lesson.active) toggleLesson();
    if (i.action === 'recruit') { setIntent(undefined); setIntentText(''); doRecruit(); return; }
    setOwn(i.stems[0] ?? ''); setTimeout(() => { const el = askRef.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
  };
  const intents = intentText.trim() ? resolveIntents(intentText) : [];
  const contestable = contra ? contestableNow(s, c) : undefined;
  const mine = hero ? ownedItems(s, { kind: 'character', id: hero.id }) : [], theirs = ownedItems(s, { kind: 'character', id: c.id });
  const toggle = (set: (f: (x: string[]) => string[]) => void, id: string) => set(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id]);
  const isHero = hero?.id === c.id;
  return <section className="space-y-3 border-t border-ink/30 pt-3" aria-label="Conversation">
    {compendium && <CompendiumDrawer s={s} entry={compendium} onClose={() => setEntries([])} onFollow={follow} onBack={entries.length > 1 ? () => setEntries(xs => xs.slice(0, -1)) : undefined} onAsk={q => ask(q, true)} />}
    {community && <IntelligibilityNote result={interactionBetween(s, playerCommunity(s)?.id, community.id)} />}
    {!isHero && <>
      <div className="space-y-1" aria-label="Threads to pull">
        <p className="label">Threads to pull</p>
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">{cluesNow(s, c, lines.length, spent).map(k => <Button key={k.id} type="button" variant="outline" className={`h-auto min-w-0 flex-col items-start whitespace-normal p-2 text-left text-sm leading-snug hover:border-vermilion ${clue?.id === k.id ? 'border-vermilion' : ''}`} onClick={() => { if (k.kind === 'company' && !c.companion) { doRecruit(); setSpent(x => [...x, k.id]); return; } setClue(k); setOwn(k.stem); setTimeout(() => { const el = askRef.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }); }}><span className="label block text-indigo">{k.label}</span><span className="line-clamp-3 break-words italic">“{k.stem}…”</span></Button>)}</div>
        {clue && <div className="flex flex-wrap items-center gap-1"><span className="text-xs italic text-muted-foreground">Finish it, or:</span>{clue.endings.map(e => <Button key={e} size="sm" variant="ghost" onClick={() => { setOwn(clue.stem + e); askRef.current?.focus(); }}>…{e.trim()}</Button>)}</div>}
      </div>
      <div className="flex gap-2"><input ref={askRef} className="field" aria-label="Ask anything" placeholder={lesson.active ? 'Teach by asking: why…? what if…?' : 'Ask anything…'} value={own} onChange={e => setOwn(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ask(); }} />
        <Button variant="outline" disabled={!own.trim()} onClick={() => ask()}>Ask</Button></div>
      <div className="flex flex-wrap gap-2">
        {community && <Button size="sm" variant="outline" onClick={() => follow({ entityId: community.id, text: community.name })}><BookOpen /> Compendium</Button>}
        <Button size="sm" variant={lesson.active ? 'default' : 'outline'} onClick={toggleLesson}>{lesson.active ? `End lesson (${Math.max(0, Math.ceil(lesson.patience))} patience)` : 'Teach'}</Button>
        <Button size="sm" variant={trading ? 'default' : 'outline'} onClick={() => setTrading(v => !v)}>Barter</Button>
        <Button size="sm" variant={contra ? 'default' : 'outline'} disabled={lesson.active} onClick={() => setContra(v => !v)}>Contradict</Button>
        <Button size="sm" variant="outline" className="border-vermilion text-vermilion" onClick={doRecruit}>{c.companion ? 'Walks with you' : 'Try to recruit'}</Button>
      </div>
    </>}
    <div ref={scrollRef} className="max-h-72 space-y-2 overflow-y-auto" aria-live="polite">
      {!lines.length && <p className="text-sm italic text-muted-foreground">{isHero ? 'Choose someone on the atlas to speak with them.' : `${characterName(c, 0)} is willing to talk.`}</p>}
      {lines.map((l, i) => <div key={i}>{l.who === 'them' ? <DialogueReply s={s} resident={c} text={l.text} memory={l.memory} active={i === lines.length - 1} onAsk={q => ask(q, true)} naming={naming} onName={nameIt} onState={setS} /> : <p className={l.who === 'you' ? 'label break-words text-indigo' : 'break-words text-sm italic'}>{l.who === 'you' ? `You: “${l.text}”` : l.text}</p>}{l.cite && <p className="label mt-1 text-indigo" role="note">{codexCitation(s, l.cite, c.communityId)}</p>}</div>)}
    </div>
    {!isHero && <>
      {contra && <div className="panel space-y-2 p-3" aria-label="Contradict">
        <p className="text-sm">They hold that <span className="italic">{contestable?.claim ?? 'nothing you can name'}</span>.</p>
        <p className="label">How you say it</p>
        <div className="flex flex-wrap gap-2">{TONE_OPTIONS.map(o => <Button key={o.id} size="sm" variant={tone === o.id ? 'default' : 'outline'} onClick={() => setTone(o.id)}>{o.label}</Button>)}</div>
        <p className="label">On what ground</p>
        <div className="flex flex-wrap gap-2">{GROUND_OPTIONS.map(o => <Button key={o.kind} size="sm" variant={ground === o.kind ? 'default' : 'outline'} onClick={() => setGround(o.kind)}>{o.label}</Button>)}
          <Button size="sm" variant={!ground ? 'default' : 'outline'} onClick={() => setGround(undefined)}>No reason</Button></div>
        <p className="text-xs italic text-muted-foreground">Anything typed in the box above becomes your reason.</p>
        <Button size="sm" disabled={!contestable} onClick={doContradict}>Contradict them</Button>
      </div>}
      {trading && <div className="panel space-y-2 p-3" aria-label="Barter">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><p className="label">You offer</p>{!mine.length && <p className="italic text-muted-foreground">You carry nothing.</p>}
            {mine.map(i => <label key={i.id} className="flex items-start gap-1"><input type="checkbox" checked={give.includes(i.id)} onChange={() => toggle(setGive, i.id)} /><span>{i.name} <span className="label">{i.kind}</span></span></label>)}</div>
          <div><p className="label">You ask for</p>{!theirs.length && <p className="italic text-muted-foreground">They carry nothing.</p>}
            {theirs.map(i => <label key={i.id} className="flex items-start gap-1"><input type="checkbox" checked={take.includes(i.id)} onChange={() => toggle(setTake, i.id)} /><span>{i.name} <span className="label">{i.kind} · worth {itemWorth(c, i)} to them</span></span></label>)}</div>
        </div>
        <Button size="sm" disabled={!give.length && !take.length} onClick={doBarter}>Propose the exchange</Button>
      </div>}
    </>}
  </section>;
}

/** A visit dialog, used from the desk and the register. */
export function Encounter({ s, setS, target, onClose }: { s: AmnesiacState; setS: (s: AmnesiacState) => void; target: EncounterTarget; onClose: () => void }) {
  const c = s.characters.find(x => x.id === target.residentId);
  const community = s.world?.communities.find(g => g.id === target.communityId);
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}>
    <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto bg-paper">
      <DialogTitle className="font-display text-2xl">{c ? characterName(c, 0) : 'A resident'}{community ? ` · ${community.name}` : ''}</DialogTitle>
      <DialogDescription className="label">A visit · everything said is written into the journal</DialogDescription>
      <Conversation key={`${target.residentId}:${target.question ?? ''}`} s={s} setS={setS} residentId={target.residentId} initialQuestion={target.question} />
      <Button className="btn-ink" onClick={onClose}>Take your leave</Button>
    </DialogContent>
  </Dialog>;
}
