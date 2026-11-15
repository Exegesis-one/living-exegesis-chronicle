import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, FastForward, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { GenesisFrame, GenesisHistory } from '@/lib/genesis-history';
import { frameDuration, nextFrame, playbackDecision } from '@/lib/genesis-playback';
import { WorldCanvas } from './WorldCanvas';
import { glossText } from '@/lib/native-gloss';
import type { TrackRow } from '@/lib/world-canvas';
import { BiologyPane } from './BiologyPane';
import { ExegesisIntro } from './ExegesisIntro';
import type { NativeCivilization } from '@/lib/native-civilization';

export function GenesisCinema({ history, records, progress, ready, onEnter, blocked = false, world = null, onOpenSeed, onRollSeed }: { onOpenSeed?: (seed: number) => void; onRollSeed?: () => void; history: GenesisHistory | null; records: GenesisFrame[]; progress: number; ready: boolean; onEnter: () => void; blocked?: boolean; world?: NativeCivilization | null }) {
  const [index, setIndex] = useState(0), [paused, setPaused] = useState(false), [speed, setSpeed] = useState(4), [tracked, setTracked] = useState<TrackRow[]>([]), [caption, setCaption] = useState('');
  const frames = useMemo(() => [...(history?.frames ?? []), ...records], [history, records]), frame = frames[index];
  const entered = useRef(false), completed = useRef(new Set<string>());
  const [seedText, setSeedText] = useState(''), [copied, setCopied] = useState(false);
  const [localFrames, setLocalFrames] = useState<string[]>([]);
  const localSignatures = useMemo(() => frames.map(f => f.epoch === 'Ecological radiation' ? localFrames[Number(f.id.match(/:(\d+)$/)?.[1] ?? 0)] : undefined), [frames, localFrames]);
  // The opening division sequence plays before the recorded descent frames begin.
  const [prologue, setPrologue] = useState(true), endPrologue = useCallback(() => setPrologue(false), []), [resetKey, setResetKey] = useState(0);
  const firstCells = world?.descent.origin.cells;
  // A longer opening buffer: the word holds at least 12 s so the world (and its substrate cache) is ready before playback starts.
  const [held, setHeld] = useState(true);
  useEffect(() => { const t = setTimeout(() => setHeld(false), 12000); return () => clearTimeout(t); }, []);
  useEffect(() => { if (history && world?.descent.pav) void import('@/lib/polyhedral-substrate').then(m => { const g = m.geometryOf(history.seed, world.descent.pav, 90); for (let q = 0; q <= 24; q++) m.phaseOf(g, q / 24); }); }, [history, world]);
  useEffect(() => {
    if (!frame || paused || prologue) return;
    const timer = setTimeout(() => {
      completed.current.add(frame.id);
      const decision = playbackDecision(index, frames.length, paused, ready, blocked || frames.some(f => f.gap), completed.current, frames.map(f => f.id));
      if (decision === 'advance') { const { next, skipped } = nextFrame(frames, index, localSignatures); skipped.forEach(k => { const skippedFrame = frames[k]; if (skippedFrame) completed.current.add(skippedFrame.id); }); setIndex(next); }
      else if (decision === 'wait' && ready && !blocked && !frames.some(f => f.gap)) {
        const missing = frames.findIndex(f => !completed.current.has(f.id));
        // Never jump back to an unplayed beat (that was a visible cut); count it as passed and keep the shot continuous.
        if (missing >= 0) frames.forEach(f => completed.current.add(f.id));
      }
      else if (decision === 'enter' && !entered.current) { entered.current = true; onEnter(); }
    }, frameDuration(frame, frames, index) / speed);
    return () => clearTimeout(timer);
  }, [paused, speed, index, frame, frames, ready, blocked, onEnter, prologue, localSignatures]);
  return <main className="genesis-page">
    <header className="genesis-header"><div><span className="genesis-eyebrow">The living manuscript</span><h1>EXEGESIS</h1></div><span className="genesis-seed">{history ? `World ${history.seed}` : 'Opening the book'}</span></header>
    <div className="genesis-split">
      <section className="genesis-scene">{history && !held ? <WorldCanvas seed={history.seed} frames={frames} index={index} paused={paused} speed={speed} world={world} prologue={prologue} onPrologueDone={endPrologue} resetKey={resetKey} onTrack={setTracked} onCaption={setCaption} onLocalFrames={setLocalFrames} quickPrologue /> : <ExegesisIntro />}
      </section>
      <aside className="genesis-margin" aria-label="World observations">
    <div className="genesis-title"><div className="min-w-0"><p className="genesis-eyebrow">{prologue ? 'The first divisions, from this world\'s substrate' : frame?.epoch ?? 'Genesis'}</p><h2>{prologue ? (caption || 'One body divides') : glossText(frame?.label ?? 'The first pattern')}</h2>{!prologue && frame?.epoch === 'History of interpretation' && <p className="text-sm text-muted-foreground max-w-prose" aria-live="polite">{glossText(frame.detail)}</p>}</div><span className="genesis-seed">{prologue ? 'Opening' : `${index + 1} / ${Math.max(1, frames.length)}`}</span></div>
      <BiologyPane seed={history?.seed} cells={firstCells} tracked={tracked} speed={speed} paused={paused} resetKey={resetKey} frames={frames} index={index} body={world?.descent.body} lineages={world?.descent.radiation.nodes} sapient={world?.descent.radiation.nodes.find(n => n.id === world.descent.radiation.sapientId)} />
    {blocked && history && <section className="genesis-recovery" aria-label="Unresolved world">
      <p className="genesis-eyebrow">Unresolved transition · World seed {history.seed}</p>
      {(world?.descent.faults.length ? world.descent.faults : ['This world has not yet formed the histories its people need.']).map(f => <p key={f}>{f}</p>)}
      <p className="genesis-recovery-plain">{explainFault(world?.descent.faults ?? [])}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(String(history.seed)).then(() => setCopied(true)).catch(() => {}); }}>{copied ? 'Seed copied' : 'Copy seed'}</Button>
        {onOpenSeed && <Button onClick={() => onOpenSeed(23)}>Open Seed 23</Button>}
        {onRollSeed && <Button variant="outline" onClick={onRollSeed}>Roll new world</Button>}
        {onOpenSeed && <form className="flex gap-2" onSubmit={e => { e.preventDefault(); const n = Number(seedText); if (Number.isInteger(n) && n >= 0) onOpenSeed(n); }}>
          <input aria-label="World seed" inputMode="numeric" value={seedText} onChange={e => setSeedText(e.target.value.replace(/\D/g, ''))} placeholder="Seed" className="genesis-seed-input" />
          <Button type="submit" variant="ghost" disabled={!seedText}>Open</Button></form>}
      </div>
      <p className="genesis-recovery-note">This world is kept as it is; nothing is erased until you open another.</p>
    </section>}
      </aside>
    </div>
    <footer className="genesis-footer"><div className="genesis-controls">
      <Button variant="outline" size="icon" onClick={() => setPaused(v => !v)} title={paused ? 'Resume descent' : 'Pause descent'} aria-label={paused ? 'Resume descent' : 'Pause descent'}>{paused ? <Play /> : <Pause />}</Button>
      <Button variant="outline" size="icon" onClick={() => setSpeed(v => v === 4 ? 16 : v === 16 ? 1 : 4)} title={`Replay speed ${speed}×`} aria-label={`Replay speed ${speed}×`}><FastForward /></Button><span className="genesis-seed">{speed}×</span>
      <Button variant="ghost" size="icon" onClick={() => { setIndex(0); setPaused(false); setPrologue(true); setResetKey(k => k + 1); completed.current.clear(); }} title="Replay origins" aria-label="Replay origins"><RotateCcw /></Button>
    </div><div className="genesis-progress"><span>{ready ? 'World recorded' : 'World developing'} · {Math.round(progress * 100)}%</span><progress value={progress} max={1} aria-label="World preparation" /></div>
    </footer>
  </main>;
}
/** A plain reading of the recorded fault, for someone who does not know the model. */
export function explainFault(faults: readonly string[]): string {
  const f = faults.join(' ');
  if (/protocell/.test(f)) return 'This world exhausted its chemistry budget before life established a stable ancestor. Without one, no living things descend, so nothing grows here.';
  if (/compartmentalized ancestor|integration/.test(f)) return 'Simple cells formed, but none took a partner inside itself, so no larger living body could descend from them.';
  if (/ingestor lineage|sapience|coordination/.test(f)) return 'Life spread and diversified, but no lineage came to sense, remember, handle and coordinate together, so no people arose.';
  if (/channel/.test(f)) return 'A people arose, but their bodies have no way of signalling that their world can carry.';
  return 'The people are present, but their tellings have not yet grown into full histories.';
}
