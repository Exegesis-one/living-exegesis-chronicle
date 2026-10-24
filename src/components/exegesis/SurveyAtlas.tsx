import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterName, type AmnesiacState } from '@/lib/amnesiac';
import { atlasConnections, surveyBorder } from '@/lib/atlas';
import { hash } from '@/lib/library';
import { Landscape, LandscapePlate } from './Landscape';
import { BuildingGlyph } from './SettlementBuildings';

export type AtlasPick = { kind: 'place' | 'infill' | 'community' | 'building'; id: string };

/** Breaks a question into short marginal lines for map annotation. */
function wrap(text: string, width = 26) {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && (last + ' ' + word).length <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.slice(0, 4);
}

export function latestCommunityQuestion(s: AmnesiacState, communityId: string) {
  const community = s.world?.communities.find(c => c.id === communityId);
  return s.characters.filter(c => community?.residents.includes(c.id)).flatMap(c => c.questions ?? [])
    .sort((a, b) => b.createdTick - a.createdTick)[0];
}

function Clickable({ label, onPick, children }: { label: string; onPick: () => void; children: React.ReactNode }) {
  return <g role="button" tabIndex={0} aria-label={label} className="cursor-pointer outline-none" onClick={e => { e.stopPropagation(); onPick(); }}
    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(); } }}>{children}</g>;
}

