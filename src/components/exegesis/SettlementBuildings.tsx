import { codexCitation } from '@/lib/codex';
import { ATLAS_BUILDING_STEPS, type AmnesiacState, type SettlementBuilding } from '@/lib/amnesiac';
import type { ReactNode } from 'react';
import { architectureOf } from '@/lib/architecture-styles';
import { epochsOf } from '@/lib/strata';

export function BuildingGlyph({ building, s }: { building: SettlementBuilding; s?: AmnesiacState | undefined }) {
  const style = architectureOf(s,building);
  if (building.state === 'salvaged') return <g data-building="salvaged" strokeWidth="0.18" strokeLinejoin="round"><title>Quarried ruin · {style.material}</title>
    <path d="M-1 1V0.2L-0.6 0.5V1M0.3 1V-0.1L0.7 0.3L1 0V1" className="fill-paper stroke-ink" />
    <path d="M-1.4 1H1.4" className="stroke-ink" /><path d="M-0.3 0.8h0.3v0.2h-0.3zM1.2 0.7h0.25v0.3h-0.25z" className="fill-ink/50 stroke-ink/60" strokeWidth="0.1" />
  </g>;
  const complete = building.completedTick !== undefined;
  const wide = building.kind === 'hall';
  const left = wide ? -1.5 : -1, right = wide ? 1.5 : 1;
  return <g data-building={building.kind} data-complete={complete} data-material={style.material} data-roof={style.roof} strokeWidth="0.18" strokeLinejoin="round">
    <title>{style.material} · {style.roof} · {style.origin}</title>
    {style.raised && <path d="M-0.8 1V1.7M0.8 1V1.7" className="stroke-ink"/>}
    <path d={`M${left} 1H${right}V-0.5H${left}Z`} className="fill-paper stroke-ink" />
    {complete || building.progress >= 2 ? <path d={style.roof==='flat'?`M${left-0.2} -0.5V-0.8H${right+0.2}V-0.5Z`:style.roof==='dome'?`M${left-0.2} -0.5Q0 -2.6 ${right+0.2} -0.5Z`:style.roof==='stepped'?`M${left-0.2} -0.5V-0.9H-0.6V-1.3H0.6V-0.9H${right+0.2}V-0.5Z`:`M${left-0.3} -0.5L0 -1.5L${right+0.3} -0.5Z`} className={style.material==='reed'?'fill-indigo/40 stroke-ink':'fill-ink stroke-ink'} />
      : <path d={`M${left-0.3} -0.5L0 -1.5L${right+0.3} -0.5 M${left-0.5} 1.4V-1.5 M${right+0.5} 1.4V-1.5`} className="stroke-vermilion" fill="none" strokeDasharray="0.3 0.2" />}
    {complete && <path d="M-0.25 1V0H0.25V1" className="fill-vermilion" />}
    {style.braced && <path d={`M${left} 0.9L${right} -0.4M${right} 0.9L${left} -0.4`} className="stroke-ink/60" fill="none" strokeWidth="0.12"/>}
    {style.material==='stone' && <path d="M-1 0H1M-1 0.5H1M-0.5 -0.5V0M0.5 0V0.5" className="stroke-ink/50" fill="none" strokeWidth="0.1"/>}
    {style.material==='clay' && <path d="M-0.8 0.7H-0.4M0.4 -0.1H0.8" className="stroke-vermilion"/>}
    {style.spire && complete && <path d="M-0.35 -1V-2.4L0 -3.2L0.35 -2.4V-1Z" className="fill-paper stroke-vermilion"/>}
    {complete && building.kind === 'workshop' && <path d="M0.6 0H1.7V0.4M1.3 0V1" className="stroke-ink" fill="none" />}
    {complete && building.use === 'chapel' && <path d="M0 -1.5V-2.6M-0.35 -2.2H0.35" className="stroke-ink" fill="none" />}
    {complete && /barn|byre|shed|granary/.test(building.use ?? '') && <path d="M-0.6 1V0.1L0 -0.3L0.6 0.1V1" className="stroke-indigo" fill="none" />}
    {complete && /well/.test(building.use ?? '') && <circle r="0.45" cy="0.3" className="fill-indigo stroke-ink" />}
    {complete && /graveyard/.test(building.use ?? '') && <path d="M-0.8 0.8V0.2M-1 0.4H-0.6M0.8 0.8V0.2M0.6 0.4H1" className="stroke-ink" fill="none" />}
    {complete && wide && <path d="M-1 -0.1V0.4H-0.6V-0.1Z M0.6 -0.1V0.4H1V-0.1Z" className="fill-indigo" />}
  </g>;
}

export function SettlementBuildings({ buildings, renderInventory, s }: { s?: AmnesiacState; buildings: SettlementBuilding[]; renderInventory?: (building: SettlementBuilding) => ReactNode }) {
  if (!buildings.length) return null;
  return <section className="space-y-3 border-t border-ink/30 pt-4">
    <h3 className="text-xl">Built by the inhabitants</h3>
    {buildings.map(building => <article key={building.id} className="border-b border-ink/20 pb-3">
      <div className="flex items-start gap-3">
        <svg viewBox="-3 -3.5 6 5.5" className="h-20 w-24 shrink-0 bg-paper" role="img" aria-label={`Illustration of ${building.name}`}><BuildingGlyph building={building} s={s} /></svg>
        <div className="min-w-0"><h4 className="break-words text-lg">{building.name}</h4><p className="label text-vermilion">{building.state === 'salvaged' ? 'Quarried ruin' : building.completedTick !== undefined ? 'Completed' : `Under construction · ${building.progress}/${ATLAS_BUILDING_STEPS}`}</p>
          {building.completedTick === undefined && <progress aria-label={`Construction of ${building.name}`} max={ATLAS_BUILDING_STEPS} value={building.progress} className="mt-2 h-1 w-full accent-vermilion" />}
        </div>
      </div>
      <p className="mt-2 text-sm">{building.description}</p><p className="label mt-2 text-indigo">{s ? codexCitation(s, building.citation, building.communityId) : 'Local building account'}</p>
      {s && <p className="mt-1 text-xs text-muted-foreground">{architectureOf(s,building).origin}</p>}
      <SpoliaNote building={building} />
      {renderInventory?.(building)}
    </article>)}
  </section>;
}
export function SpoliaNote({ building }: { building: SettlementBuilding }) {
  const layers = epochsOf(building);
  return <>
    {layers.length > 1 && <div className="mt-2"><p className="label text-indigo">Layers of this place</p>
      <ol className="mt-1 space-y-0.5 text-sm">{layers.map((e, i) => <li key={i}><span className="text-vermilion">{i === layers.length - 1 ? 'Now' : i === 0 ? 'First' : 'Then'}</span> · {e.use}{e.mode === 'reclaimed' ? ' (taken over from the ruin)' : e.mode === 'repurposed' ? ' (put to new work)' : ''}{e.year ? `, ${e.year}` : ''}</li>)}</ol></div>}
    {building.salvagedFrom && <p className="mt-1 text-sm text-indigo">Spolia: {building.salvagedFrom.material} from {building.salvagedFrom.donorName}.</p>}
    {building.state === 'salvaged' && <p className="mt-1 text-sm text-vermilion">Salvaged ruin · its material has been carried off for reuse.</p>}
  </>;
}
