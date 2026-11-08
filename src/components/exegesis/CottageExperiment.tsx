import { useMemo, useState } from 'react';
import {
  ANOMALIES, emptyBench, notice, link, strain, corroborate, clusters, clusterStatus, describeFacets,
  type Workbench,
} from '@/lib/cottage-braid';

type Scene = 'inside' | 'yard';
type Who = 'elder' | 'daughter' | 'child' | 'reeve';

/** Speech: [[text, topic?]] — words with a topic are clickable. */
type Line = { say: [string, string?][]; reveals?: string };

const OPEN: Record<Who, Line> = {
  elder: { say: [["Don't sit there letting the draft in. The meal already tastes of "], ['ditch', 'soup'], [", and "], ['Bran', 'pin'], [" isn't back from the lower ditch with the "], ['spare pin', 'pin'], ['.']], reveals: 'soup' },
  daughter: { say: [["Mind your feet. I need this done before we're all "], ['on the bank', 'muster'], [' by midday.']], reveals: 'muster' },
  child: { say: [['You slept on '], ["Grandfather's tooth", 'blade'], ["'s bench."]] },
  reeve: { say: [['Bran back yet? Then we\'re short the '], ['fourth section', 'fourth'], ['.']], reveals: 'fourth' },
};

/** Answers when asked about an anomaly. Orientation first; nobody explains the system. */
const ASK: Record<Who, Partial<Record<string, Line>>> = {
  elder: {
    blade: { say: [["You keep it greased. You don't use it, you keep it "], ['ready', 'muster'], ['.']] },
    pegs: { say: [["They've always been there. Leave them."]] },
    soup: { say: [["The well's low. Everything low tastes of "], ['the bank', 'bank'], [' this month.']] },
    pin: { say: [["He should have been back an hour ago. My brother was never late, and look what it got him."]] },
    repair: { say: [["The smith wants coin we don't have. Wire holds."]] },
    post: { say: [['Ask the man with the rod. He likes that post more than his wife.']] },
    fourth: { say: [["Four's ours. Four was always ours."]] },
  },
  daughter: {
    blade: { say: [["It's pitched for a man's shoulders. Try lifting that grey muck with a spade and your wrists are done by dusk."]] },
    pegs: { say: [["Mother won't let anyone move them. The fourth split once and she had it replaced the same day."]] },
    muster: { say: [["When the water turns, everyone with a "], ['blade', 'blade'], [' stands on the bank. Not before.']] },
    pin: { say: [["Bran's twelve. He thinks running counts as hurrying."]] },
    repair: { say: [["Cracked the winter I was born. Iron's dear."]] },
    post: { say: [["Depends who's asking. Carrying a blade, it tells you where to report. Carrying a ledger, who's fallen behind."]] },
    rod: { say: [["He pushes it in till it stops. If it stops too soon, someone hasn't dug."]] },
  },
  child: {
    blade: { say: [["Grandfather's tooth. When the big water comes, it bites the river back."]] },
    pegs: { say: [['One for each time the river tried to get inside.']] },
    soup: { say: [["I like it. It tastes like stones."]] },
    pin: { say: [["Bran's going to get shouted at."]] },
    bank: { say: [["If you fall in the ditch the mud keeps your boots."]] },
  },
  reeve: {
    fourth: { say: [["A section is a section. If one goes soft the river doesn't ask whose turn it was."]] },
    post: { say: [['Five cuts, five households. Somebody always thinks theirs is the short one.']] },
    rod: { say: [['Firm to the second mark, or you dig again.']] },
    blade: { say: [["Registered. Repaired. It'll do, if there's someone to swing it."]] },
    pegs: { say: [["Old houses keep their own count. Some still think the bank's in their walls."]] },
  },
};

