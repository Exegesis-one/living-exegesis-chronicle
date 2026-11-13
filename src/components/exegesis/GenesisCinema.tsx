import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, FastForward, RotateCcw, GitBranch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { GenesisFrame, GenesisHistory } from '@/lib/genesis-history';
import type { PrimitiveMark } from '@/lib/genesis-primitives';
import { frameDuration, nextFrame, playbackDecision } from '@/lib/genesis-playback';
import { WorldCanvas } from './WorldCanvas';
import { glossText } from '@/lib/native-gloss';
import type { TrackRow } from '@/lib/world-canvas';
import { OrganismPlate } from './OrganismPlate';
import { FirstCellScene } from './FirstCellScene';
import type { NativeCivilization } from '@/lib/native-civilization';

function Mark({ mark }: { mark: PrimitiveMark }) {
  const { kind, x, y, size: r, angle } = mark;
  const shape = kind === 'envelope' ? <ellipse rx={r} ry={r * 0.8} />
    : kind === 'template' ? <path d={`M ${-r} 0 Q 0 ${-r} ${r} 0 Q 0 ${r} ${-r} 0 M 0 ${-r / 2} L 0 ${r / 2}`} />
    : kind === 'compartment' ? <ellipse rx={r} ry={r * 0.65} />
    : kind === 'catalyst' ? <path d={`M 0 ${-r} L ${r} 0 L 0 ${r} L ${-r} 0 Z`} />
    : kind === 'axis' ? <path d={`M 0 ${-r} Q 8 0 0 ${r}`} />
    : kind === 'tether' ? <path d={`M 0 0 Q ${-r / 3} ${-r / 2} 0 ${-r} M 0 ${-r} l -5 -5 m 5 5 l 5 -5`} />
    : kind === 'module' ? <path d={`M ${-r} 0 Q 0 ${-r / 2} ${r} 0 Q 0 ${r / 2} ${-r} 0`} />
    : kind === 'aperture' ? <path d={`M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0 M ${-r} 4 L ${r} 4`} />
    : <path d={`M ${-r} ${-r / 2} L ${r} ${r / 2} M ${-r} 0 L ${r} ${r} M ${-r} ${r / 2} L ${r} ${-r / 2}`} />;
  return <g transform={`translate(${x} ${y}) rotate(${angle})`} className={`genesis-mark genesis-${kind}`} data-primitive={kind}>{shape}</g>;
}
const position = (i: number, count: number) => {
  if (count === 1) return { x: 500, y: 330 };
  const columns = Math.ceil(Math.sqrt(count * 1.5)), rows = Math.ceil(count / columns);
  return { x: 80 + (i % columns) * 840 / Math.max(1, columns - 1), y: 90 + Math.floor(i / columns) * 480 / Math.max(1, rows - 1) };
};
function DescentPlate({ frame, index }: { frame: GenesisFrame; index: number }) {
  const [box, setBox] = useState([0, 0, 1000, 660]);
  const current = useRef([0, 0, 1000, 660]);
  useEffect(() => {
    const count = frame.compositions.length, focus = position(Math.min(frame.focus, Math.max(0, count - 1)), count);
    const close = count > 1 && index % 3 !== 0;
    const width = close ? Math.max(220, 1000 / Math.sqrt(count) * 3) : 1000;
    const target = close ? [focus.x - width / 2, focus.y - width * 0.33, width, width * 0.66] : [0, 0, 1000, 660];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { current.current = target; setBox(target); return; }
    const from = [...current.current]; let start: number | undefined; let request = 0;
    const animate = (time: number) => {
      start ??= time; const t = Math.min(1, (time - start) / 700), ease = t * t * (3 - 2 * t);
      current.current = target.map((v, i) => (from[i] ?? v) + (v - (from[i] ?? v)) * ease);
      setBox(current.current); if (t < 1) request = requestAnimationFrame(animate);
    };
    request = requestAnimationFrame(animate); return () => cancelAnimationFrame(request);
  }, [frame, index]);
  return <svg className="genesis-inset-plate" viewBox={box.join(' ')} role="img" aria-label={`Magnified record — ${frame.epoch}: ${frame.label}`}>
    <defs><pattern id="genesis-lines" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 0 28 L 28 0" className="genesis-hatching" /></pattern></defs>
    <rect x="-1000" y="-1000" width="3000" height="3000" fill="url(#genesis-lines)" />
    {frame.compositions.map((c, i) => {
      const p = position(i, frame.compositions.length), scale = frame.compositions.length > 32 ? 0.5 : frame.compositions.length === 1 ? 3 : 1.4;
      return <g key={`${c.id}:${i}`} transform={`translate(${p.x} ${p.y}) scale(${scale})`} data-entity={c.id}>
        {c.marks.map(mark => <Mark key={mark.id} mark={mark} />)}
        {frame.compositions.length < 10 && <text y="70" textAnchor="middle" className="genesis-specimen-id">{c.id}</text>}
      </g>;
    })}
    {!frame.compositions.length && <path d="M 270 360 L 450 360 M 550 360 L 730 360 M 480 330 L 520 390 M 480 390 L 520 330" className="genesis-missing-edge" />}
  </svg>;
}

