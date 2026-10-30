import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AmnesiacState, CharacterCard } from '@/lib/amnesiac';
import type { ConversationMemory } from '@/lib/dialogue';
import { dialogueSpans, isParticular, LENSES, prismQuestions, selectedSpan, type DialogueSpan, type Lens, type PrismMode } from '@/lib/dialogue-gloss';
import { buildCompendiumEntry, type LinkedTerm } from '@/lib/compendium';
import { recordCompendiumReading } from '@/lib/settlement-inquiries';
import { CompendiumDrawer } from './CompendiumDrawer';
import { WikiLink, WikiScope } from './WikiLink';

/** The selection is local to this reply; older speech never inherits a newer evidence pointer. */
export function DialogueReply({ s, resident, text, memory, active, onAsk, naming, onName, onState }: { naming?: string | undefined; onName?: (q: string) => void; onState?: ((s: AmnesiacState) => void) | undefined; s: AmnesiacState; resident: CharacterCard; text: string; memory?: ConversationMemory | undefined; active: boolean; onAsk: (q: string) => void }) {
  const [entries, setEntries] = useState<{ entityId: string; text: string }[]>([]);
  const follow = (term: Pick<LinkedTerm, 'entityId' | 'text'>) => { setEntries(xs => [...xs, term]); onState?.(recordCompendiumReading(s, resident.id, term.entityId, term.text)); };
  const current = entries.at(-1);
  const entry = current ? buildCompendiumEntry(s, resident, current.entityId, current.text) : undefined;
  const [selected, setSel] = useState<DialogueSpan>();
  const [lens, setLens] = useState<Lens>();
  const [mode, setMode] = useState<PrismMode>('particular');
  const setSelected = (x: DialogueSpan | undefined) => { setSel(x); setLens(undefined); setMode(x && !isParticular(x) ? 'customary' : 'particular'); };
  const spans = dialogueSpans(s, resident, text, memory);
  const capture = (el: HTMLParagraphElement) => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) return;
    const before = range.cloneRange();
    before.selectNodeContents(el); before.setEnd(range.startContainer, range.startOffset);
    const span = selectedSpan(text, before.toString().length, before.toString().length + range.toString().length);
    if (span) setSelected(span);
  };
  const pieces = [];
  let cursor = 0;
  for (const span of spans) {
    pieces.push(text.slice(cursor, span.start));
    pieces.push(span.entityId ? <WikiLink key={span.start} term={{entityId:span.entityId,text:span.head ?? span.text}}>{span.text}</WikiLink> : <Button key={span.start} variant="link" type="button" className="inline h-auto max-w-full whitespace-normal rounded-none p-0 align-baseline [font:inherit] text-inherit decoration-indigo/50 underline decoration-dotted underline-offset-4 hover:text-vermilion hover:decoration-vermilion" aria-label={`Explore ${span.text}`} aria-pressed={selected?.start === span.start && selected?.end === span.end} onClick={() => { if (window.getSelection()?.isCollapsed !== false) setSelected(span); }}>{span.text}</Button>);
    cursor = span.end;
  }
  pieces.push(text.slice(cursor));
  const questions = selected && lens ? prismQuestions(s, resident, text, selected, lens, mode, active ? memory : undefined) : [];
  const canIdea = selected ? selected.kind !== 'person' && selected.kind !== 'place' : false;
  const canThis = selected ? isParticular(selected) || selected.kind === 'thread' : false;
  return <WikiScope s={s} c={resident}><div>
    {entry && <CompendiumDrawer s={s} entry={entry} onClose={() => setEntries([])} onFollow={follow} onBack={entries.length > 1 ? () => setEntries(xs => xs.slice(0, -1)) : undefined} onAsk={onAsk} />}
    <p className="break-words leading-snug" data-dialogue-reply onPointerUp={e => capture(e.currentTarget)} onKeyUp={e => capture(e.currentTarget)} onTouchEnd={e => capture(e.currentTarget)}>{pieces}</p>
    {selected && <div className="mt-2 space-y-2 border-l-2 border-vermilion py-1 pl-3" aria-label="Phrase inquiry">
      <div className="flex items-start justify-between gap-2"><p className="min-w-0 break-words font-display text-indigo">“{selected.text}”</p><Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" aria-label="Close phrase inquiry" onClick={() => setSelected(undefined)}><X /></Button></div>
      {canIdea && canThis && <div className="flex gap-1" role="radiogroup" aria-label="Ask about">
        <Button type="button" size="sm" variant={mode === 'particular' ? 'default' : 'ghost'} role="radio" aria-checked={mode === 'particular'} onClick={() => setMode('particular')}>This one</Button>
        <Button type="button" size="sm" variant={mode === 'customary' ? 'default' : 'ghost'} role="radio" aria-checked={mode === 'customary'} onClick={() => setMode('customary')}>The idea, here</Button>
      </div>}
      <div className="grid grid-cols-6 gap-1" aria-label="Six inquiries">{LENSES.map(l => <Button key={l} type="button" size="sm" variant={lens === l ? 'default' : 'outline'} className="px-1 capitalize" aria-pressed={lens === l} onClick={() => setLens(l)}>{l}</Button>)}</div>
      {naming && onName && active && <Button type="button" size="sm" variant="ghost" className="h-auto max-w-full justify-start whitespace-normal py-1 text-left text-indigo hover:text-vermilion" aria-label="Name what is present" onClick={() => { setSelected(undefined); onName(naming); }}>Name it: “{naming}”</Button>}
      {lens && <div className="flex flex-col gap-1">{questions.map(q => <Button key={q.id} type="button" size="sm" variant="ghost" className="h-auto max-w-full justify-start whitespace-normal py-1 text-left italic hover:text-vermilion" onClick={() => { setSelected(undefined); window.getSelection()?.removeAllRanges(); onAsk(q.question); }}>“{q.question}”</Button>)}</div>}
    </div>}
  </div></WikiScope>;
}