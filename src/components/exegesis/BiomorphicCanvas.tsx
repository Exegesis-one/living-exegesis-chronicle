import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { AmnesiacState } from '@/lib/amnesiac';
import { runGrid, seedGrid, stepGrid, type Cell } from '@/lib/atomic-grid';

const ink = (c: Cell) => c.locked ? 'var(--vermilion)' : c.kind === 'CATHEDRAL' ? 'var(--indigo)' : c.residue > 3 ? 'var(--vermilion)' : 'var(--ink)';

function gearPath(teeth: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) { const a = (Math.PI * i) / teeth, rr = i % 2 ? r * 0.72 : r; pts.push(`${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`); }
  return `M${pts.join('L')}Z`;
}

/** The ground's gearwork, seeded from the real settlement map; runs only while shown. */
export function BiomorphicCanvas({ s }: { s: AmnesiacState }) {
  const seed = useMemo(() => runGrid(seedGrid(s), 20), [s.world?.buildings?.length, s.worldSeed]);
  const [g, setG] = useState(seed), [run, setRun] = useState(true), [pick, setPick] = useState<number | null>(null);
  useEffect(() => setG(seed), [seed]);
  useEffect(() => { if (!run) return; const t = setInterval(() => setG(stepGrid), 400); return () => clearInterval(t); }, [run]);
  const cell = pick !== null ? g.cells[pick] : undefined, k = 10;
  const counts = g.cells.reduce<Record<string, number>>((a, c) => ({ ...a, [c.kind]: (a[c.kind] ?? 0) + 1 }), {});
  return <section className="mx-auto max-w-3xl px-6 pb-10" aria-label="Gearwork of the ground">
    <h2 className="text-2xl">Gearwork of the Ground</h2>
    <p className="label">Step {g.step} · {counts['WORKSHOP'] ?? 0} workshops · {counts['CATHEDRAL'] ?? 0} cathedrals · {counts['BOUNDARY'] ?? 0} boundaries · {g.cells.filter(c => c.locked).length} locked by conviction</p>
    <svg viewBox={`0 0 ${g.size * k} ${g.size * k}`} className="mt-2 w-full border border-ink/40 bg-paper">
      {g.cells.map((c, i) => { const x = (i % g.size) * k + k / 2, y = Math.floor(i / g.size) * k + k / 2;
        if (c.kind === 'SOIL' && c.residue < 0.3) return <circle key={i} cx={x} cy={y} r={0.6} fill="var(--ink)" opacity={0.3} onClick={() => setPick(i)} />;
        return <g key={i} transform={`translate(${x} ${y}) rotate(${c.angle.toFixed(1)})`} onClick={() => setPick(i)} className="cursor-pointer">
          <path d={gearPath(c.teeth, k * 0.45)} fill={c.kind === 'CATHEDRAL' ? ink(c) : 'none'} stroke={ink(c)} strokeWidth={pick === i ? 1.4 : 0.6} opacity={0.4 + Math.min(0.6, c.residue / 6 + Math.abs(c.torque))} />
        </g>; })}
    </svg>
    <div className="mt-2 flex gap-2"><Button size="sm" variant="outline" onClick={() => setRun(r => !r)}>{run ? 'Pause' : 'Turn'}</Button><Button size="sm" variant="ghost" onClick={() => setG(seed)}>Reset</Button></div>
    {cell && <p className="mt-2 text-sm"><span className="font-display">{cell.kind}</span> · {cell.teeth} teeth · torque {cell.torque.toFixed(2)} · residue {cell.residue.toFixed(2)} · stress {cell.stress}{cell.locked ? ' · locked by its people’s convictions' : ''}</p>}
  </section>;
}
