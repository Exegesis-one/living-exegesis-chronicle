import { useState } from 'react';
import { Expand, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { PlaceEntry, LivingAtlas } from '@/lib/amnesiac';
import { atlasConnections, surveyBorder } from '@/lib/atlas';
import { hash } from '@/lib/library';
import { Landscape, LandscapePlate } from './Landscape';
import { BuildingGlyph, SettlementBuildings } from './SettlementBuildings';

function Survey({ places, world, selected, onSelect, zoom = 1 }: { places: PlaceEntry[]; world?: LivingAtlas | undefined; selected?: string | undefined; onSelect: (id: string) => void; zoom?: number }) {
  const border = surveyBorder(places);
  const minX = Math.min(30, ...places.map(p => p.x - 13)), minY = Math.min(35, ...places.map(p => p.y - 9));
  const width = Math.max(70, ...places.map(p => p.x + 13 - minX)), height = Math.max(50, ...places.map(p => p.y + 13 - minY));
  return <div className="overflow-auto border border-ink/40 bg-paper">
    <svg viewBox={`${minX} ${minY} ${width} ${height}`} width={`${zoom * 100}%`} className="block min-h-80" role="img" aria-label="Illustrated world atlas">
      <text x={minX+3} y={minY+4} className="fill-vermilion font-mono" fontSize="2">EXEGESIS · SURVEY ATLAS</text>
      {border.length >= 3 && <polygon points={border.map(p => `${p.x},${p.y}`).join(' ')} fill="none" className="stroke-ink/20" strokeWidth="0.2" strokeDasharray="1 1" />}
      {world?.infill.map(p => <g key={p.id} data-infill={p.rule} transform={`translate(${p.x-3.2} ${p.y-2.5})`}><title>{p.name}: {p.description}</title><g transform="scale(0.04)"><Landscape description={p.description} terrain={p.terrain} seed={hash(p.id)} /></g><text x="3.2" y="5.2" textAnchor="middle" className="fill-ink font-display" fontSize="1.2">{p.name}</text></g>)}
      {world?.communities.map(c => {
        const site = world.infill.find(p => p.id === c.siteId);
        return site ? <g key={c.id} transform={`translate(${site.x} ${site.y})`}><title>{c.name} · {c.residents.length} residents</title><path d="M-1 1 V-0.5 L0 -1.5 L1 -0.5 V1Z" className="fill-paper stroke-vermilion" strokeWidth="0.3" /></g> : null;
      })}
      {world?.buildings?.map(b => <g key={b.id} transform={`translate(${b.x} ${b.y})`}><title>{b.name} · {b.completedTick !== undefined ? 'Completed' : 'Under construction'}: {b.description}</title><BuildingGlyph building={b} /></g>)}
      {atlasConnections(places).map(({ from, to, terrain }) => {
        const dx = to.x-from.x, dy = to.y-from.y, length = Math.hypot(dx,dy);
        if (length < 1) return null;
        return <g key={to.id} data-bridge={terrain} transform={`translate(${from.x} ${from.y}) rotate(${Math.atan2(dy,dx)*180/Math.PI})`}><title>{terrain} between {from.name} and {to.name}</title>
          <path d={`M5 0 Q${length/2} -2 ${length-5} 0`} fill="none" className={terrain === 'shoreline' || terrain === 'stream' ? 'stroke-indigo' : 'stroke-ink'} strokeWidth={terrain === 'stream' ? 0.65 : 0.3} />
          {(terrain === 'ridge' || terrain === 'contour' || terrain === 'shoreline') && <path d={`M6 1.4 Q${length/2} -0.6 ${length-6} 1.4`} fill="none" className={terrain === 'shoreline' ? 'stroke-indigo' : 'stroke-ink'} strokeWidth="0.25" />}
          {terrain === 'tree-line' && [0.4,0.5,0.6].map(n => <path key={n} d={`M${length*n-0.7} 0 l0.7 -1.5 l0.7 1.5Z`} className="fill-ink" />)}
        </g>;
      })}
      {places.map(p => <g key={p.id} role="button" tabIndex={0} aria-label={`Inspect ${p.name}`} className="cursor-pointer outline-none focus:stroke-vermilion" onClick={() => onSelect(p.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(p.id); } }}>
        <title>{p.name}</title><rect x={p.x-11} y={p.y-7} width="22" height="19" fill="transparent" />
        <g transform={`translate(${p.x-10} ${p.y-6}) scale(0.125)`}><Landscape description={p.description} terrain={p.terrain} seed={hash(p.name)} /></g>
        <circle cx={p.x} cy={p.y+6.5} r={selected === p.id ? 0.65 : 0.4} className={selected === p.id ? 'fill-vermilion' : 'fill-ink'} />
        <text x={p.x} y={p.y+9} textAnchor="middle" className="fill-ink font-display" fontSize="1.9">{p.name.split(',')[0]?.slice(0,22)}</text>
      </g>)}
      {!places.length && <text x={minX+width/2} y={minY+height/2} textAnchor="middle" className="fill-muted-foreground font-display" fontSize="3">Terra incognita</text>}
    </svg>
  </div>;
}

