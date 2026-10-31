import { memo } from 'react';
import { landscapeFeatures } from '@/lib/atlas';
import type { Terrain } from '@/lib/naming';

/** Layered engraved atlas plate; all shapes are local and describe the accepted interpretation. */
export const Landscape = memo(function Landscape({ description, terrain, seed = 0 }: { description: string; terrain?: Terrain | undefined; seed?: number }) {
  const features = landscapeFeatures(description, terrain);
  const has = (f: typeof features[number]) => features.includes(f);
  const crest = 21 + seed % 8;
  return <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M8 75 Q45 66 80 72 T152 75" className="stroke-ink" fill="none" strokeWidth="0.7" />
    {has('coast') && <g data-feature="coast"><path d="M0 69 Q35 59 70 70 T160 65 V90 H0Z" className="fill-indigo" />{[74, 80, 86].map(y => <path key={y} d={`M4 ${y} Q14 ${y-3} 24 ${y} T44 ${y} M65 ${y} Q75 ${y-3} 85 ${y} T105 ${y} M123 ${y} Q133 ${y-3} 143 ${y}`} className="stroke-paper" strokeWidth="0.8" fill="none" />)}</g>}
    {(has('hill') || has('island') || has('cave')) && <g data-feature="hill"><path d={`M9 69 Q29 ${crest+10} 62 ${crest} Q89 14 115 51 L145 69 Q85 77 9 69Z`} className="fill-paper-deep stroke-ink" strokeWidth="1" />{[0, 1, 2, 3].map(i => <path key={i} d={`M${18+i*4} ${63-i*8} Q65 ${crest+3+i*5} ${127-i*9} ${64-i*7}`} className="stroke-ink" opacity="0.6" fill="none" strokeWidth="0.55" />)}</g>}
    {has('terraces') && <g data-feature="terraces">{[0,1,2,3,4].map(i => <g key={i}><path d={`M${25-i*3} ${36+i*7} H${88+i*5} l8 4 H${22-i*3}Z`} className="fill-paper stroke-ink" strokeWidth="0.8" /><path d={`M${23-i*3} ${40+i*7} v3 h${73+i*8}`} className="stroke-ink" fill="none" strokeWidth="0.6" /></g>)}</g>}
    {has('lake') && <g data-feature="lake"><ellipse cx="115" cy="71" rx="30" ry="8" className="fill-indigo" /><path d="M96 70h24 M105 74h23" className="stroke-paper" strokeWidth="0.7" /></g>}
    {has('river') && <path data-feature="river" d="M137 32 Q104 45 128 53 T103 68 Q83 77 81 88" className="stroke-indigo" strokeWidth="4" fill="none" />}
    {has('forest') && <g data-feature="forest">{[19,33,46,118,135].map((x,i) => <g key={x}><path d={`M${x-5} ${58+i%2*7} l5 -18 l5 18Z`} className="fill-ink" /><path d={`M${x} ${57+i%2*7} v5`} className="stroke-ink" /></g>)}</g>}
    {has('marsh') && <g data-feature="marsh">{[16,35,54,72].map(x => <path key={x} d={`M${x} 78v-9 m0 6 l-3 -4 m3 4 l3 -5 m-8 10 h13`} className="stroke-indigo" strokeWidth="0.8" fill="none" />)}</g>}
    {has('ruins') && <g data-feature="ruins"><path d="M39 56l26 -5 19 8 -26 6Z M39 56v5l19 9 26 -7v-4 M58 65v5 M49 60l26 -5 M68 61l-18 -6" className="fill-paper stroke-ink" strokeWidth="1" /><path d="M42 56v-8h5v6 M73 56v-10h4v11" className="stroke-ink" fill="none" strokeWidth="2" /></g>}
    {has('building') && <g data-feature="building"><path d="M95 55v-19h21v19Z" className="fill-paper stroke-ink" /><path d="M91 36l14 -12 15 12Z" className="fill-ink" /><path d="M102 55v-10h6v10" className="fill-vermilion" /></g>}
    {has('cave') && <path data-feature="cave" d="M24 66 Q24 44 37 44 Q49 44 49 67Z" className="fill-ink" />}
    {!features.length && <g data-feature="plain">{[30,44,58].map(y => <path key={y} d={`M15 ${y} Q62 ${y-7} 144 ${y+5}`} className="stroke-ink" opacity="0.55" strokeWidth="0.6" fill="none" />)}</g>}
  </g>;
});

