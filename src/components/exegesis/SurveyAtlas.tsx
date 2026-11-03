import { codexCitation } from '@/lib/codex';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize, Minus, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterName, type AmnesiacState } from '@/lib/amnesiac';
import { atlasConnections, atlasRoads, groundCover, surveyBorder, withinSurvey } from '@/lib/atlas';
import { SUCCESSION } from '@/lib/ecology';
import { hash } from '@/lib/library';
import { Landscape, LandscapePlate, ScenePlate } from './Landscape';
import { BuildingGlyph, SpoliaNote } from './SettlementBuildings';
import { calculateIntelligibility, playerCommunity, textOf } from '@/lib/community-text';
import { TextFolio, IntelligibilityNote } from './TextFolio';
import { TownLife } from './TownLife';
import { connectedGeography, terrainRoads, pointPath } from '@/lib/connected-geography';
import { architectureOf } from '@/lib/architecture-styles';
import { settlementDialect } from '@/lib/settlement-naming';
import { livingVernacular } from '@/lib/vernacular';
import { sitesOf, weatherOf } from './NaturalHistory';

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

export const Survey = memo(function Survey({ s, picked, onPick, zoom = 1, annotate = true, fit = false, detail = false, onBlank, town = false, onPerson }: { s: AmnesiacState; picked?: AtlasPick | null; onPick: (p: AtlasPick) => void; zoom?: number; annotate?: boolean; fit?: boolean; detail?: boolean; onBlank?: ((x: number, y: number) => void) | undefined; town?: boolean; onPerson?: ((id: string) => void) | undefined }) {
  const places = s.places, world = s.world;
  const border = useMemo(() => surveyBorder(places), [places]);
  const sites = useMemo(() => [...places, ...(world?.infill ?? [])], [places, world?.infill]);
  const geography = useMemo(() => connectedGeography(sites, border, s.worldSeed ?? 0), [sites, border, s.worldSeed]);
  const infillById = useMemo(() => new Map(world?.infill.map(p => [p.id, p])), [world?.infill]);
  const communityById = useMemo(() => new Map(world?.communities.map(c => [c.id, c])), [world?.communities]);
  const buildingById = useMemo(() => new Map(world?.buildings?.map(b => [b.id, b])), [world?.buildings]);
  const roadSites = useMemo(() => [...places, ...(world?.communities.flatMap(c => { const site = infillById.get(c.siteId); return site ? [site] : []; }) ?? [])], [places, world?.communities, infillById]);
  const roads = useMemo(() => terrainRoads(roadSites, geography), [roadSites, geography]);
  const cover = useMemo(() => groundCover(border, [...sites, ...(world?.buildings ?? [])], sites), [border, sites, world?.buildings]);
  const connections = useMemo(() => atlasConnections(places), [places]);
  const home = playerCommunity(s);
  const neighboursById = useMemo(() => {
    const communities = world?.communities ?? [];
    return new Map(communities.map(c => {
      const site = infillById.get(c.siteId);
      const neighbours = !site ? [] : communities.filter(g => g.id !== c.id).map(g => ({ g, site: infillById.get(g.siteId) })).filter(x => x.site).sort((a, b) => Math.hypot((a.site?.x ?? 0) - site.x, (a.site?.y ?? 0) - site.y) - Math.hypot((b.site?.x ?? 0) - site.x, (b.site?.y ?? 0) - site.y)).slice(0, 2).map(x => x.g.id);
      return [c.id, neighbours];
    }));
  }, [world?.communities, infillById]);
  const minX = Math.min(30, ...places.map(p => p.x - 13)), minY = Math.min(25, ...places.map(p => p.y - 15));
  const width = Math.max(70, ...places.map(p => p.x + 13 - minX)), height = Math.max(50, ...places.map(p => p.y + 13 - minY));
  const is = (kind: AtlasPick['kind'], id: string) => picked?.kind === kind && picked.id === id;
  const blankClick = (e: React.MouseEvent<SVGRectElement>) => {
    if (!detail || !onBlank) return;
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const ctm = svg.getScreenCTM(); if (!ctm) return;
    const p = pt.matrixTransform(ctm.inverse());
    if (withinSurvey(p, border)) onBlank(p.x, p.y);
  };
  return <svg viewBox={`${minX} ${minY} ${width} ${height}`} width={fit ? '100%' : `${zoom * 100}%`} height={fit ? '100%' : undefined} preserveAspectRatio="xMidYMid meet" className="block" role="img" aria-label="Illustrated world atlas">
    {detail && onBlank && <rect x={minX} y={minY} width={width} height={height} fill="transparent" data-testid="blank-survey-layer" onClick={blankClick} />}
    <text x={minX + 3} y={minY + 4} className="fill-vermilion font-mono" fontSize="2">EXEGESIS · SURVEY ATLAS</text>
    {border.length >= 3 && <><defs><clipPath id="survey-ground"><polygon points={border.map(p=>`${p.x},${p.y}`).join(' ')}/></clipPath></defs><polygon points={border.map(p => `${p.x},${p.y}`).join(' ')} className="fill-ink/5 stroke-ink/20" strokeWidth="0.2" strokeDasharray="1 1" /><g clipPath="url(#survey-ground)" pointerEvents="none">{geography.cells.filter(c=>c.water).map(c=><rect key={c.id} data-water-body={c.basin} x={c.x-geography.step/2} y={c.y-geography.step/2} width={geography.step+0.05} height={geography.step+0.05} className="fill-indigo/25"/>)}{geography.rivers.map((r,i)=><path key={i} data-stream data-strahler={r.order} d={pointPath(r.points)} fill="none" className="stroke-indigo" strokeWidth={0.2+r.order*0.16} strokeLinecap="round"/> )}</g></>}
    {cover.map(g => <g key={`${g.x},${g.y}`} transform={`translate(${g.x} ${g.y})`} data-cover={g.cover} aria-hidden>
      {g.cover === 'woods' && [[-0.8, 0.3], [0.4, -0.2], [0.9, 0.6]].map(([dx, dy], i) => <path key={i} d={`M${dx} ${dy}l0.5 -1.2l0.5 1.2Z`} className="fill-ink/70" />)}
      {g.cover === 'scrub' && <path d="M-0.8 0q0.4 -0.6 0.8 0q0.4 -0.6 0.8 0" fill="none" className="stroke-ink/50" strokeWidth="0.15" />}
      {g.cover === 'fields' && <g className="stroke-ink/35" strokeWidth="0.12">{[-0.6, 0, 0.6].map(dy => <line key={dy} x1={-1.2} x2={1.2} y1={dy} y2={dy + 0.2} />)}</g>}
      {g.cover === 'reeds' && <path d="M-0.6 0.5v-1M0 0.5v-1.3M0.6 0.5v-0.9" className="stroke-indigo/60" strokeWidth="0.12" />}
      {g.cover === 'contours' && <path d="M-1.4 0.4q1.4 -1.4 2.8 0M-0.9 0.4q0.9 -0.8 1.8 0" fill="none" className="stroke-ink/40" strokeWidth="0.12" />}
    </g>)}
    {roads.map(r=><g key={`${r.from}:${r.to}`} pointerEvents="none"><path data-road d={pointPath(r.points)} fill="none" className="stroke-ink/60" strokeWidth="0.3" strokeDasharray="1.2 0.5"/>{r.crossings.map((p,i)=><path key={i} data-crossing d={`M${p.x-0.4} ${p.y-0.4}l0.8 0.8m-0.8 0l0.8 -0.8`} className="stroke-vermilion" strokeWidth="0.2"><title>Water crossing</title></path>)}</g>)}
    {world?.buildings?.map(b => { const community = communityById.get(b.communityId); const site = community ? infillById.get(community.siteId) : undefined; const parent = b.parentId ? buildingById.get(b.parentId) : undefined; const to = parent ?? site;
      return to ? <line key={`lane-${b.id}`} x1={b.x} y1={b.y} x2={to.x} y2={to.y} className="stroke-ink/40" strokeWidth="0.18" strokeDasharray="0.4 0.3" /> : null; })}
    {places.map(p => <Clickable key={p.id} label={`Inspect ${p.name}`} onPick={() => onPick({ kind: 'place', id: p.id })}>
      <title>{p.name}</title><rect x={p.x - 11} y={p.y - 7} width="22" height="19" fill="transparent" />
      <g transform={`translate(${p.x - 10} ${p.y - 6}) scale(0.125)`}><Landscape description={p.description} terrain={p.terrain} seed={hash(p.name)} /></g>
      <circle cx={p.x} cy={p.y + 6.5} r={is('place', p.id) ? 0.65 : 0.4} className={is('place', p.id) ? 'fill-vermilion' : 'fill-ink'} />
      <text x={p.x} y={p.y + 9} textAnchor="middle" className="fill-ink font-display" fontSize="1.9">{p.name.split(',')[0]?.slice(0, 22)}</text>
    </Clickable>)}
    {connections.map(({ from, to, terrain }) => {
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
        {p.fauna && <circle cx="5.6" cy="0.6" r="0.35" className="fill-vermilion"><title>{p.fauna}</title></circle>}
        <text x="3.2" y="5.2" textAnchor="middle" className={is('infill', p.id) ? 'fill-vermilion font-display' : 'fill-ink font-display'} fontSize="1.2">{p.name}</text></g>
    </Clickable>)}
    {world?.buildings?.map(b => <Clickable key={b.id} label={`Inspect ${b.name}`} onPick={() => onPick({ kind: 'building', id: b.id })}>
      <g transform={`translate(${b.x} ${b.y})`}><circle r="1.2" fill="transparent" /><BuildingGlyph building={b} s={s} />{is('building', b.id) && <circle r="1.4" fill="none" className="stroke-vermilion" strokeWidth="0.2" />}</g>
    </Clickable>)}
    {world?.communities.map(c => {
      const site = infillById.get(c.siteId);
      if (!site) return null;
      const q = annotate ? latestCommunityQuestion(s, c.id) : undefined;
      const lines = q ? wrap(q.text.replace(/^(At|Concerning) [^:]+:\s*/, '')) : [];
      const manuscript = textOf(c);
      const intelligibility = home ? calculateIntelligibility(home, c) : undefined;
      const divergent = (neighboursById.get(c.id) ?? []).some(id => { const g = communityById.get(id); return g ? calculateIntelligibility(c, g).score < 0.7 : false; });
      return <Clickable key={c.id} label={`Inspect ${c.name}`} onPick={() => onPick({ kind: 'community', id: c.id })}>
        <title>{c.name} · {(manuscript.overallDivergence * 100).toFixed(2)}% source divergence · {intelligibility?.degreeLabel ?? 'No home text'}</title>
        <g transform={`translate(${site.x} ${site.y})`}>
          {divergent && <circle r="1.8" fill="none" className="stroke-indigo/60" strokeWidth="0.2" strokeDasharray="0.5 0.3" />}
          <path d="M-1 1 V-0.5 L0 -1.5 L1 -0.5 V1Z" className={is('community', c.id) ? 'fill-vermilion stroke-vermilion' : 'fill-paper stroke-vermilion'} strokeWidth="0.3" />
          <text y="-2.4" textAnchor="middle" className="fill-vermilion font-display" fontSize="1.3">{c.name}</text>
          {lines.map((line, i) => <text key={i} y={-3.9 - (lines.length - 1 - i) * 1.25} textAnchor="middle" className="fill-indigo font-body italic" fontSize="1">{line}</text>)}
        </g>
      </Clickable>;
    })}
    {town && <TownLife s={s} onPerson={onPerson} />}
    {!places.length && <text x={minX + width / 2} y={minY + height / 2} textAnchor="middle" className="fill-muted-foreground font-display" fontSize="3">Terra incognita</text>}
  </svg>;
});

/** Description card for whatever was picked on the atlas. */
export function AtlasDetail({ s, pick, onPerson, onClose }: { s: AmnesiacState; pick: AtlasPick; onPerson: (id: string) => void; onClose: () => void }) {
  const world = s.world;
  let body: React.ReactNode = null;
  if (pick.kind === 'place') {
    const p = s.places.find(x => x.id === pick.id);
    if (p) {
      const commons = (world?.infill ?? []).filter(i => i.anchors.includes(p.id)).map(i => world?.communities.find(c => c.siteId === i.id)).filter((c): c is NonNullable<typeof c> => !!c);
      const seen = new Set<string>();
      const neighbours = s.characters.filter(x => commons.some(c => c.residents.includes(x.id)) && !seen.has(x.id) && !!seen.add(x.id));
      body = <><LandscapePlate name={p.name} description={p.description} terrain={p.terrain} seed={hash(p.name)} /><h3 className="mt-3 break-words text-2xl">{p.name}</h3><p className="label text-indigo">{p.terrain ?? p.kind} · {codexCitation(s, p.citation)}</p><p className="mt-2 whitespace-pre-line">{p.description}</p>
        {!!p.attributes?.length && <p className="mt-2 text-sm">{p.attributes.map(a => `${a.name} ${a.value >= 0 ? '+' : ''}${a.value}`).join(' · ')}</p>}
        {!!neighbours.length && <section className="mt-3"><p className="label">Neighbours of {commons.map(c => c.name).filter((n, i, xs) => xs.indexOf(n) === i).join(' · ')}</p>
          <ul className="mt-1 space-y-1">{neighbours.map(x => <li key={x.id}><button className="text-left underline decoration-ink/30 underline-offset-2 hover:text-vermilion" onClick={() => onPerson(x.id)}>{characterName(x, 0)}</button> <span className="label">{x.entries.find(e => e.field === 'Occupation')?.value}</span></li>)}</ul></section>}
      </>;
    }
  }
  if (pick.kind === 'infill') {
    const p = world?.infill.find(x => x.id === pick.id);
    if (p) body = <><ScenePlate name={p.name} flora={p.flora} fauna={p.fauna ? [p.fauna] : []} stage={p.stage} seed={hash(p.id)} /><h3 className="mt-3 text-2xl">{p.name}</h3><p className="label text-indigo">{p.terrain} · {p.rule === 'field survey' ? 'surveyed in the field' : 'between the discoveries'}{p.stage !== undefined ? ` · ${SUCCESSION[p.stage]}` : ''}{p.tended ? ' · tended' : ''}</p><p className="mt-2">{p.description}</p>
      {!!p.flora?.length && <ul className="mt-2 space-y-0.5 text-sm">{p.flora.map((f, i) => <li key={i}>{f}</li>)}</ul>}
      {p.fauna && <p className="mt-2 italic text-indigo">Wildlife: {p.fauna}.</p>}</>;
  }
  if (pick.kind === 'building') {
    const b = world?.buildings?.find(x => x.id === pick.id), builder = s.characters.find(c => c.id === b?.builderId);
    if (b) body = <><svg viewBox="-3 -3.5 6 5.5" className="mx-auto h-32 w-40" role="img" aria-label={`Architecture of ${b.name}`}><BuildingGlyph building={b} s={s}/></svg><h3 className="text-2xl">{b.name}</h3><p className="label text-indigo">{b.use ?? b.kind} · {b.state === 'salvaged' ? 'quarried ruin' : b.completedTick !== undefined ? 'completed' : `under construction`} · {codexCitation(s, b.citation, b.communityId)}</p><p className="mt-2">{b.description}</p><SpoliaNote building={b} /><p className="mt-2 text-sm text-indigo">{architectureOf(s,b).origin}</p>
      {builder && <Button size="sm" variant="ghost" className="btn-ghost mt-2 px-0" onClick={() => onPerson(builder.id)}>Built by {characterName(builder, 0)}</Button>}</>;
  }
  if (pick.kind === 'community') {
    const c = world?.communities.find(x => x.id === pick.id);
    if (c) {
      const people = s.characters.filter(x => c.residents.includes(x.id));
      body = <><h3 className="break-words text-2xl">{c.name}</h3><p className="label">{people.length} residents · {(world?.buildings ?? []).filter(b => b.communityId === c.id).length} buildings</p>
        {c.naming && <section className="mt-3 border-t border-ink/20 pt-3" aria-label="History of the name"><p className="label text-indigo">History of the name · {settlementDialect(c)}</p>
          {c.naming.legacyName && <p className="mt-2 text-sm italic">Older map: {c.naming.legacyName}. No original naming act was recorded.</p>}
          {c.naming.layers.map((layer, i, layers) => <details key={`${layer.tick}:${layer.name}`} className="mt-2" open={i === layers.length - 1}><summary className="cursor-pointer break-words font-display">{layer.name} · tick {layer.tick}</summary><p className="mt-1 text-sm">{layer.reason}</p>
            {layer.evidence.map((e, j) => <p key={`${e.sourceId}:${j}`} className="mt-1 break-words text-sm text-indigo">{e.text} <span className="font-mono text-xs">[{e.sourceId}{e.eventId ? ` → ${e.eventId}` : ''}]</span></p>)}
          </details>)}
          {(() => { const v = livingVernacular(s, c); if (!v || v.spoken === v.inscribed) return null; return <div className="mt-3"><p className="label text-indigo">As it is said now</p><p className="break-words font-display">{v.spoken}</p>
            <p className="mt-1 text-sm">Worn from {v.inscribed} by {v.applied.join(', ')}; {Math.round((1 - v.founderShare) * 100)}% of the living were born after the founders (mean generation {v.meanGeneration.toFixed(1)}).</p>
            {v.folk && <p className="mt-1 text-sm italic text-vermilion">No living founder remains. Folk reading, not the record: named for {v.folk.agent}, because {v.folk.mechanism}.</p>}</div>; })()}
        </section>}
        <IntelligibilityNote result={playerCommunity(s) ? calculateIntelligibility(playerCommunity(s) ?? c, c) : undefined} />
        <TextFolio s={s} community={c} />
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

const MIN_ZOOM = 0.5, MAX_ZOOM = 10;
const clamp = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
/** Full-screen atlas surface: wheel, pinch and drag to explore, plus a description card for anything clicked. */
export function AtlasSurface({ s, onPerson, onSurvey, className }: { s: AmnesiacState; onPerson: (id: string) => void; onSurvey?: (x: number, y: number) => void; className?: string }) {
  const [pick, setPick] = useState<AtlasPick | null>(null);
  const [view, setView] = useState({ z: 1, x: 0, y: 0 });
  const box = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const zoomCentre = (factor: number) => { const r = box.current?.getBoundingClientRect(); if (r) setView(v => { const z = clamp(v.z * factor), k = z / v.z, px = r.width / 2, py = r.height / 2; return { z, x: px - (px - v.x) * k, y: py - (py - v.y) * k }; }); };
  const wheelRef = useRef((_: WheelEvent) => {});
  wheelRef.current = (e: WheelEvent) => {
    const r = box.current?.getBoundingClientRect(); if (!r) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
    setView(v => { const z = clamp(v.z * Math.exp(-dy * 0.0015)), k = z / v.z, px = e.clientX - r.left, py = e.clientY - r.top; return { z, x: px - (px - v.x) * k, y: py - (py - v.y) * k }; });
  };
  useEffect(() => {
    const el = box.current; if (!el) return;
    const onWheel = (e: WheelEvent) => { e.preventDefault(); wheelRef.current(e); };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);
  const pointers = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef<number | null>(null);
  const blank = useCallback((x: number, y: number) => {
    if (!onSurvey) return;
    const id = `infill-${s.world?.infill.length ?? 0}`; onSurvey(x, y); setPick({ kind: 'infill', id });
  }, [onSurvey, s.world?.infill.length]);
  const w = s.world;
  return <div className={`flex overflow-hidden bg-paper ${className ?? 'h-[calc(100dvh-4.5rem)]'}`}>
    <div className="relative min-w-0 flex-1">
    <div ref={box} className="h-full cursor-grab touch-none active:cursor-grabbing" data-testid="atlas-viewport"
      onPointerDown={e => { pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag.current = { x: e.clientX, y: e.clientY, moved: false }; }}
      onPointerMove={e => {
        if (!pointers.current.has(e.pointerId)) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const pts = [...pointers.current.values()];
        if (pts.length === 2 && pts[0] && pts[1]) {
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), r = box.current?.getBoundingClientRect();
          if (pinch.current && r) { const f = dist / pinch.current, cx = (pts[0].x + pts[1].x) / 2 - r.left, cy = (pts[0].y + pts[1].y) / 2 - r.top; setView(v => { const z = clamp(v.z * f), k = z / v.z; return { z, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k }; }); }
          pinch.current = dist; return;
        }
        const d = drag.current; if (!d) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) < 4) return;
        if (!d.moved) { d.moved = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
        drag.current = { x: e.clientX, y: e.clientY, moved: true };
        setView(v => ({ ...v, x: v.x + dx, y: v.y + dy }));
      }}
      onPointerUp={e => { pointers.current.delete(e.pointerId); if (pointers.current.size < 2) pinch.current = null; }}
      onPointerCancel={e => { pointers.current.delete(e.pointerId); pinch.current = null; drag.current = null; }}
      onClickCapture={e => { if (drag.current?.moved) { e.stopPropagation(); drag.current = null; } }}>
      <div className="h-full w-full origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>
        <Survey s={s} picked={pick} onPick={setPick} fit detail={view.z >= 4} town={view.z >= 3.5} onPerson={onPerson} onBlank={onSurvey ? blank : undefined} />
      </div>
    </div>
    <div className="absolute left-3 top-3 flex items-center gap-2">
      <Button variant="outline" size="icon" aria-label="Zoom out" disabled={view.z <= MIN_ZOOM} onClick={() => zoomCentre(1 / 1.4)}><Minus className="size-4" /></Button>
      <Button variant="outline" size="icon" aria-label="Zoom in" disabled={view.z >= MAX_ZOOM} onClick={() => zoomCentre(1.4)}><Plus className="size-4" /></Button>
      <Button variant="outline" size="icon" aria-label="Fit the whole atlas" onClick={() => setView({ z: 1, x: 0, y: 0 })}><Maximize className="size-4" /></Button>
      <p className="label bg-paper/90 px-2 py-1 text-indigo" role="status">{surveyBorder(s.places).length >= 3 ? `${w?.infill.length ?? 0} features · ${w?.communities.length ?? 0} communities · ${w?.buildings?.length ?? 0} buildings` : 'Territory not yet enclosed'}</p>
      <p className="label bg-paper/90 px-2 py-1 text-vermilion" data-testid="atlas-weather">{weatherOf(s).line}</p>
    </div>
    <p className="label pointer-events-none absolute bottom-3 left-3 bg-paper/90 px-2 py-1">Scroll or pinch to zoom · drag to move{view.z >= 4 ? ' · click blank ground to survey it' : ''}</p>
    </div>
    {pick && <div className="w-[min(26rem,45%)] shrink-0 border-l border-ink/30 p-3"><AtlasDetail s={s} pick={pick} onPerson={onPerson} onClose={() => setPick(null)} /></div>}
  </div>;
}
