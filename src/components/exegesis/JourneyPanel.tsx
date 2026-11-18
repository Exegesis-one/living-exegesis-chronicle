import { useMemo, useState } from 'react';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import { journeyOf, type KnotKind } from '@/lib/native-journey';
import { LENS_FACETS } from '@/lib/native-inner';
import { referentName } from '@/lib/native-musing';

const KIND: Record<KnotKind, { label: string; color: string }> = {
  sensed: { label: 'took in', color: '#6b8f71' }, contact: { label: 'spoke', color: '#3f6fa8' }, witnessed: { label: 'watched', color: '#8a6bb0' }, wound: { label: 'was hurt', color: '#b5483a' },
  warned: { label: 'was warned', color: '#c98b2b' }, recalled: { label: 'went back over', color: '#7a7a7a' }, deed: { label: 'did', color: '#2f8f8f' }, grievance: { label: 'held a grudge', color: '#8f2f5a' },
  craft: { label: 'worked', color: '#a07a3a' }, other: { label: 'other', color: '#999' } };
const FACET_WORD: Record<string, string> = { acuity: 'sharpness of sense', retention: 'what stays with them', dexterity: 'skill of hand', openness: 'openness to new things', security: 'feeling of safety', credulity: 'taking things on trust', skepticism: 'doubt of others', reflexivity: 'looking at themselves', anticipation: 'expecting what comes' };