export function Survey({ s, picked, onPick, zoom = 1, annotate = true, fit = false }: { s: AmnesiacState; picked?: AtlasPick | null; onPick: (p: AtlasPick) => void; zoom?: number; annotate?: boolean; fit?: boolean }) {
  const places = s.places, world = s.world;
  const border = surveyBorder(places);
  const minX = Math.min(30, ...places.map(p => p.x - 13)), minY = Math.min(25, ...places.map(p => p.y - 15));
  const width = Math.max(70, ...places.map(p => p.x + 13 - minX)), height = Math.max(50, ...places.map(p => p.y + 13 - minY));
  const is = (kind: AtlasPick['kind'], id: string) => picked?.kind === kind && picked.id === id;
  return <svg viewBox={`${minX} ${minY} ${width} ${height}`} width={fit ? '100%' : `${zoom * 100}%`} height={fit ? '100%' : undefined} preserveAspectRatio="xMidYMid meet" className="block" role="img" aria-label="Illustrated world atlas">
    <text x={minX + 3} y={minY + 4} className="fill-vermilion font-mono" fontSize="2">EXEGESIS · SURVEY ATLAS</text>
    {border.length >= 3 && <polygon points={border.map(p => `${p.x},${p.y}`).join(' ')} fill="none" className="stroke-ink/20" strokeWidth="0.2" strokeDasharray="1 1" />}
    {atlasConnections(places).map(({ from, to, terrain }) => {
      const dx = to.x - from.x, dy = to.y - from.y, length = Math.hypot(dx, dy);
      if (length < 1) return null;
      return <g key={to.id} data-bridge={terrain} transform={`translate(${from.x} ${from.y}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`}><title>{terrain} between {from.name} and {to.name}</title>
        <path d={`M5 0 Q${length / 2} -2 ${length - 5} 0`} fill="none" className={terrain === 'shoreline' || terrain === 'stream' ? 'stroke-indigo' : 'stroke-ink'} strokeWidth={terrain === 'stream' ? 0.65 : 0.3} />
        {(terrain === 'ridge' || terrain === 'contour' || terrain === 'shoreline') && <path d={`M6 1.4 Q${length / 2} -0.6 ${length - 6} 1.4`} fill="none" className={terrain === 'shoreline' ? 'stroke-indigo' : 'stroke-ink'} strokeWidth="0.25" />}
        {terrain === 'tree-line' && [0.4, 0.5, 0.6].map(n => <path key={n} d={`M${length * n - 0.7} 0 l0.7 -1.5 l0.7 1.5Z`} className="fill-ink" />)}
      </g>;
    })}
    {world?.infill.map(p => <Clickable key={p.id} label={`Inspect ${p.name}`} onPick={() => onPick({ kind: 'infill', id: p.id })}>
      <g data-infill={p.rule} transform={`translate(${p.x - 3.2} ${p.y - 2.5})`}><rect width="6.4" height="6" fill="transparent" /><g transform="scale(0.04)"><Landscape description={p.description} terrain={p.terrain} seed={hash(p.id)} /></g>
        <text x="3.2" y="5.2" textAnchor="middle" className={is('infill', p.id) ? 'fill-vermilion font-display' : 'fill-ink font-display'} fontSize="1.2">{p.name}</text></g>
    </Clickable>)}
    {world?.buildings?.map(b => <Clickable key={b.id} label={`Inspect ${b.name}`} onPick={() => onPick({ kind: 'building', id: b.id })}>
      <g transform={`translate(${b.x} ${b.y})`}><circle r="1.2" fill="transparent" /><BuildingGlyph building={b} />{is('building', b.id) && <circle r="1.4" fill="none" className="stroke-vermilion" strokeWidth="0.2" />}</g>
    </Clickable>)}
    {world?.communities.map(c => {
      const site = world.infill.find(p => p.id === c.siteId);
      if (!site) return null;
      const q = annotate ? latestCommunityQuestion(s, c.id) : undefined;
      const lines = q ? wrap(q.text.replace(/^(At|Concerning) [^:]+:\s*/, '')) : [];
      return <Clickable key={c.id} label={`Inspect ${c.name}`} onPick={() => onPick({ kind: 'community', id: c.id })}>
        <g transform={`translate(${site.x} ${site.y})`}>
          <path d="M-1 1 V-0.5 L0 -1.5 L1 -0.5 V1Z" className={is('community', c.id) ? 'fill-vermilion stroke-vermilion' : 'fill-paper stroke-vermilion'} strokeWidth="0.3" />
          <text y="-2.4" textAnchor="middle" className="fill-vermilion font-display" fontSize="1.3">{c.name}</text>
          {lines.map((line, i) => <text key={i} y={-3.9 - (lines.length - 1 - i) * 1.25} textAnchor="middle" className="fill-indigo font-body italic" fontSize="1">{line}</text>)}
        </g>
      </Clickable>;
    })}
    {places.map(p => <Clickable key={p.id} label={`Inspect ${p.name}`} onPick={() => onPick({ kind: 'place', id: p.id })}>
      <title>{p.name}</title><rect x={p.x - 11} y={p.y - 7} width="22" height="19" fill="transparent" />
      <g transform={`translate(${p.x - 10} ${p.y - 6}) scale(0.125)`}><Landscape description={p.description} terrain={p.terrain} seed={hash(p.name)} /></g>
      <circle cx={p.x} cy={p.y + 6.5} r={is('place', p.id) ? 0.65 : 0.4} className={is('place', p.id) ? 'fill-vermilion' : 'fill-ink'} />
      <text x={p.x} y={p.y + 9} textAnchor="middle" className="fill-ink font-display" fontSize="1.9">{p.name.split(',')[0]?.slice(0, 22)}</text>
    </Clickable>)}
    {!places.length && <text x={minX + width / 2} y={minY + height / 2} textAnchor="middle" className="fill-muted-foreground font-display" fontSize="3">Terra incognita</text>}
  </svg>;
}