export function GenesisCinema({ history, records, progress, ready, onEnter, blocked = false, world = null }: { history: GenesisHistory | null; records: GenesisFrame[]; progress: number; ready: boolean; onEnter: () => void; blocked?: boolean; world?: NativeCivilization | null }) {
  const [index, setIndex] = useState(0), [paused, setPaused] = useState(false), [speed, setSpeed] = useState(4), [tracked, setTracked] = useState<TrackRow[]>([]), [caption, setCaption] = useState(''), [ancestry, setAncestry] = useState(false);
  const frames = useMemo(() => [...(history?.frames ?? []), ...records], [history, records]), frame = frames[index];
  const entered = useRef(false), completed = useRef(new Set<string>());
  // The opening division sequence plays before the recorded descent frames begin.
  const [prologue, setPrologue] = useState(true), [cellStage, setCellStage] = useState(false), [resetKey, setResetKey] = useState(0);
  const firstCells = world?.descent.origin.cells;
  // After the division sequence, the first cells (LUCA, then LECA) are drawn from the model's gene events before the recorded descent starts.
  const endPrologue = useCallback(() => { setPrologue(false); setCellStage(!!firstCells); }, [firstCells]), endCells = useCallback(() => setCellStage(false), []);
  useEffect(() => {
    if (!frame || paused || prologue || cellStage) return;
    const timer = setTimeout(() => {
      completed.current.add(frame.id);
      const decision = playbackDecision(index, frames.length, paused, ready, blocked || frames.some(f => f.gap), completed.current, frames.map(f => f.id));
      if (decision === 'advance') { const { next, skipped } = nextFrame(frames, index); skipped.forEach(k => completed.current.add(frames[k]!.id)); setIndex(next); }
      else if (decision === 'wait' && ready && !blocked && !frames.some(f => f.gap)) {
        const missing = frames.findIndex(f => !completed.current.has(f.id));
        if (missing >= 0) setIndex(missing);
      }
      else if (decision === 'enter' && !entered.current) { entered.current = true; onEnter(); }
    }, frameDuration(frame, frames, index) / speed);
    return () => clearTimeout(timer);
  }, [paused, speed, index, frame, frames, ready, blocked, onEnter, prologue, cellStage]);
  const parentIds = new Set(frame?.compositions.flatMap(c => c.parentIds) ?? []);
  const parents = frames.filter(f => f.compositions.some(c => parentIds.has(c.id)));
  return <main className="genesis-page">
    <header className="genesis-header"><div><span className="genesis-eyebrow">The living manuscript</span><h1>EXEGESIS</h1></div><span className="genesis-seed">{history ? `World ${history.seed}` : 'Opening the book'}</span></header>
    <div className="genesis-title"><div><p className="genesis-eyebrow">{prologue ? 'The first divisions, from this world\'s substrate' : cellStage ? 'The first cells, from this world\'s chemistry' : frame?.epoch ?? 'Genesis'}</p><h2>{prologue ? (caption || 'One body divides') : cellStage ? (caption || 'An enclosed replicator') : glossText(frame?.label ?? 'The first pattern')}</h2></div><span className="genesis-seed">{prologue || cellStage ? 'Opening' : `${index + 1} / ${Math.max(1, frames.length)}`}</span></div>
    <div className="genesis-split">
      <section className="genesis-scene">{cellStage && firstCells ? <FirstCellScene cells={firstCells} speed={speed} paused={paused} onDone={endCells} onCaption={setCaption} /> : history ? <WorldCanvas seed={history.seed} frames={frames} index={index} paused={paused} speed={speed} world={world} prologue={prologue} onPrologueDone={endPrologue} resetKey={resetKey} onTrack={setTracked} onCaption={setCaption} /> : <div className="genesis-waiting"><span className="genesis-initial-mark" /></div>}
        {/* The magnified record opens beside the main view; the world itself never leaves the screen. */}
        {!prologue && !cellStage && frame && frame.compositions.length > 0 && <div className="genesis-inset"><span className="genesis-inset-label">Magnified · {frame.epoch}</span><DescentPlate frame={frame} index={index} /></div>}
        <div className="genesis-scene-caption"><span>{prologue ? 'Replayed from the computed cascade' : cellStage ? 'Every dot is a gene the model holds' : `${frame?.compositions.length ?? 0} recorded forms magnified`}</span><span>{frame?.gap ? 'Unconnected model boundary' : 'One continuous world'}</span></div>
      </section>
      <aside className="genesis-codex" aria-label="Genesis record"><div className="genesis-codex-heading"><h3>{frame?.epoch === 'Dictionary usages' ? 'Dictionary' : 'Book of origins'}</h3><GitBranch size={18} /></div>
        <p className={frame?.gap ? 'genesis-gap' : 'genesis-account'}>{glossText(frame?.detail ?? 'Preparing the recorded descent.')}</p>
        <div className="genesis-sources"><h4>Record addresses</h4><div>{frame?.sourceIds.slice(0, 24).map((id, i) => <span key={`${id}:${i}`}>{id}</span>)}{(frame?.sourceIds.length ?? 0) > 24 && <span>+ {(frame?.sourceIds.length ?? 0) - 24} in this frame</span>}</div></div>
        {tracked.length > 0 && (() => {
          const newest = tracked[0]!, ev = newest.node.event;
          return <div className="genesis-tracker"><h4>Lineages · {tracked.filter(t => !t.gone).length} living of {tracked.length} that have appeared</h4>
            <div className="genesis-tracker-card"><OrganismPlate node={newest.node} />
              <p><strong>Newest: {newest.niche === 'harvester' ? 'a maker' : newest.niche === 'ingestor' ? 'an eater' : newest.niche === 'recycler' ? 'a recycler' : 'a cell'} · generation {newest.generation}</strong>
                {newest.node.genome ? `${newest.node.genome.length} genes. ` : ''}{ev ? `${ev.kind === 'capture' ? 'Took in a partner\'s maker module' : ev.kind === 'transfer' ? 'Took a gene from another lineage' : ev.kind === 'duplicate' ? 'A gene was copied' : ev.kind === 'loss' ? 'A gene was lost' : 'A gene shifted'} (${ev.family}).` : 'The founding cell.'}</p></div>
            <ul>{tracked.slice(0, 60).map(t => <li key={t.id} className={`${t.fresh ? 'fresh' : ''}${t.gone ? ' gone' : ''}`}>
              <OrganismPlate node={t.node} className="art" />
              <span className="genesis-tracker-name"><svg viewBox="-1.2 -1.2 2.4 2.4" className="sign" aria-hidden="true" style={{ width: 12, height: 12, verticalAlign: '-2px', marginRight: 4 }}><path d={t.sign} /></svg>{t.niche} · gen {t.generation}{t.node.event && t.node.event.kind !== 'tune' ? ` · ${t.node.event.kind}` : ''}</span>
              <span className="genesis-tracker-bar" title={`${t.cells} of ${t.total} places`}><i style={{ width: `${Math.min(100, Math.max(t.gone ? 0 : 3, (t.cells / Math.max(1, t.total)) * 100 * 4))}%` }} /></span></li>)}</ul></div>;
        })()}
        <Button variant="ghost" className="genesis-ancestry-toggle" onClick={() => setAncestry(v => !v)} aria-expanded={ancestry}><GitBranch size={15} /> Parent records</Button>
        {ancestry && <div className="genesis-parent-records">{parents.length ? parents.map(p => <Button key={p.id} variant="link" onClick={() => { setPaused(true); setIndex(frames.indexOf(p)); }}>{p.label}</Button>) : <p>No recorded parent edge in this model.</p>}</div>}
      </aside>
    </div>
    <footer className="genesis-footer"><div className="genesis-controls">
      <Button variant="outline" size="icon" onClick={() => setPaused(v => !v)} title={paused ? 'Resume descent' : 'Pause descent'} aria-label={paused ? 'Resume descent' : 'Pause descent'}>{paused ? <Play /> : <Pause />}</Button>
      <Button variant="outline" size="icon" onClick={() => setSpeed(v => v === 4 ? 16 : v === 16 ? 1 : 4)} title={`Replay speed ${speed}×`} aria-label={`Replay speed ${speed}×`}><FastForward /></Button><span className="genesis-seed">{speed}×</span>
      <Button variant="ghost" size="icon" onClick={() => { setIndex(0); setPaused(false); setCellStage(false); setPrologue(true); setResetKey(k => k + 1); completed.current.clear(); }} title="Replay origins" aria-label="Replay origins"><RotateCcw /></Button>
    </div><div className="genesis-progress"><span>{ready ? 'World recorded' : 'World developing'} · {Math.round(progress * 100)}%</span><progress value={progress} max={1} aria-label="World preparation" /></div>
    </footer>
  </main>;
}