export function LandscapePlate({ name, description, terrain, seed, className }: { name: string; description: string; terrain?: Terrain | undefined; seed: number; className?: string }) {
  return <svg viewBox="0 0 160 90" className={className ?? 'aspect-video w-full border border-ink/40 bg-paper'} role="img" aria-label={`Illustrated atlas of ${name}`}><Landscape description={description} terrain={terrain} seed={seed} /></svg>;
}

/** A full woodblock scene of one surveyed cell: named species from the field guide drawn as engraved forms. */
export function ScenePlate({ name, flora, fauna, stage = 1, seed = 0 }: { name: string; flora?: string[] | undefined; fauna?: string[] | undefined; stage?: number | undefined; seed?: number | undefined }) {
  const species = (flora ?? []).map(f => f.split(' (')[0] ?? f);
  const trees = species.slice(0, 2), plants = species.slice(2, 5);
  const beasts = (fauna ?? []).map(f => f.split(' — ')[0] ?? f);
  const treeCount = Math.min(5, Math.max(trees.length, stage >= 3 ? 4 : stage >= 2 ? 3 : 1));
  const r = (i: number, salt: number) => (seed >>> (i * 5 + salt)) % 100 / 100;
  return <svg viewBox="0 0 200 120" className="aspect-[5/3] w-full border border-ink/40 bg-paper" role="img" aria-label={`Woodblock scene of ${name}`}>
    <path d="M0 96 Q50 90 100 94 T200 92 V120 H0Z" className="fill-paper-deep" />
    <path d="M0 96 Q50 90 100 94 T200 92" fill="none" className="stroke-ink" strokeWidth="0.7" />
    {[0, 1, 2].map(i => <path key={i} d={`M${10 + i * 60} ${104 + i * 3} q20 -3 40 0`} fill="none" className="stroke-ink/40" strokeWidth="0.4" />)}
    {Array.from({ length: treeCount }, (_, i) => {
      const x = 22 + i * (160 / Math.max(1, treeCount - 1 || 1)) + (r(i, 0) - 0.5) * 18, h = 34 + r(i, 1) * 22, w = 12 + r(i, 2) * 8;
      const round = (seed >>> (i * 7)) % 2 === 0;
      return <g key={i} data-species={trees[i % Math.max(1, trees.length)] ?? 'tree'}>
        <path d={`M${x} 96 v-${h * 0.4}`} className="stroke-ink" strokeWidth="1.6" />
        {round
          ? <><circle cx={x} cy={96 - h * 0.4 - w * 0.5} r={w * 0.62} className="fill-ink" /><circle cx={x - w * 0.2} cy={96 - h * 0.4 - w * 0.62} r={w * 0.3} className="fill-paper" opacity="0.25" /></>
          : <path d={`M${x - w * 0.6} ${96 - h * 0.35} L${x} ${96 - h} L${x + w * 0.6} ${96 - h * 0.35}Z`} className="fill-ink" />}
      </g>;
    })}
    {plants.map((p, i) => { const x = 14 + i * 46 + r(i, 3) * 14; return <g key={p} data-species={p}>
      <path d={`M${x} 98 q-2 -7 -5 -9 M${x} 98 q0 -8 0 -11 M${x} 98 q2 -7 5 -9`} fill="none" className="stroke-ink" strokeWidth="0.8" />
      <circle cx={x} cy={86} r="1.1" className="fill-vermilion" /></g>; })}
    {beasts.map((b, i) => { const x = 40 + i * 70 + r(i, 4) * 20; return <g key={b} data-species={b} transform={`translate(${x} ${i % 2 ? 30 : 22})`}>
      <path d="M0 0 q3 -4 6 0 q3 4 6 0" fill="none" className="stroke-indigo" strokeWidth="0.9" />
      <circle cx="3" cy="-1.5" r="0.7" className="fill-indigo" /></g>; })}
    {stage >= 2 && <g data-succession="scrub">{[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${16 + i * 38} 97 q3 -5 6 0 q3 -5 6 0`} fill="none" className="stroke-ink/60" strokeWidth="0.5" />)}</g>}
    <text x="6" y="10" className="fill-vermilion font-mono" fontSize="4.5" letterSpacing="1">{name.toUpperCase()}</text>
  </svg>;
}