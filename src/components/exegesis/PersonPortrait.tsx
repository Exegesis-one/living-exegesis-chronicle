import { useEffect, useMemo, useRef, useState } from 'react';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import { lookAt, looksOf, type Appearance } from '@/lib/native-appearance';
import { bodyPlanOf } from '@/lib/native-bodyplan';
import { reproductiveMorphology } from '@/lib/reproductive-morphology';
import { portraitPairOf } from '@/lib/portrait-view';
import { paintPersonPrint, personPrintInks } from '@/lib/person-print';
import { portraitState } from '@/lib/native-portrait-state';

/** The person as they are: the body their world's lineage has, at their own build, age and health, with their own marks and dress (portrait-view.ts). Drag to turn them; it rests slowly otherwise. */
export function PersonPortrait({ world, person, app, compact = false }: { world: NativeCivilization; person: NativePerson; app?: Appearance | undefined; compact?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), faceRef = useRef<HTMLCanvasElement>(null), [turn, setTurn] = useState(0.15), drag = useRef<number | null>(null);
  const plan = useMemo(() => bodyPlanOf(world, person.ancestorId), [world, person.ancestorId]);
  const state = useMemo(() => portraitState(world, person), [world, person]);
  const inherited = useMemo(() => app ?? lookAt(person, looksOf(world).get(person.id), state.at), [app, world, person, state.at]);
  const pair = useMemo(() => { if (!plan) return null; const rm = reproductiveMorphology(world, person); return portraitPairOf(person.id, plan, inherited, { display: rm?.display ?? 0, investment: rm?.investment ?? 0, organ: rm?.organ, care: rm?.care, female: person.sex === 'female', aged: state.aged, ...(state.tool ? { tool: state.tool } : {}) }); }, [world, person, plan, inherited, state]);
  useEffect(() => {
    if (!pair) return;
    const draw = () => {
      const inks = personPrintInks();
      for (const [cv, plate] of [[ref.current, pair.body], [faceRef.current, pair.face]] as const) {
        if (!cv || !plate) continue;
        const dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
        if (!W || !H) continue;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        const ctx = cv.getContext('2d'); if (!ctx) continue;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); paintPersonPrint(ctx, W, H, plate, turn, inks);
      }
    };
    draw(); const observer = new ResizeObserver(draw);
    if (ref.current) observer.observe(ref.current);
    if (faceRef.current) observer.observe(faceRef.current);
    return () => observer.disconnect();
  }, [pair, turn]);
  if (!plan) return <p className="native-subtitle">This world recorded no body for its people.</p>;
  return <figure className="person-portrait" aria-label={`Portrait of ${person.name}`} title={`${Math.round(state.age)} years${state.parents.length ? ` · Child of ${state.parents.map(p => p.name).join(' and ')}` : ''}${state.wounds.length ? ` · ${state.wounds.length} recorded harms; physical locations unknown` : ''}`}>
    <div className="person-portrait-pair touch-none cursor-grab" onPointerDown={e => { drag.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={e => { const previous = drag.current; if (previous === null) return; setTurn(t => t + (e.clientX - previous) * 0.01); drag.current = e.clientX; }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <canvas ref={ref} role="img" aria-label={`Full body of ${person.name}`} />
      {pair?.face && <canvas ref={faceRef} role="img" aria-label={`Detailed face of ${person.name}`} />}
    </div>
    {!compact && <figcaption>{Math.round(state.age)} years{state.parents.length > 0 && ` · Child of ${state.parents.map(p => p.name).join(' and ')}`}</figcaption>}
  </figure>;
}