const INSPECT: Record<Scene, { id: string; label: string; x: number; y: number; w: number; h: number }[]> = {
  inside: [
    { id: 'blade', label: 'Something leaning by the door', x: 610, y: 150, w: 50, h: 170 },
    { id: 'repair', label: 'A glint of wire on the iron', x: 620, y: 230, w: 30, h: 26 },
    { id: 'pegs', label: 'Marks above the door', x: 560, y: 60, w: 150, h: 30 },
  ],
  yard: [
    { id: 'post', label: 'A squared post', x: 150, y: 170, w: 40, h: 150 },
    { id: 'bank', label: 'The long rise beyond the water', x: 260, y: 80, w: 500, h: 100 },
  ],
};

export function CottageExperiment() {
  const [scene, setScene] = useState<Scene>('inside');
  const [bench, setBench] = useState<Workbench>(emptyBench());
  const [step, setStep] = useState(0);
  const [talk, setTalk] = useState<{ who: Who; line: Line } | null>(null);
  const [gaze, setGaze] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [yardActs, setYardActs] = useState(0);
  const [phase, setPhase] = useState(0); // 0 none, 1 reeve, 2 boy, 3 tablet

  const tick = (w: Workbench, inYard = scene === 'yard') => {
    setStep(s => s + 1);
    let next = w, p = phase;
    if (inYard) {
      const n = yardActs + 1; setYardActs(n);
      if (p === 0 && n >= 2) p = 1;
      else if (p === 1 && n >= 4) { p = 2; next = corroborate(notice(next, 'boy'), 'boy'); }
      else if (p === 2 && n >= 5) { p = 3; next = corroborate(notice(next, 'tablet'), 'tablet'); }
    }
    if (p !== phase) setPhase(p);
    setBench(next);
  };

  const observe = (id: string) => { setGaze(id); setTalk(null); tick(notice(bench, id)); };
  const speak = (who: Who, line: Line) => {
    setTalk({ who, line }); setGaze(null);
    let w = bench;
    if (line.reveals) { w = notice(w, line.reveals); if (line.reveals === 'fourth') w = corroborate(w, 'fourth'); }
    if (who === 'elder' && line === OPEN.elder) w = notice(w, 'pin');
    if (who === 'reeve') w = notice(w, 'rod');
    tick(w);
  };
  const ask = (who: Who, topic: string) => {
    const l = ASK[who][topic] ?? { say: [[who === 'child' ? 'Dunno.' : 'Hm.']] as [string, string?][] };
    speak(who, l);
  };
  const choose = (id: string) => {
    if (!pick) { setPick(id); return; }
    if (pick === id) { setPick(null); return; }
    const r = link(bench, pick, id, step);
    setPick(null);
    if (r.outcome === 'no-pattern') setToast(`No visible pattern between these yet.`);
    else if (r.outcome === 'linked') {
      const l = r.bench.links[r.bench.links.length - 1];
      setToast(`Possible correspondence: ${describeFacets(l?.shared ?? [])}.`);
      setBench(r.bench);
    }
  };

  const groups = useMemo(() => clusters(bench), [bench]);
  const people: Who[] = scene === 'inside' ? ['elder', 'daughter', 'child'] : phase >= 1 ? ['reeve'] : [];
  const firstAh = bench.reliefs[0];

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-4 p-4 min-h-screen bg-paper text-ink">
      <section className="space-y-3">
        <svg viewBox="0 0 800 400" className="w-full border border-ink bg-paper-deep" role="img" aria-label={scene === 'inside' ? 'Inside the cottage' : 'The yard'}>
          {scene === 'inside' ? <Inside /> : <Yard phase={phase} />}
          {INSPECT[scene].map(h => (
            <rect key={h.id} x={h.x} y={h.y} width={h.w} height={h.h} fill="transparent" className="cursor-pointer hover:stroke-[var(--vermilion)]" strokeWidth={2} onClick={() => observe(h.id)}>
              <title>{h.label}</title>
            </rect>
          ))}
          {people.map(p => {
            const pos = { elder: [150, 250], daughter: [330, 260], child: [500, 330], reeve: [470, 250] }[p];
            return <g key={p} className="cursor-pointer" onClick={() => speak(p, OPEN[p])}><Figure x={pos[0]!} y={pos[1]!} small={p === 'child'} who={p} /></g>;
          })}
          <rect x={scene === 'inside' ? 560 : 20} y={scene === 'inside' ? 95 : 300} width={scene === 'inside' ? 40 : 80} height={scene === 'inside' ? 230 : 60} fill="transparent" className="cursor-pointer" onClick={() => { setScene(scene === 'inside' ? 'yard' : 'inside'); setTalk(null); setGaze(null); }}>
            <title>{scene === 'inside' ? 'The door' : 'Back inside'}</title>
          </rect>
        </svg>
        <p className="text-sm text-muted-foreground">Click people, things, and the door. Underlined words in speech can be asked about.</p>

        {gaze && <div className="border border-ink p-3 bg-card"><p className="font-display">{ANOMALIES[gaze]!.seen}</p></div>}
        {talk && (
          <div className="border border-ink p-3 bg-card space-y-2">
            <p className="text-lg">
              {talk.line.say.map(([t, topic], i) => topic
                ? <button key={i} className="underline decoration-vermilion underline-offset-4 hover:text-vermilion" onClick={() => { const w = notice(bench, topic); setBench(w); ask(talk.who, topic); }}>{t}</button>
                : <span key={i}>{t}</span>)}
            </p>
            {bench.seen.length > 0 && (
              <div className="flex flex-wrap gap-1 text-xs">
                <span className="text-muted-foreground mr-1">Ask about:</span>
                {bench.seen.map(id => <button key={id} className="border border-ink px-1.5 hover:bg-paper-deep" onClick={() => ask(talk.who, id)}>{ANOMALIES[id]!.title}</button>)}
              </div>
            )}
          </div>
        )}
      </section>

      <aside className="border border-ink p-3 bg-card space-y-3 h-fit">
        <header className="flex items-baseline justify-between">
          <h2 className="font-display text-xl">Notebook</h2>
          <span className="font-mono text-sm" aria-label="independent mysteries">mysteries: {strain(bench)}</span>
        </header>
        <p className="text-xs text-muted-foreground">Select two notes to propose that they belong together.</p>
        {toast && <p className="text-sm text-indigo">{toast}</p>}
        {groups.length === 0 && <p className="text-sm italic">Nothing noted yet.</p>}
        {groups.map(g => (
          <div key={g.join()} className="border border-ink/40 p-2 space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{clusterStatus(bench, g)}</p>
            {g.map(id => (
              <button key={id} onClick={() => choose(id)} className={`block w-full text-left text-sm px-1 ${pick === id ? 'bg-vermilion text-primary-foreground' : 'hover:bg-paper-deep'}`}>{ANOMALIES[id]!.title}</button>
            ))}
          </div>
        ))}
        {firstAh && (
          <p className="text-xs border-t border-ink/30 pt-2">First relief at action {firstAh.at}: two separate puzzles became one ({firstAh.why}).</p>
        )}
      </aside>
    </div>
  );
}

