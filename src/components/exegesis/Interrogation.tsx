import { useEffect, useRef, useState } from 'react';
import { WITNESSES, ask, claimsIn, confront, termOf, type Claim, type LogEntry, type WitnessId } from '@/lib/interrogation';

type Line = { who: WitnessId | 'you'; text: string };
const ORDER: WitnessId[] = ['elder', 'reeve', 'bran'];

function Speech({ text, onWord }: { text: string; onWord: (t: string) => void }) {
  return <>{text.split(/(\s+)/).map((w, i) => {
    const t = termOf(w);
    return t ? <button key={i} onClick={() => onWord(t)} className="underline decoration-dotted underline-offset-4 hover:text-primary">{w}</button> : <span key={i}>{w}</span>;
  })}</>;
}

export function Interrogation() {
  const start = useRef(Date.now());
  const [who, setWho] = useState<WitnessId>('elder');
  const [talk, setTalk] = useState<Record<WitnessId, Line[]>>(() => Object.fromEntries(ORDER.map(w => [w, [{ who: w, text: WITNESSES[w].opening }]])) as Record<WitnessId, Line[]>);
  const [carried, setCarried] = useState<Claim[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [done, setDone] = useState(false);
  const [r, setR] = useState({ noticed: '', happening: '', ah: '' });
  const t = () => Math.round((Date.now() - start.current) / 1000);
  const add = (l: Line[]) => setTalk(s => ({ ...s, [who]: [...s[who], ...l] }));

  useEffect(() => { setLog(l => [...l, { t: t(), kind: 'meet', who }]); }, [who]);
  useEffect(() => { try { localStorage.setItem('exegesis-blind-v1', JSON.stringify(log)); } catch { /* ignore */ } }, [log]);

  const press = (term: string) => {
    const reply = ask(who, term);
    add([{ who: 'you', text: `“${term}”?` }, { who, text: reply }]);
    setLog(l => [...l, { t: t(), kind: 'ask', who, term, known: reply !== WITNESSES[who].unknown }]);
    const nc = claimsIn(who, term).filter(c => !carried.some(x => x.id === c.id));
    if (nc.length) setCarried(c => [...c, ...nc]);
  };
  const put = (c: Claim) => {
    add([{ who: 'you', text: `Someone told me: “${c.quote}”` }, { who, text: confront(who, c.id) }]);
    setLog(l => [...l, { t: t(), kind: 'confront', who, claim: c.id }]);
  };

  if (done) {
    const submitted = log.some(e => e.kind === 'reflect');
    return <div className="mx-auto max-w-2xl p-8 space-y-5 font-serif">
      {(['noticed', 'happening', 'ah'] as const).map(k => <label key={k} className="block space-y-2">
        <span className="text-lg">{{ noticed: 'What did you notice?', happening: 'What do you think is going on here?', ah: 'Did anything suddenly make sense together? When?' }[k]}</span>
        <textarea className="w-full min-h-24 rounded border border-border bg-card p-3" value={r[k]} onChange={e => setR({ ...r, [k]: e.target.value })} />
      </label>)}
      {!submitted ? <button className="rounded bg-primary px-4 py-2 text-primary-foreground" onClick={() => setLog(l => [...l, { t: t(), kind: 'reflect', ...r }])}>Done</button>
        : <details className="text-sm"><summary className="cursor-pointer">Thank you. Session record (for the tester)</summary><pre className="mt-2 max-h-96 overflow-auto rounded bg-muted p-3 text-xs">{JSON.stringify(log, null, 1)}</pre></details>}
    </div>;
  }

  const w = WITNESSES[who];
  return <div className="mx-auto grid max-w-5xl gap-6 p-6 font-serif md:grid-cols-[14rem_1fr]">
    <nav className="space-y-2">
      {ORDER.map(id => <button key={id} onClick={() => setWho(id)} className={`block w-full rounded border p-3 text-left ${id === who ? 'border-primary bg-card' : 'border-border'}`}>{WITNESSES[id].name}</button>)}
      <button onClick={() => setDone(true)} className="mt-6 block w-full rounded border border-border p-2 text-sm text-muted-foreground">I'm finished</button>
    </nav>
    <section className="space-y-4">
      <p className="italic text-muted-foreground">{w.look}</p>
      <div className="space-y-3 rounded border border-border bg-card p-4 leading-relaxed">
        {talk[who].map((l, i) => <p key={i} className={l.who === 'you' ? 'text-muted-foreground' : ''}>{l.who === 'you' ? l.text : <Speech text={l.text} onWord={press} />}</p>)}
      </div>
      {carried.length > 0 && <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Put to them what someone said:</p>
        {carried.filter(c => c.by !== who).map(c => <button key={c.id} onClick={() => put(c)} className="block w-full rounded border border-border p-2 text-left text-sm hover:border-primary">“{c.quote}” — {WITNESSES[c.by].name.toLowerCase()}</button>)}
      </div>}
    </section>
  </div>;
}
