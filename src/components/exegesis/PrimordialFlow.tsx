import { useEffect, useRef, useState } from 'react';
import { PROLOGUE_SECONDS, blobPath, cellInterior, startFlow, stepFlow, type Flow } from '@/lib/primordial-flow';

export function PrimordialFlow({ seed, paused, speed, onDone }: { seed: number; paused: boolean; speed: number; onDone: () => void }) {
  const flow = useRef<Flow>(startFlow(seed)), done = useRef(false);
  const [, setTick] = useState(0);
  useEffect(() => { flow.current = startFlow(seed); done.current = false; }, [seed]);
  useEffect(() => {
    if (paused) return;
    let last: number | undefined, req = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, ((now - (last ?? now)) / 1000)) * speed; last = now;
      const n = Math.ceil(dt / 0.025); for (let i = 0; i < n; i++) stepFlow(flow.current, dt / n);
      setTick(t => t + 1);
      if (flow.current.time >= PROLOGUE_SECONDS && !done.current) { done.current = true; onDone(); return; }
      req = requestAnimationFrame(loop);
    };
    req = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(req);
  }, [paused, speed, onDone]);
  const f = flow.current, { x, y, width } = f.focus, h = width * 0.66, sw = Math.max(0.15, width / 500);
  const half = width * 0.6;
  return <svg className="genesis-plate" viewBox={`${x - width / 2} ${y - h / 2} ${width} ${h}`} role="img" aria-label={`Primordial matter: ${f.blobs.length} bodies, ${f.divisions} divisions`}>
    {f.blobs.map(b => {
      // Cull what the camera cannot see; detail renders only when it is large enough to read.
      if (b.id > 0 && (Math.abs(b.x - x) > half + b.r * 2 || Math.abs(b.y - y) > half + b.r * 2)) return null;
      const inner = b.id > 0 && b.r / width > 0.012 ? cellInterior(b) : undefined;
      return <g key={b.id}>
        <path d={blobPath(b, f.time)} className={`flow-blob flow-depth-${b.id === 0 ? 0 : 1 + (b.depth % 4)}`} style={{ strokeWidth: sw * (1 + b.flash * 2) }} />
        {inner?.nuclei.map((n, i) => <circle key={`n${i}`} cx={n.x} cy={n.y} r={n.r} className="flow-nucleus" style={{ strokeWidth: sw * 0.8 }} />)}
        {inner?.bodies.map((o, i) => <circle key={`o${i}`} cx={o.x} cy={o.y} r={o.r} className="flow-organelle" />)}
      </g>;
    })}
  </svg>;
}