/* ---------- Procedural scenes, token colours only ---------- */

const ink = 'var(--ink)', paper = 'var(--paper)', deep = 'var(--paper-deep)', indigo = 'var(--indigo)', verm = 'var(--vermilion)';

function Inside() {
  return (
    <g>
      <rect width="800" height="400" fill={deep} />
      <rect y="330" width="800" height="70" fill={paper} stroke={ink} />
      <rect x="40" y="250" width="160" height="80" fill={ink} opacity=".85" />
      <ellipse cx="120" cy="250" rx="40" ry="12" fill={verm} opacity=".7" />
      <path d="M100 240 q20 -60 0 -110 M130 240 q-15 -50 10 -100" stroke={ink} fill="none" opacity=".4" />
      <rect x="250" y="290" width="200" height="16" fill={ink} /><rect x="262" y="306" width="8" height="24" fill={ink} /><rect x="430" y="306" width="8" height="24" fill={ink} />
      <rect x="560" y="95" width="140" height="235" fill={paper} stroke={ink} strokeWidth="3" />
      <rect x="555" y="80" width="150" height="15" fill={ink} />
      {[0, 1, 2, 3, 4].map(i => <rect key={i} x={575 + i * 26} y={66} width="6" height="16" fill={i === 3 ? paper : ink} stroke={ink} />)}
      <line x1="635" y1="160" x2="635" y2="320" stroke={ink} strokeWidth="5" />
      <path d="M635 300 q30 10 25 -30" stroke={indigo} strokeWidth="9" fill="none" />
      <rect x="622" y="190" width="26" height="6" fill={ink} /><rect x="622" y="250" width="26" height="6" fill={ink} transform="rotate(90 635 253)" />
      <circle cx="635" cy="243" r="5" fill="none" stroke={verm} strokeWidth="2" />
      <path d="M640 285 q15 15 20 -10" stroke="var(--muted-foreground)" strokeWidth="6" fill="none" />
    </g>
  );
}

