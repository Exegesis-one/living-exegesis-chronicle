import { useMemo, useState } from 'react';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import { journeyOf, type KnotKind } from '@/lib/native-journey';
import { LENS_FACETS } from '@/lib/native-inner';
import { referentName } from '@/lib/native-musing';
import { walkOf, type GroundMap } from '@/lib/journey-path';
import { COL } from './IsoTerrain';
import { WHY_TEXT, type Why } from '@/lib/native-errand';
import { DIM_WORD, type Dim } from '@/lib/native-taste';
import { useEffect, useRef, type MouseEvent as RMouse } from 'react';

const KIND: Record<KnotKind, { label: string; color: string }> = {
  sensed: { label: 'took in', color: '#6b8f71' }, contact: { label: 'spoke', color: '#3f6fa8' }, witnessed: { label: 'watched', color: '#8a6bb0' }, wound: { label: 'was hurt', color: '#b5483a' },
  warned: { label: 'was warned', color: '#c98b2b' }, recalled: { label: 'went back over', color: '#7a7a7a' }, deed: { label: 'did', color: '#2f8f8f' }, grievance: { label: 'held a grudge', color: '#8f2f5a' },
  craft: { label: 'worked', color: '#a07a3a' }, other: { label: 'other', color: '#999' } };
const FACET_WORD: Record<string, string> = { acuity: 'sharpness of sense', retention: 'what stays with them', dexterity: 'skill of hand', openness: 'openness to new things', security: 'feeling of safety', credulity: 'taking things on trust', skepticism: 'doubt of others', reflexivity: 'looking at themselves', anticipation: 'expecting what comes' };