/** Description card for whatever was picked on the atlas. */
export function AtlasDetail({ s, pick, onPerson, onClose }: { s: AmnesiacState; pick: AtlasPick; onPerson: (id: string) => void; onClose: () => void }) {
  const world = s.world;
  let body: React.ReactNode = null;
  if (pick.kind === 'place') {
    const p = s.places.find(x => x.id === pick.id);
    if (p) body = <><LandscapePlate name={p.name} description={p.description} terrain={p.terrain} seed={hash(p.name)} /><h3 className="mt-3 break-words text-2xl">{p.name}</h3><p className="label text-indigo">{p.terrain ?? p.kind} · {p.citation.cite}</p><p className="mt-2 whitespace-pre-line">{p.description}</p>
      {!!p.attributes?.length && <p className="mt-2 text-sm">{p.attributes.map(a => `${a.name} ${a.value >= 0 ? '+' : ''}${a.value}`).join(' · ')}</p>}</>;
  }
  if (pick.kind === 'infill') {
    const p = world?.infill.find(x => x.id === pick.id);
    if (p) body = <><LandscapePlate name={p.name} description={p.description} terrain={p.terrain} seed={hash(p.id)} /><h3 className="mt-3 text-2xl">{p.name}</h3><p className="label text-indigo">{p.terrain} · between the discoveries</p><p className="mt-2">{p.description}</p></>;
  }
  if (pick.kind === 'building') {
    const b = world?.buildings?.find(x => x.id === pick.id), builder = s.characters.find(c => c.id === b?.builderId);
    if (b) body = <><h3 className="text-2xl">{b.name}</h3><p className="label text-indigo">{b.kind} · {b.completedTick !== undefined ? 'completed' : `under construction`} · {b.citation.cite}</p><p className="mt-2">{b.description}</p>
      {builder && <Button size="sm" variant="ghost" className="btn-ghost mt-2 px-0" onClick={() => onPerson(builder.id)}>Built by {characterName(builder, 0)}</Button>}</>;
  }
  if (pick.kind === 'community') {
    const c = world?.communities.find(x => x.id === pick.id);
    if (c) {
      const people = s.characters.filter(x => c.residents.includes(x.id));
      body = <><h3 className="text-2xl">{c.name}</h3><p className="label">{people.length} residents · {(world?.buildings ?? []).filter(b => b.communityId === c.id).length} buildings</p>
        {c.myths?.map((m, i) => <p key={i} className="mt-2 italic text-vermilion">{m.text}</p>)}
        {c.customs.map((x, i) => <p key={i} className="mt-2 text-sm">{x.text}</p>)}
        <ul className="mt-3 space-y-1">{people.map(x => <li key={x.id}><button className="text-left underline decoration-ink/30 underline-offset-2 hover:text-vermilion" onClick={() => onPerson(x.id)}>{characterName(x, 0)}</button> <span className="label">{x.entries.find(e => e.field === 'Occupation')?.value}</span></li>)}</ul></>;
    }
  }
  return <aside className="panel max-h-full overflow-y-auto p-4" aria-label="Atlas description">
    <Button variant="ghost" size="icon" className="float-right" aria-label="Close description" onClick={onClose}><X className="size-4" /></Button>
    {body ?? <p className="text-muted-foreground">Nothing is recorded here yet.</p>}
  </aside>;
}

/** Full-screen atlas surface: the map, zoom, and a description card for anything clicked. */
export function AtlasSurface({ s, onPerson }: { s: AmnesiacState; onPerson: (id: string) => void }) {
  const [pick, setPick] = useState<AtlasPick | null>(null), [zoom, setZoom] = useState(1);
  const w = s.world;
  return <div className="relative h-[calc(100dvh-4.5rem)] overflow-hidden bg-paper">
    <div className="h-full overflow-auto"><Survey s={s} picked={pick} onPick={setPick} zoom={zoom} /></div>
    <div className="absolute left-3 top-3 flex items-center gap-2">
      <Button variant="outline" size="icon" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(z => Math.max(1, z - 0.5))}><Minus className="size-4" /></Button>
      <Button variant="outline" size="icon" aria-label="Zoom in" disabled={zoom >= 4} onClick={() => setZoom(z => Math.min(4, z + 0.5))}><Plus className="size-4" /></Button>
      <p className="label bg-paper/90 px-2 py-1 text-indigo" role="status">{surveyBorder(s.places).length >= 3 ? `${w?.infill.length ?? 0} features · ${w?.communities.length ?? 0} communities · ${w?.buildings?.length ?? 0} buildings` : 'Territory not yet enclosed'}</p>
    </div>
    {pick && <div className="absolute bottom-3 right-3 top-16 w-[min(26rem,calc(100%-1.5rem))]"><AtlasDetail s={s} pick={pick} onPerson={onPerson} onClose={() => setPick(null)} /></div>}
  </div>;
}
