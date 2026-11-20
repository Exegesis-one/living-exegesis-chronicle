import { useEffect, useMemo, useRef, useState } from 'react';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import type { Appearance } from '@/lib/native-appearance';
import { bodyPlanOf } from '@/lib/native-bodyplan';
import { reproductiveMorphology } from '@/lib/reproductive-morphology';
import { paintPlate, plateOf } from '@/lib/portrait-view';

/** The person as they are: the body their world's lineage has, at their own build, age and health, with their own marks and dress (portrait-view.ts). Drag to turn them; it rests slowly otherwise. */
export function PersonPortrait({ world, person, app, compact = false }: { world: NativeCivilization; person: NativePerson; app?: Appearance | undefined; compact?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), [turn, setTurn] = useState(0.35), drag = useRef<number | null>(null);
  const plan = useMemo(() => bodyPlanOf(world, person.ancestorId), [world, person.ancestorId]);
  const plate = useMemo(() => { if (!plan) return null; const rm = reproductiveMorphology(world, person); return plateOf(person.id, plan, app, { display: rm?.display ?? 0, investment: rm?.investment ?? 0, organ: rm?.organ, care: rm?.care, female: person.sex === 'female' }); }, [world, person, plan, app]);
  useEffect(() => { const cv = ref.current; if (!cv || !plate) return; const dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } const ctx = cv.getContext('2d'); if (!ctx) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); paintPlate(ctx, W, H, plate, turn); }, [plate, turn]);
  if (!plan) return <p className="native-subtitle">This world recorded no body for its people.</p>;
  return <figure className="person-portrait" aria-label={`Portrait of ${person.name}`}>
    <canvas ref={ref} className="touch-none cursor-grab" onPointerDown={e => { drag.current = e.clientX; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={e => { const previous = drag.current; if (previous === null) return; setTurn(t => t + (e.clientX - previous) * 0.01); drag.current = e.clientX; }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
    {!compact && <figcaption>{plan.why.slice(0, 3).join(' · ')}</figcaption>}
  </figure>;
}
