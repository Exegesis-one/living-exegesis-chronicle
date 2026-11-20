import { useMemo, useState } from 'react';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import { answerAbout, markup, questionsFor, type Span } from '@/lib/native-inquiry';

/** A teller's words with each name she can be asked about marked: click one and the questions she can answer about it are offered, and her answer's names can be asked about in turn. */
export function Testimony({ world, person, text, about }: { world: NativeCivilization; person: NativePerson; text: string; about?: string | undefined }) {
  const [thread, setThread] = useState<{ ref: string; q?: string }[]>([]);
  const spans = useMemo(() => markup(world, person, text), [world, person, text]);
  const ask = (ref: string) => setThread(t => [...t, { ref }]);
  const words = (ss: Span[], keyBase: string) => ss.map((s, i) => s.ref ? <button key={`${keyBase}${i}`} type="button" className="native-askable" onClick={() => ask(s.ref!)}>{s.text}</button> : <span key={`${keyBase}${i}`}>{s.text}</span>);
  return <span className="native-testimony">{words(spans, 't')}{about && <button type="button" className="native-askable" aria-label="Ask about this" onClick={() => ask(about)}> ask ›</button>}
    {thread.map((step, n) => { const qs = questionsFor(world, person, step.ref), done = step.q ? answerAbout(world, person, step.ref, step.q) : undefined;
      return <span key={n} className="native-ask-step" style={{ display: 'block', margin: '0.4rem 0 0 1rem', borderLeft: '2px solid currentColor', paddingLeft: '0.6rem' }}>
        {!step.q && <span className="native-ask-menu" role="menu">{qs.length ? qs.map(q => <button key={q.id} type="button" role="menuitem" className="native-ask-q" style={{ display: 'block' }} onClick={() => setThread(t => t.map((x, i) => i === n ? { ...x, q: q.id } : x))}>{q.label}</button>) : <em>She has nothing to say of that.</em>}</span>}
        {done && <><em>{done.question}</em> {words(done.spans, `a${n}`)}</>}
      </span>; })}
  </span>;
}
