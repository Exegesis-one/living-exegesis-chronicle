import { useEffect, useRef, useState } from 'react';
import { PROLOGUE_SECONDS, blobPath, startFlow, stepFlow, type Flow } from '@/lib/primordial-flow';

export function PrimordialFlow({ seed, paused, speed, onDone }: { seed: number; paused: boolean; speed: number; onDone: () => void }) {
  const flow = useRef<Flow>(startFlow(seed)), done = useRef(false);
  const [, setTick] = useState(0);
  useEffect(() => { flow.current = startFlow(seed); done.current = false; }, [seed]);
  useEffect(() => {
    if (paused) return;
    let last: number | undefined, req = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, ((now - (last ?? now)) / 1000)) * speed; last = now;
      // Sub-steps keep containment stable at high replay speeds.
      const n = Math.ceil(dt / 0.02); for (let i = 0; i < n; i++) stepFlow(flow.current, dt / n);
      setTick(t => t + 1);
      if (flow.current.time >= PROLOGUE_SECONDS && !done.current) { done.current = true; onDone(); return; }
      req = requestAnimationFrame(loop);
    };
    req = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(req);
  }, [paused, speed, onDone]);
  const f = flow.current, { x, y, width } = f.focus, h = width * 0.66;
  return <svg className="genesis-plate" viewBox={`${x - width / 2} ${y - h / 2} ${width} ${h}`} role="img" aria-label={`Primordial matter: ${f.blobs.length} bodies`}>
    {f.blobs.map(b => <path key={b.id} d={blobPath(b, f.time)} className={`flow-blob flow-depth-${Math.min(4, b.depth)}`} style={{ strokeWidth: Math.max(0.4, width / 400) * (1 + b.flash * 2) }} />)}
  </svg>;
}
