import { useMemo, useRef, useState } from 'react';
import { composeDoll, dress, LIVES, COTTAGE_GARMENTS, type Layer } from '@/lib/paper-doll';
import { GROUND, resolveDrop, type Spot } from '@/lib/cottage-ground';
import {
  ANOMALIES, emptyBench, notice, link, strain, corroborate, clusters, clusterStatus, describeFacets,
  type Workbench,
} from '@/lib/cottage-braid';
import { Inside, Yard, Figure, PaperDoll } from './CottageArt';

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
  const svgRef = useRef<SVGSVGElement>(null);
  const [me, setMe] = useState<Spot>(GROUND.inside.spots[2]!);
  const [drag, setDrag] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const [doll, setDoll] = useState(() => composeDoll(LIVES['scholar']!));
  const [worn, setWorn] = useState<string[]>([]);
  const [why, setWhy] = useState<string | null>(null);
  const toSvg = (cx: number, cy: number) => {
    const el = svgRef.current; const m = el?.getScreenCTM(); if (!el || !m) return { x: 0, y: 0 };
    const pt = new DOMPoint(cx, cy).matrixTransform(m.inverse()); return { x: pt.x, y: pt.y };
  };
  const NPC_POS: Record<Who, [number, number]> = { elder: [150, 250], daughter: [330, 260], child: [500, 330], reeve: [470, 250] };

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

  const drop = (x: number, y: number) => {
    const r = resolveDrop(GROUND[scene], x, y);
    if ('refused' in r) { setWhy(r.refused); return; }
    const spot = r.spot;
    setWhy(`${spot.pose === 'sit' ? 'Sitting on' : 'Standing on'} ${spot.support}.`);
    if (spot.exit) {
      const next = spot.exit; setScene(next); setTalk(null); setGaze(null);
      setMe(next === 'yard' ? GROUND.yard.spots[0]! : GROUND.inside.spots.find(s => s.id === 'threshold')!);
      return;
    }
    setMe(spot);
    const near = people.find(p => Math.hypot(NPC_POS[p][0] - spot.x, NPC_POS[p][1] - spot.y) < 130);
    const thing = INSPECT[scene].find(h => Math.abs(h.x + h.w / 2 - spot.x) < 70);
    if (near) speak(near, OPEN[near]); else if (thing) observe(thing.id);
  };
  const wear = (g: Layer) => { setDoll(d => dress(d, g)); setWorn(w => [...w, g.kind]); setWhy(`Wearing it: ${g.why}.`); };

  const groups = useMemo(() => clusters(bench), [bench]);
  const people: Who[] = scene === 'inside' ? ['elder', 'daughter', 'child'] : phase >= 1 ? ['reeve'] : [];
  const firstAh = bench.reliefs[0];

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-4 p-4 min-h-screen bg-paper text-ink">
      <section className="space-y-3">
        <svg ref={svgRef} viewBox="0 0 800 400" style={{ touchAction: 'none' }}
          onPointerMove={e => { if (drag) { const p = toSvg(e.clientX, e.clientY); setDrag({ ...drag, x: p.x, y: p.y }); } }}
          onPointerUp={() => { if (drag) { drop(drag.x - drag.dx, drag.y - drag.dy); setDrag(null); } }}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { const g = COTTAGE_GARMENTS.find(x => x.kind === e.dataTransfer.getData('text/garment')); const p = toSvg(e.clientX, e.clientY); if (g && Math.hypot(p.x - me.x, p.y - me.y) < 90) wear(g); else if (g) setWhy('Drop it onto yourself to put it on.'); }}
          className="w-full rounded-3xl border-4 border-ink bg-paper-deep overflow-hidden" role="img" aria-label={scene === 'inside' ? 'Inside the cottage' : 'The yard'}>
          {scene === 'inside' ? <Inside /> : <Yard phase={phase} />}
          {INSPECT[scene].map(h => (
            <rect key={h.id} x={h.x} y={h.y} width={h.w} height={h.h} fill="transparent" className="cursor-pointer hover:stroke-[var(--vermilion)]" strokeWidth={2} onClick={() => observe(h.id)}>
              <title>{h.label}</title>
            </rect>
          ))}
          {people.map(p => {
            const pos = NPC_POS[p];
            return <g key={p} className="cursor-pointer" onClick={() => speak(p, OPEN[p])}><Figure x={pos[0]!} y={pos[1]!} small={p === 'child'} who={p} /></g>;
          })}
          <rect x={scene === 'inside' ? 560 : 20} y={scene === 'inside' ? 95 : 300} width={scene === 'inside' ? 40 : 80} height={scene === 'inside' ? 230 : 60} fill="transparent" className="cursor-pointer" onClick={() => { setScene(scene === 'inside' ? 'yard' : 'inside'); setTalk(null); setGaze(null); }}>
            <title>{scene === 'inside' ? 'The door' : 'Back inside'}</title>
          </rect>
          {drag && GROUND[scene].spots.map(sp => <circle key={sp.id} cx={sp.x} cy={sp.y + (sp.pose === 'sit' ? 70 : 92)} r="14" fill="var(--toca-teal)" opacity=".45" stroke="var(--toca-line)" strokeWidth="2" strokeDasharray="4 3" />)}
          {drag && GROUND[scene].refusals.map((f, i) => <rect key={i} x={f.x} y={f.y} width={f.w} height={f.h} rx="12" fill="var(--vermilion)" opacity=".12" />)}
          <g className={drag ? 'cursor-grabbing' : 'cursor-grab'} aria-label="You (drag to move)"
            onPointerDown={e => { const p = toSvg(e.clientX, e.clientY); (e.target as Element).setPointerCapture?.(e.pointerId); setDrag({ x: p.x, y: p.y, dx: p.x - me.x, dy: p.y - me.y }); }}>
            <PaperDoll x={drag ? drag.x - drag.dx : me.x} y={drag ? drag.y - drag.dy : me.y} doll={doll} sit={!drag && me.pose === 'sit'} lifted={!!drag} />
          </g>
        </svg>
        <p className="text-sm text-muted-foreground">Drag yourself around. Teal rings show where the ground will hold you; drop beside someone to talk, beside a thing to look, at the door to go through.</p>
        {why && <p className="text-sm text-indigo">{why}</p>}
        {scene === 'inside' && (
          <div className="flex flex-wrap gap-2 items-center text-xs">
            <span className="text-muted-foreground">Hanging in the cottage (drag onto yourself):</span>
            {COTTAGE_GARMENTS.filter(g => !worn.includes(g.kind)).map(g => (
              <span key={g.kind} draggable onDragStart={e => e.dataTransfer.setData('text/garment', g.kind)} onDoubleClick={() => wear(g)}
                className="cursor-grab rounded-full border-2 border-ink px-3 py-1 bg-card" title={g.why}>{g.kind.replace('-', ' ')}</span>
            ))}
          </div>
        )}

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

