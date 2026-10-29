import { codexCitation } from '@/lib/codex';
import { ATLAS_BUILDING_STEPS, type AmnesiacState, type SettlementBuilding } from '@/lib/amnesiac';
import type { ReactNode } from 'react';

export function BuildingGlyph({ building }: { building: SettlementBuilding }) {
  const complete = building.completedTick !== undefined;
  const wide = building.kind === 'hall';
  const left = wide ? -1.5 : -1, right = wide ? 1.5 : 1;
  return <g data-building={building.kind} data-complete={complete} strokeWidth="0.18" strokeLinejoin="round">
    <path d={`M${left} 1H${right}V-0.5H${left}Z`} className="fill-paper stroke-ink" />
    {complete || building.progress >= 2 ? <path d={`M${left-0.3} -0.5L0 -1.5L${right+0.3} -0.5Z`} className="fill-ink stroke-ink" />
      : <path d={`M${left-0.3} -0.5L0 -1.5L${right+0.3} -0.5 M${left-0.5} 1.4V-1.5 M${right+0.5} 1.4V-1.5`} className="stroke-vermilion" fill="none" strokeDasharray="0.3 0.2" />}
    {complete && <path d="M-0.25 1V0H0.25V1" className="fill-vermilion" />}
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
        <svg viewBox="-3 -2.5 6 4.5" className="h-20 w-24 shrink-0 bg-paper" role="img" aria-label={`Illustration of ${building.name}`}><BuildingGlyph building={building} /></svg>
        <div className="min-w-0"><h4 className="break-words text-lg">{building.name}</h4><p className="label text-vermilion">{building.completedTick !== undefined ? 'Completed' : `Under construction · ${building.progress}/${ATLAS_BUILDING_STEPS}`}</p>
          {building.completedTick === undefined && <progress aria-label={`Construction of ${building.name}`} max={ATLAS_BUILDING_STEPS} value={building.progress} className="mt-2 h-1 w-full accent-vermilion" />}
        </div>
      </div>
      <p className="mt-2 text-sm">{building.description}</p><p className="label mt-2 text-indigo">{s ? codexCitation(s, building.citation, building.communityId) : 'Local building account'}</p>
      {renderInventory?.(building)}
    </article>)}
  </section>;
}