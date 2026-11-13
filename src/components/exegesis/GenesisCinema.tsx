import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, FastForward, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { GenesisFrame, GenesisHistory } from '@/lib/genesis-history';
import { frameDuration, nextFrame, playbackDecision } from '@/lib/genesis-playback';
import { WorldCanvas } from './WorldCanvas';
import { glossText } from '@/lib/native-gloss';
import type { TrackRow } from '@/lib/world-canvas';
import { BiologyPane } from './BiologyPane';
import type { NativeCivilization } from '@/lib/native-civilization';

export function GenesisCinema({ history, records, progress, ready, onEnter, blocked = false, world = null }: { history: GenesisHistory | null; records: GenesisFrame[]; progress: number; ready: boolean; onEnter: () => void; blocked?: boolean; world?: NativeCivilization | null }) {
  const [index, setIndex] = useState(0), [paused, setPaused] = useState(false), [speed, setSpeed] = useState(4), [tracked, setTracked] = useState<TrackRow[]>([]), [caption, setCaption] = useState('');
  const frames = useMemo(() => [...(history?.frames ?? []), ...records], [history, records]), frame = frames[index];
  const entered = useRef(false), completed = useRef(new Set<string>());
  const [localFrames, setLocalFrames] = useState<string[]>([]);
  const localSignatures = useMemo(() => frames.map(f => f.epoch === 'Ecological radiation' ? localFrames[Number(f.id.match(/:(\d+)$/)?.[1] ?? 0)] : undefined), [frames, localFrames]);
  // The opening division sequence plays before the recorded descent frames begin.
  const [prologue, setPrologue] = useState(true), endPrologue = useCallback(() => setPrologue(false), []), [resetKey, setResetKey] = useState(0);
  const firstCells = world?.descent.origin.cells;
  useEffect(() => {
    if (!frame || paused || prologue) return;
    const timer = setTimeout(() => {
      completed.current.add(frame.id);
      const decision = playbackDecision(index, frames.length, paused, ready, blocked || frames.some(f => f.gap), completed.current, frames.map(f => f.id));
      if (decision === 'advance') { const { next, skipped } = nextFrame(frames, index, localSignatures); skipped.forEach(k => { const skippedFrame = frames[k]; if (skippedFrame) completed.current.add(skippedFrame.id); }); setIndex(next); }
      else if (decision === 'wait' && ready && !blocked && !frames.some(f => f.gap)) {
        const missing = frames.findIndex(f => !completed.current.has(f.id));
        if (missing >= 0) setIndex(missing);
      }
      else if (decision === 'enter' && !entered.current) { entered.current = true; onEnter(); }
    }, frameDuration(frame, frames, index) / speed);
    return () => clearTimeout(timer);
  }, [paused, speed, index, frame, frames, ready, blocked, onEnter, prologue, localSignatures]);
  return <main className="genesis-page">
    <header className="genesis-header"><div><span className="genesis-eyebrow">The living manuscript</span><h1>EXEGESIS</h1></div><span className="genesis-seed">{history ? `World ${history.seed}` : 'Opening the book'}</span></header>
    <div className="genesis-title"><div><p className="genesis-eyebrow">{prologue ? 'The first divisions, from this world\'s substrate' : frame?.epoch ?? 'Genesis'}</p><h2>{prologue ? (caption || 'One body divides') : glossText(frame?.label ?? 'The first pattern')}</h2></div><span className="genesis-seed">{prologue ? 'Opening' : `${index + 1} / ${Math.max(1, frames.length)}`}</span></div>
    <div className="genesis-split">
      <section className="genesis-scene">{history ? <WorldCanvas seed={history.seed} frames={frames} index={index} paused={paused} speed={speed} world={world} prologue={prologue} onPrologueDone={endPrologue} resetKey={resetKey} onTrack={setTracked} onCaption={setCaption} onLocalFrames={setLocalFrames} /> : <div className="genesis-waiting"><span className="genesis-initial-mark" /></div>}
        {/* The magnified record opens beside the main view; the world itself never leaves the screen. */}
                <div className="genesis-scene-caption"><span>{prologue ? 'Replayed from the computed cascade' : `${frame?.compositions.length ?? 0} recorded forms`}</span><span>{frame?.gap ? 'Unconnected model boundary' : 'One continuous world'}</span></div>
      </section>
      <BiologyPane cells={firstCells} tracked={tracked} speed={speed} paused={paused} resetKey={resetKey} frames={frames} index={index} body={world?.descent.body} lineages={world?.descent.radiation.nodes} sapient={world?.descent.radiation.nodes.find(n => n.id === world.descent.radiation.sapientId)} />
    </div>
    <footer className="genesis-footer"><div className="genesis-controls">
      <Button variant="outline" size="icon" onClick={() => setPaused(v => !v)} title={paused ? 'Resume descent' : 'Pause descent'} aria-label={paused ? 'Resume descent' : 'Pause descent'}>{paused ? <Play /> : <Pause />}</Button>
      <Button variant="outline" size="icon" onClick={() => setSpeed(v => v === 4 ? 16 : v === 16 ? 1 : 4)} title={`Replay speed ${speed}×`} aria-label={`Replay speed ${speed}×`}><FastForward /></Button><span className="genesis-seed">{speed}×</span>
      <Button variant="ghost" size="icon" onClick={() => { setIndex(0); setPaused(false); setPrologue(true); setResetKey(k => k + 1); completed.current.clear(); }} title="Replay origins" aria-label="Replay origins"><RotateCcw /></Button>
    </div><div className="genesis-progress"><span>{ready ? 'World recorded' : 'World developing'} · {Math.round(progress * 100)}%</span><progress value={progress} max={1} aria-label="World preparation" /></div>
    </footer>
  </main>;
}