/** One person's life laid out: where they went, what they first took in at each place, and how the way they take the world in changed. Everything shown was recorded as it happened. */
export function JourneyPanel({ world, person, label, map }: { world: NativeCivilization; person: NativePerson; label: (id: string) => string; map?: (GroundMap & { covers: string[]; cover: number[] }) | null }) {
  const j = useMemo(() => journeyOf(world, person), [world, person]);
  const [showWorks, setShowWorks] = useState(true), [t, setT] = useState(j.ends), [kinds, setKinds] = useState<Set<KnotKind>>(new Set(Object.keys(KIND) as KnotKind[])), [pick, setPick] = useState<string>('');
  const sites = world.sites, siteBy = new Map(sites.map(s => [s.id, s]));
  const box = useMemo(() => { const xs = sites.map(s => s.x), ys = sites.map(s => s.y), x0 = Math.min(...xs) - 50, y0 = Math.min(...ys) - 50; return { x0, y0, w: Math.max(...xs) + 50 - x0, h: Math.max(...ys) + 50 - y0 }; }, [sites]);
  const nameOfThing = (id: string) => id.startsWith('life:') ? referentName(world, person, id, true, () => 0.5) : label(id);
  const upTo = j.knots.filter(k => k.t <= t && kinds.has(k.kind));
  // Knots gather in a ring round their place, oldest innermost, so hundreds stay countable.
  const placed = useMemo(() => { const per = new Map<string, number>(); return upTo.map(k => { const n = per.get(k.site) ?? 0; per.set(k.site, n + 1); const s = siteBy.get(k.site); const ang = n * 2.399963, rad = 9 + 2.6 * Math.sqrt(n); return { k, x: (s?.x ?? 0) + Math.cos(ang) * rad, y: (s?.y ?? 0) + Math.sin(ang) * rad }; }); }, [upTo.length, kinds, t]);
  const walked = j.path.filter(x => x.t <= t), here = [...walked].reverse().find(x => !x.visit)?.site ?? person.siteId;
  const lensAt = (() => { let a = j.lens[0]; for (const s of j.lens) { if (s.t <= t) a = s; else break; } return a; })(), first = j.lens[0];
  const walk = useMemo(() => map ? walkOf(world, person, j, map) : null, [world, person, j, map]);
  const cv = useRef<HTMLCanvasElement>(null), geo = useRef<{ x0: number; y0: number; k: number } | null>(null);
  useEffect(() => {
    const c = cv.current; if (!c || !map || !walk) return; const dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); if (!g) return; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // The frame: everything walked, with a margin, kept square.
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const q of walk.points) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    for (const s of map.sites) if (s.tx >= x0 - 6 && s.tx <= x1 + 6 && s.ty >= y0 - 6 && s.ty <= y1 + 6) { x0 = Math.min(x0, s.tx); x1 = Math.max(x1, s.tx); y0 = Math.min(y0, s.ty); y1 = Math.max(y1, s.ty); }
    const span = Math.max(14, x1 - x0 + 6, y1 - y0 + 6), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = Math.min(W, H) / span, ox = W / 2 - cx * k, oy = H / 2 - cy * k; geo.current = { x0: ox, y0: oy, k };
    g.fillStyle = '#10151c'; g.fillRect(0, 0, W, H);
    const tx0 = Math.max(0, Math.floor(cx - span / 2 - 1)), tx1 = Math.min(map.w - 1, Math.ceil(cx + span / 2 + 1)), ty0 = Math.max(0, Math.floor(cy - span / 2 - 1)), ty1 = Math.min(map.h - 1, Math.ceil(cy + span / 2 + 1));
    for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) { const i = y * map.w + x, col = map.sea[i] ? COL['sea']! : COL[map.covers[map.cover[i]!]!] ?? [90, 90, 90], lit = 0.75 + 0.5 * (map.height[i] ?? 0); g.fillStyle = map.river[i] && !map.sea[i] ? 'rgb(70,130,200)' : `rgb(${Math.min(255, col[0] * lit) | 0},${Math.min(255, col[1] * lit) | 0},${Math.min(255, col[2] * lit) | 0})`; g.fillRect(ox + x * k, oy + y * k, k + 0.6, k + 0.6); }
    g.font = '11px sans-serif'; for (const s of map.sites) { const X = ox + (s.tx + 0.5) * k, Y = oy + (s.ty + 0.5) * k; if (X < 0 || Y < 0 || X > W || Y > H) continue; g.fillStyle = s.id === here ? '#fff' : 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(X, Y, s.id === here ? 6 : 4, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 3; const nm = label(world.sites.find(q => q.id === s.id)?.name ?? ''); g.strokeText(nm, X + 8, Y - 8); g.fillText(nm, X + 8, Y - 8); }
    // The way itself, older to newer in colour, drawn only as far as the chosen moment.
    const upto = walk.points.filter(q => q.t <= t); g.lineJoin = 'round'; g.lineCap = 'round';
    for (let i = 1; i < upto.length; i++) { const a = upto[i - 1]!, b = upto[i]!, f = i / Math.max(1, upto.length - 1); g.strokeStyle = `hsl(${40 - 40 * f} 95% ${58 - 8 * f}%)`; g.lineWidth = Math.max(2, k * 0.55); g.globalAlpha = 0.5 + 0.5 * f; g.beginPath(); g.moveTo(ox + (a.x + 0.5) * k, oy + (a.y + 0.5) * k); g.lineTo(ox + (b.x + 0.5) * k, oy + (b.y + 0.5) * k); g.stroke(); }
    g.globalAlpha = 1;
    // What has been built here, by anyone, as of this moment: practices devised at a place and shelters raised. Those this person had a hand in are ringed.
    if (showWorks) { g.font = '10px sans-serif'; const tile = new Map(map.sites.map(s => [s.id, s])), slot = new Map<string, number>();
      const put = (site: string, label: string, mine: boolean, point?: { tx: number; ty: number }) => { const s = point ?? tile.get(site); if (!s) return; const n = slot.get(site) ?? 0; slot.set(site, n + 1); const X = ox + (s.tx + 0.5) * k + 9 + (n % 3) * 15, Y = oy + (s.ty + 0.5) * k + 9 + Math.floor(n / 3) * 15; g.fillStyle = '#d9c28a'; g.strokeStyle = mine ? '#fff' : '#000'; g.lineWidth = mine ? 2 : 1; g.fillRect(X - 8, Y - 7, 16, 14); g.strokeRect(X - 8, Y - 7, 16, 14); g.fillStyle = '#000'; g.textAlign = 'center'; g.fillText(label, X, Y + 3.5); g.textAlign = 'start'; };
      for (const [site, se] of Object.entries(world.eco?.sites ?? {})) for (const a of se.access) if (a.tick <= t) put(site, a.kind.slice(0, 2), a.by === person.id);
      for (const sh of Object.values(world.shelters?.at ?? {})) if (sh.since <= t) put(sh.id, 'H', sh.by.includes(person.id), sh); }
    for (const pl of walk.knots) { if (pl.k.t > t || !kinds.has(pl.k.kind)) continue; const X = ox + (pl.x + 0.5) * k, Y = oy + (pl.y + 0.5) * k; g.fillStyle = KIND[pl.k.kind].color; g.beginPath(); g.arc(X, Y, pick === pl.k.id ? 6 : pl.k.citable ? 3.6 : 2.4, 0, 7); g.fill(); g.strokeStyle = pick === pl.k.id ? '#fff' : 'rgba(0,0,0,.6)'; g.lineWidth = pick === pl.k.id ? 2 : 0.8; g.stroke(); }
    const now = upto[upto.length - 1]; if (now) { const X = ox + (now.x + 0.5) * k, Y = oy + (now.y + 0.5) * k; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, 7, 0, 7); g.fill(); g.stroke(); }
  }, [map, walk, t, kinds, pick, here, label, world, showWorks, person.id]);
  const onCanvas = (e: RMouse<HTMLCanvasElement>) => {
    const c = cv.current, G = geo.current; if (!c || !G || !walk) return; const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = '', bd = 14 * 14;
    for (const pl of walk.knots) { if (pl.k.t > t || !kinds.has(pl.k.kind)) continue; const d = (G.x0 + (pl.x + 0.5) * G.k - x) ** 2 + (G.y0 + (pl.y + 0.5) * G.k - y) ** 2; if (d < bd) { bd = d; best = pl.k.id; } }
    setPick(best);
  };
  const chosen = j.knots.find(k => k.id === pick);
  const cited = upTo.filter(k => k.citable).length;
  const toggle = (k: KnotKind) => setKinds(s => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });
  if (!j.path.length && !j.knots.length) return <p className="text-sm">No journey was recorded for {label(person.name)}: this world was grown before lives were logged.</p>;
  return <section aria-label="Journey" className="journey grid gap-3">
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <label className="flex min-w-0 flex-1 items-center gap-2">Moment <input type="range" min={0} max={j.ends} value={t} onChange={e => setT(Number(e.target.value))} className="min-w-0 flex-1" aria-label="Moment in this life" /> <span className="tabular-nums">{t}</span></label>
      <span>{upTo.length} knots · {cited} a telling can point to · at {label(siteBy.get(here)?.name ?? '')}</span>
    </div>
    <p className="text-xs" aria-label="Tastes">{(() => { const t = Object.entries(person.taste ?? {}).filter(([, v]) => v >= 0.1).sort((a, b) => b[1] - a[1]); return t.length ? `Has come to want ${t.map(([d, v]) => `${DIM_WORD[d as Dim] ?? d} (${Math.round(v * 100)})`).join(", ")}.` : "No strong tastes have formed."; })()} {(world.demands ?? []).filter(d => d.by === person.id).length ? `Sent others for it ${(world.demands ?? []).filter(d => d.by === person.id).length} times.` : ''} {(world.demands ?? []).filter(d => d.to === person.id).length ? `Was sent ${(world.demands ?? []).filter(d => d.to === person.id).length} times.` : ''}</p>
    <p className="text-xs" aria-label="Why they went">{(() => { const c = new Map<string, number>(); for (const x of j.path) if (x.why && x.t <= t) c.set(x.why, (c.get(x.why) ?? 0) + 1); return c.size ? `Went ${[...c].sort((a, b) => b[1] - a[1]).map(([w, n]) => `${WHY_TEXT[w as Why] ?? w} ×${n}`).join(', ')}.` : 'No reasons for journeys were recorded.'; })()} <button type="button" className="underline" onClick={() => setShowWorks(v => !v)} aria-pressed={showWorks}>{showWorks ? 'Hide' : 'Show'} what has been built (squares: fi fire, we well, ca carry, H shelter…; ringed = their hand)</button></p>
    <div className="flex flex-wrap gap-1 text-xs">{(Object.keys(KIND) as KnotKind[]).filter(k => j.knots.some(x => x.kind === k)).map(k => <button key={k} type="button" onClick={() => toggle(k)} aria-pressed={kinds.has(k)} className="rounded border px-2 py-0.5" style={{ borderColor: KIND[k].color, background: kinds.has(k) ? KIND[k].color : 'transparent', color: kinds.has(k) ? '#fff' : 'inherit' }}>{KIND[k].label} · {j.knots.filter(x => x.kind === k).length}</button>)}</div>
    {map ? <canvas ref={cv} onClick={onCanvas} className="w-full rounded border" style={{ aspectRatio: '1 / 1', maxHeight: 560, cursor: 'crosshair', touchAction: 'pan-y' }} aria-label="The way this person went over the ground, with the knots along it" role="img" /> : null}
    {!map && <svg viewBox={`${box.x0} ${box.y0} ${box.w} ${box.h}`} className="w-full rounded border" style={{ maxHeight: 420, touchAction: 'pan-y' }} role="img" aria-label="Where this person went and what they took in there">
      {sites.map(s => <g key={s.id}><circle cx={s.x} cy={s.y} r={s.id === here ? 7 : 4} fill={s.id === here ? '#222' : '#bbb'} opacity={0.8} /><text x={s.x + 9} y={s.y - 9} fontSize={11} fill="currentColor">{label(s.name)}</text></g>)}
      {walked.slice(1).map((x, i) => { const a = siteBy.get(walked[i]!.site), b = siteBy.get(x.site); if (!a || !b || a === b) return null; return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#222" strokeWidth={x.visit ? 1.2 : 2.2} strokeDasharray={x.visit ? '4 3' : undefined} opacity={0.35 + 0.6 * (i / Math.max(1, walked.length))} />; })}
      {placed.map(({ k, x, y }) => <circle key={k.id} cx={x} cy={y} r={pick === k.id ? 4.5 : k.citable ? 2.6 : 1.7} fill={KIND[k.kind].color} opacity={k.citable ? 0.95 : 0.55} stroke={pick === k.id ? '#000' : 'none'} onClick={() => setPick(k.id)} style={{ cursor: 'pointer' }}><title>{`${KIND[k.kind].label}: ${nameOfThing(k.ref)}`}</title></circle>)}
    </svg>}
    <div className="grid gap-3 md:grid-cols-2">
      <div aria-label="How their lens changed"><h4 className="font-bold">How they take the world in</h4>
        {lensAt ? <ul className="grid gap-1 text-sm">{LENS_FACETS.map(f => { const v = lensAt.v[f] ?? 0, d = v - (first?.v[f] ?? 0); return <li key={f} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-2"><span>{FACET_WORD[f]}</span><span className="h-2 rounded bg-black/10"><span className="block h-2 rounded bg-black/60" style={{ width: `${Math.round(v * 100)}%` }} /></span><span className="tabular-nums text-xs">{d === 0 ? '·' : `${d > 0 ? '+' : ''}${Math.round(d * 100)}`}</span></li>; })}</ul> : <p className="text-sm">No lens samples were taken.</p>}
        <svg viewBox="0 0 200 60" className="mt-2 w-full" role="img" aria-label="Lens over the life">{LENS_FACETS.map((f, fi) => <polyline key={f} fill="none" stroke={`hsl(${fi * 40} 55% 40%)`} strokeWidth={1} opacity={0.8} points={j.lens.map(s => `${(s.t / Math.max(1, j.ends)) * 200},${58 - (s.v[f] ?? 0) * 56}`).join(' ')} />)}<line x1={(t / Math.max(1, j.ends)) * 200} x2={(t / Math.max(1, j.ends)) * 200} y1={0} y2={60} stroke="#000" strokeWidth={0.6} /></svg>
      </div>
      <div aria-label="What they could point to"><h4 className="font-bold">{chosen ? 'This knot' : 'Most recent knots'}</h4>
        <ul className="grid gap-1 text-sm">{(chosen ? [chosen] : upTo.slice(-10).reverse()).map(k => <li key={k.id}><button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => setPick(pick === k.id ? '' : k.id)}><span style={{ color: KIND[k.kind].color }}>●</span> {k.t} · {label(siteBy.get(k.site)?.name ?? '')} · {k.text ? k.text : k.ref.startsWith('skill:') ? `devised ${k.ref.slice(6)}` : k.ref.startsWith('shelter:') ? `raised a ${k.ref.slice(8)} shelter` : `${KIND[k.kind].label} ${nameOfThing(k.ref)}`}{k.why ? `, there ${WHY_TEXT[k.why as Why] ?? k.why}${k.by ? ` by ${label(world.people.find(o => o.id === k.by)?.name ?? '')}` : ''}` : ''}{k.other ? ` with ${label(world.people.find(o => o.id === k.other)?.name ?? '')}` : ''}{k.citable ? '' : ' (no telling points to this yet)'}</button></li>)}</ul>
        {chosen && <button type="button" className="mt-1 text-xs underline" onClick={() => setPick('')}>Back to the list</button>}
      </div>
    </div>
  </section>;
}