/** One person's life laid out: where they went, what they first took in at each place, and how the way they take the world in changed. Everything shown was recorded as it happened. */
export function JourneyPanel({ world, person, label }: { world: NativeCivilization; person: NativePerson; label: (id: string) => string }) {
  const j = useMemo(() => journeyOf(world, person), [world, person]);
  const [t, setT] = useState(j.ends), [kinds, setKinds] = useState<Set<KnotKind>>(new Set(Object.keys(KIND) as KnotKind[])), [pick, setPick] = useState<string>('');
  const sites = world.sites, siteBy = new Map(sites.map(s => [s.id, s]));
  const box = useMemo(() => { const xs = sites.map(s => s.x), ys = sites.map(s => s.y), x0 = Math.min(...xs) - 50, y0 = Math.min(...ys) - 50; return { x0, y0, w: Math.max(...xs) + 50 - x0, h: Math.max(...ys) + 50 - y0 }; }, [sites]);
  const nameOfThing = (id: string) => id.startsWith('life:') ? referentName(world, person, id, true, () => 0.5) : label(id);
  const upTo = j.knots.filter(k => k.t <= t && kinds.has(k.kind));
  // Knots gather in a ring round their place, oldest innermost, so hundreds stay countable.
  const placed = useMemo(() => { const per = new Map<string, number>(); return upTo.map(k => { const n = per.get(k.site) ?? 0; per.set(k.site, n + 1); const s = siteBy.get(k.site); const ang = n * 2.399963, rad = 9 + 2.6 * Math.sqrt(n); return { k, x: (s?.x ?? 0) + Math.cos(ang) * rad, y: (s?.y ?? 0) + Math.sin(ang) * rad }; }); }, [upTo.length, kinds, t]);
  const walked = j.path.filter(x => x.t <= t), here = [...walked].reverse().find(x => !x.visit)?.site ?? person.siteId;
  const lensAt = (() => { let a = j.lens[0]; for (const s of j.lens) { if (s.t <= t) a = s; else break; } return a; })(), first = j.lens[0];
  const chosen = j.knots.find(k => k.id === pick);
  const cited = upTo.filter(k => k.citable).length;
  const toggle = (k: KnotKind) => setKinds(s => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });
  if (!j.path.length && !j.knots.length) return <p className="text-sm">No journey was recorded for {label(person.name)}: this world was grown before lives were logged.</p>;
  return <section aria-label="Journey" className="journey grid gap-3">
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <label className="flex min-w-0 flex-1 items-center gap-2">Moment <input type="range" min={0} max={j.ends} value={t} onChange={e => setT(Number(e.target.value))} className="min-w-0 flex-1" aria-label="Moment in this life" /> <span className="tabular-nums">{t}</span></label>
      <span>{upTo.length} knots · {cited} a telling can point to · at {label(siteBy.get(here)?.name ?? '')}</span>
    </div>
    <div className="flex flex-wrap gap-1 text-xs">{(Object.keys(KIND) as KnotKind[]).filter(k => j.knots.some(x => x.kind === k)).map(k => <button key={k} type="button" onClick={() => toggle(k)} aria-pressed={kinds.has(k)} className="rounded border px-2 py-0.5" style={{ borderColor: KIND[k].color, background: kinds.has(k) ? KIND[k].color : 'transparent', color: kinds.has(k) ? '#fff' : 'inherit' }}>{KIND[k].label} · {j.knots.filter(x => x.kind === k).length}</button>)}</div>
    <svg viewBox={`${box.x0} ${box.y0} ${box.w} ${box.h}`} className="w-full rounded border" style={{ maxHeight: 420, touchAction: 'pan-y' }} role="img" aria-label="Where this person went and what they took in there">
      {sites.map(s => <g key={s.id}><circle cx={s.x} cy={s.y} r={s.id === here ? 7 : 4} fill={s.id === here ? '#222' : '#bbb'} opacity={0.8} /><text x={s.x + 9} y={s.y - 9} fontSize={11} fill="currentColor">{label(s.name)}</text></g>)}
      {walked.slice(1).map((x, i) => { const a = siteBy.get(walked[i]!.site), b = siteBy.get(x.site); if (!a || !b || a === b) return null; return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#222" strokeWidth={x.visit ? 1.2 : 2.2} strokeDasharray={x.visit ? '4 3' : undefined} opacity={0.35 + 0.6 * (i / Math.max(1, walked.length))} />; })}
      {placed.map(({ k, x, y }) => <circle key={k.id} cx={x} cy={y} r={pick === k.id ? 4.5 : k.citable ? 2.6 : 1.7} fill={KIND[k.kind].color} opacity={k.citable ? 0.95 : 0.55} stroke={pick === k.id ? '#000' : 'none'} onClick={() => setPick(k.id)} style={{ cursor: 'pointer' }}><title>{`${KIND[k.kind].label}: ${nameOfThing(k.ref)}`}</title></circle>)}
    </svg>
    <div className="grid gap-3 md:grid-cols-2">
      <div aria-label="How their lens changed"><h4 className="font-bold">How they take the world in</h4>
        {lensAt ? <ul className="grid gap-1 text-sm">{LENS_FACETS.map(f => { const v = lensAt.v[f] ?? 0, d = v - (first?.v[f] ?? 0); return <li key={f} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-2"><span>{FACET_WORD[f]}</span><span className="h-2 rounded bg-black/10"><span className="block h-2 rounded bg-black/60" style={{ width: `${Math.round(v * 100)}%` }} /></span><span className="tabular-nums text-xs">{d === 0 ? '·' : `${d > 0 ? '+' : ''}${Math.round(d * 100)}`}</span></li>; })}</ul> : <p className="text-sm">No lens samples were taken.</p>}
        <svg viewBox="0 0 200 60" className="mt-2 w-full" role="img" aria-label="Lens over the life">{LENS_FACETS.map((f, fi) => <polyline key={f} fill="none" stroke={`hsl(${fi * 40} 55% 40%)`} strokeWidth={1} opacity={0.8} points={j.lens.map(s => `${(s.t / Math.max(1, j.ends)) * 200},${58 - (s.v[f] ?? 0) * 56}`).join(' ')} />)}<line x1={(t / Math.max(1, j.ends)) * 200} x2={(t / Math.max(1, j.ends)) * 200} y1={0} y2={60} stroke="#000" strokeWidth={0.6} /></svg>
      </div>
      <div aria-label="What they could point to"><h4 className="font-bold">{chosen ? 'This knot' : 'Most recent knots'}</h4>
        <ul className="grid gap-1 text-sm">{(chosen ? [chosen] : upTo.slice(-10).reverse()).map(k => <li key={k.id}><button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => setPick(pick === k.id ? '' : k.id)}><span style={{ color: KIND[k.kind].color }}>●</span> {k.t} · {label(siteBy.get(k.site)?.name ?? '')} · {KIND[k.kind].label} {nameOfThing(k.ref)}{k.other ? ` with ${label(world.people.find(o => o.id === k.other)?.name ?? '')}` : ''}{k.citable ? '' : ' (no telling points to this yet)'}</button></li>)}</ul>
        {chosen && <button type="button" className="mt-1 text-xs underline" onClick={() => setPick('')}>Back to the list</button>}
      </div>
    </div>
  </section>;
}
