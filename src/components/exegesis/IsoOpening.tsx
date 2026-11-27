import { useEffect, useMemo, useRef, useState } from 'react';
import type { NativeCivilization } from '@/lib/native-civilization';
import type { Reveal } from '@/lib/territory-motion';
import { usePlaces, useWorldMap } from './IsoTerrain';
import { TerritoryView } from './TerritoryView';
import { settlementOpening } from '@/lib/settlement-opening';
import { BARE_GROUND, growOpening } from '@/lib/opening-growth';

/** The opening, drawn as the same isometric land the game is played on: the world's own map, evolved organisms and recorded
 *  settlements, revealed layer by layer as the recorded descent reaches them. A view only; nothing here is saved.
 *  The light map file arrives long before the full world, so the ground is drawn from it at once and rises while the rest loads. */
export function IsoOpening({ seed, world, reveal, paused = false, onSettled }: { seed: number; world: NativeCivilization | null; reveal: Reveal; paused?: boolean; onSettled: (settled: boolean) => void }) {
  const map = useWorldMap(seed, world ?? undefined);
  const [held, setHeld] = useState(true);
  useEffect(() => { const t = setTimeout(() => setHeld(false), 3200); return () => clearTimeout(t); }, []);
  const early = useRisingGround(!world && !!map && !held);
  const target = useRef(reveal); target.current = world ? reveal : early;
  const [grown, setGrown] = useState<Reveal>(BARE_GROUND);
  useEffect(() => {
    if (!map || held || paused) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now(), seconds = (now - last) / 1000; last = now;
      if (!document.hidden) setGrown(current => growOpening(current, target.current, seconds));
    }, 120);
    return () => clearInterval(timer);
  }, [map, held, paused]);
  useEffect(() => { onSettled(Object.values(grown).every(v => v >= 1)); }, [grown, onSettled]);
  if (!map || held) return <GrowthPrologue seed={seed} />;
  return <div className="iso-opening-fade"><OpeningGround map={map} world={world} seed={seed} reveal={grown} /></div>;
}

/** Before the world's records arrive only bare ground and gathering water can honestly be shown: no life, no people. */
function useRisingGround(active: boolean): Reveal {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!active) return; const start = performance.now(); let id = 0;
    const tick = () => { const s = (performance.now() - start) / 1000; setT(s); if (s < 12) id = window.setTimeout(tick, 120); };
    tick(); return () => clearTimeout(id);
  }, [active]);
  const e = (v: number) => { const x = Math.max(0, Math.min(1, v)); return x * x * (3 - 2 * x); };
  return { land: 1, water: e((t - 3) / 6), plants: 0, animals: 0, settle: 0 };
}

function OpeningGround({ map, world, seed, reveal }: { map: NonNullable<ReturnType<typeof useWorldMap>>; world: NativeCivilization | null; seed: number; reveal: Reveal }) {
  const { stands, folk } = usePlaces(map, world ?? undefined, world?.ticks ?? 0);
  // The lightweight map has no craft records; refine once those arrive, using the same ranking as play.
  const spot = useMemo(() => settlementOpening(map, world ?? undefined), [map, world]);
  return <TerritoryView map={map} {...(world ? { world } : {})} seed={seed} tx={spot.tx} ty={spot.ty} stands={stands} folk={folk} onBack={() => {}} compact reveal={reveal} />;
}

/** A light 2D ink prologue that starts at once: a first cell divides and its seeded descendants branch into stalks and fronds
 *  while the land loads behind it. Purely a drawing from the world's number; nothing here is saved or claimed as history. */
function GrowthPrologue({ seed }: { seed: number }) {
  const paths = useMemo(() => {
    let r = (seed * 2654435761) >>> 0; const rnd = () => { r ^= r << 13; r ^= r >>> 17; r ^= r << 5; return ((r >>> 0) % 10000) / 10000; };
    const out: { d: string; w: number; delay: number; tone: string }[] = [];
    const grow = (x: number, y: number, a: number, len: number, depth: number, delay: number, tone: string) => {
      if (depth <= 0 || len < 3) return;
      const bend = (rnd() - 0.5) * 0.7, x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      const cx = x + Math.cos(a + bend) * len * 0.55, cy = y + Math.sin(a + bend) * len * 0.55;
      out.push({ d: `M${x.toFixed(1)} ${y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, w: Math.max(0.6, depth * 0.7), delay, tone });
      const n = 1 + Math.floor(rnd() * 2.4);
      for (let i = 0; i < n; i++) grow(x2, y2, a + (rnd() - 0.5) * 1.3, len * (0.62 + rnd() * 0.2), depth - 1, delay + 0.35, tone);
    };
    const tones = ['var(--primary)', 'var(--accent)', 'var(--foreground)'];
    const k = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < k; i++) grow(30 + (140 / (k - 1 || 1)) * i + (rnd() - 0.5) * 10, 150, -Math.PI / 2 + (rnd() - 0.5) * 0.5, 22 + rnd() * 16, 4 + Math.floor(rnd() * 2), 0.5 + i * 0.15, tones[i % 3] ?? 'var(--foreground)');
    return out;
  }, [seed]);
  return <div className="genesis-waiting iso-opening-surface growth-prologue" role="status">
    <svg viewBox="0 0 200 170" className="growth-prologue-svg" aria-hidden>
      <circle cx="100" cy="150" r="4" className="growth-cell" /><circle cx="100" cy="150" r="4" className="growth-cell growth-cell-split" />
      <line x1="10" y1="152" x2="190" y2="152" stroke="var(--foreground)" strokeOpacity="0.35" strokeWidth="0.6" />
      {paths.map((p, i) => <path key={i} d={p.d} pathLength={1} fill="none" stroke={p.tone} strokeWidth={p.w} strokeLinecap="round" className="growth-stroke" style={{ animationDelay: `${p.delay}s` }} />)}
    </svg>
    <span className="sr-only">Life taking hold while this world's ground gathers</span>
  </div>;
}