export function SurveyAtlas({ places, world }: { places: PlaceEntry[]; world?: LivingAtlas | undefined }) {
  const [open, setOpen] = useState(false), [selected, setSelected] = useState(places.at(-1)?.id), [zoom, setZoom] = useState(1);
  const place = places.find(p => p.id === selected) ?? places.at(-1);
  return <section className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl">World Atlas</h3><Button variant="outline" size="sm" onClick={() => setOpen(true)}><Expand className="size-4" />Full-width atlas</Button></div>
    <p className="label text-indigo" role="status">{surveyBorder(places).length >= 3 ? `Living territory · ${world?.infill.length ?? 0} terrain details · ${world?.communities.length ?? 0} communities · ${world?.communities.reduce((n,c) => n+c.residents.length,0) ?? 0} residents · ${world?.buildings?.filter(b => b.completedTick !== undefined).length ?? 0} buildings · ${world?.buildings?.filter(b => b.completedTick === undefined).length ?? 0} under construction` : `${places.length} places · Territory not yet enclosed`}</p>
    <Survey places={places} world={world} selected={place?.id} onSelect={id => { setSelected(id); setOpen(true); }} />
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="flex h-[94dvh] w-[calc(100vw-1rem)] max-w-none flex-col gap-3 overflow-y-auto bg-paper p-4 sm:max-w-none sm:p-6">
      <DialogTitle className="pr-8 font-display text-2xl">Exegesis — World Atlas</DialogTitle>
      <DialogDescription className="sr-only">Surveyed places and their natural terrain connections.</DialogDescription>
      <div className="flex items-center gap-2"><select aria-label="Atlas place" className="field min-w-0 flex-1 sm:max-w-md" value={place?.id ?? ''} onChange={e => setSelected(e.target.value)}>{!places.length && <option value="">Uncharted</option>}{places.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <Button variant="outline" size="icon" aria-label="Zoom out" title="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(z => Math.max(1,z-0.5))}><Minus className="size-4" /></Button>
        <Button variant="outline" size="icon" aria-label="Zoom in" title="Zoom in" disabled={zoom >= 3} onClick={() => setZoom(z => Math.min(3,z+0.5))}><Plus className="size-4" /></Button>
      </div>
      <Survey places={places} world={world} selected={place?.id} onSelect={setSelected} zoom={zoom} />
      {place && <div className="grid gap-4 border-t border-ink/30 pt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <LandscapePlate name={place.name} description={place.description} terrain={place.terrain} seed={hash(place.name)} />
        <div className="min-w-0"><h3 className="break-words text-2xl">{place.name}</h3><p className="label mt-1 text-indigo">{place.citation.cite}</p><p className="mt-3 whitespace-pre-line break-words">{place.description}</p>{!!place.attributes?.length && <p className="mt-2 text-sm">{place.attributes.map(a => `${a.name} ${a.value >= 0 ? '+' : ''}${a.value}`).join(' · ')}</p>}</div>
      </div>}
      {!!world?.infill.length && <section className="border-t border-ink/30 pt-3"><h3 className="text-lg">Between the discoveries</h3><div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{world.infill.map(p => <div key={p.id}><h4 className="font-display">{p.name}</h4><p className="text-sm">{p.description}</p></div>)}</div></section>}
      <SettlementBuildings buildings={world?.buildings ?? []} />
    </DialogContent></Dialog>
  </section>;
}