function Yard({ phase }: { phase: number }) {
  return (
    <g>
      <rect width="800" height="400" fill={paper} />
      <path d="M0 200 L800 140 L800 180 L0 240Z" fill={deep} stroke={ink} />
      <path d="M0 175 Q400 60 800 110 L800 145 L0 205Z" fill={indigo} opacity=".25" />
      <path d="M200 140 Q480 50 800 70 L800 110 Q450 90 200 160Z" fill={deep} stroke={ink} />
      {[300, 380, 460].map(x => <g key={x}><line x1={x} y1="85" x2={x} y2="65" stroke={ink} strokeWidth="3" /><circle cx={x} cy="60" r="5" fill={ink} /></g>)}
      <rect x="160" y="170" width="22" height="150" fill={deep} stroke={ink} strokeWidth="2" />
      {[0, 1, 2, 3, 4].map(i => <line key={i} x1="162" x2="180" y1={190 + i * 14} y2={190 + i * 14} stroke={ink} strokeWidth="2" />)}
      <rect x="160" y="260" width="22" height="60" fill="var(--muted-foreground)" opacity=".5" />
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${i * 60} ${320 + (i % 3) * 18} q15 -6 30 0`} stroke={ink} fill="none" opacity=".4" />)}
      <rect x="20" y="300" width="80" height="60" fill={deep} stroke={ink} />
      {phase >= 2 && <g><Figure x={phase >= 3 ? 210 : 620} y={phase >= 3 ? 270 : 240} small who="boy" /><line x1={phase >= 3 ? 222 : 632} y1={phase >= 3 ? 220 : 190} x2={phase >= 3 ? 250 : 660} y2={phase >= 3 ? 170 : 140} stroke={ink} strokeWidth="3" /></g>}
    </g>
  );
}

function Figure({ x, y, small, who }: { x: number; y: number; small?: boolean; who: string }) {
  const s = small ? 0.6 : 1;
  const cloak = { elder: indigo, daughter: verm, child: ink, reeve: ink, boy: verm }[who] ?? ink;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-26 80 L-18 0 Q0 -14 18 0 L26 80Z" fill={cloak} opacity=".85" stroke={ink} />
      <circle cy="-24" r="17" fill={paper} stroke={ink} strokeWidth="2" />
      {who === 'elder' && <path d="M-17 -30 Q0 -52 17 -30" fill={deep} stroke={ink} />}
      {who === 'reeve' && <><line x1="30" y1="-40" x2="20" y2="90" stroke={ink} strokeWidth="4" /><rect x="-30" y="30" width="14" height="18" fill={deep} stroke={ink} /></>}
      <circle cx="-6" cy="-25" r="2" fill={ink} /><circle cx="6" cy="-25" r="2" fill={ink} />
    </g>
  );
}
