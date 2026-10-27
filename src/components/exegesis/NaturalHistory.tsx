import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { AmnesiacState } from '@/lib/amnesiac';
import { describe, naturalHistory, type Lineage, type Site } from '@/lib/species';
import { elevation, humidity, weatherAt } from '@/lib/hydrology';
import { SpecimenPlate } from './SpecimenPlate';

/** Every charted place and surveyed feature is ground where life can settle. */
export function sitesOf(s: AmnesiacState): Site[] {
  return [...s.places.map(p => ({ name: p.name, x: p.x, y: p.y, terrain: p.terrain })), ...(s.world?.infill ?? []).map(i => ({ name: i.name, x: i.x, y: i.y, terrain: i.terrain }))];
}
export function historyOf(s: AmnesiacState) {
  const sites = sitesOf(s), infill = s.world?.infill ?? [];
  const tended = (s.world?.communities ?? []).map(c => s.places.length + infill.findIndex(i => i.id === c.siteId)).filter(i => i >= s.places.length);
  return naturalHistory(sites, s.world?.ticks ?? 0, s.worldSeed ?? 0, tended);
}
export const weatherOf = (s: AmnesiacState) => weatherAt(s.world?.ticks ?? 0, s.worldSeed ?? 0, 0.5);

/** The encyclopedia of flora and fauna: woodblock plates, lineages and the speciation ledger. */
export function NaturalHistory({ s }: { s: AmnesiacState }) {
  const sites = useMemo(() => sitesOf(s), [s.places, s.world?.infill]);
  const h = useMemo(() => historyOf(s), [s.places, s.world?.infill, s.world?.communities, Math.floor((s.world?.ticks ?? 0) / 60), s.worldSeed]);
  const [kind, setKind] = useState<'all' | 'flora' | 'fauna'>('all');
  const [open, setOpen] = useState<Lineage | null>(null);
  const w = weatherOf(s);
  const shown = h.lineages.filter(l => kind === 'all' || l.kind === kind);
  const nameOf = (id: string) => h.lineages.find(l => l.id === id)?.name ?? 'a lost line';
  return <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
    <header className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
      <div><p className="label">Natural history · generation {h.generation}</p><h1 className="text-3xl">Herbarium & Bestiary</h1>
        <p className="label text-indigo">{w.line}</p></div>
      <div className="flex gap-1">{(['all', 'flora', 'fauna'] as const).map(k => <Button key={k} size="sm" variant={kind === k ? 'default' : 'ghost'} onClick={() => setKind(k)}>{k === 'all' ? 'All' : k === 'flora' ? 'Flora' : 'Fauna'}</Button>)}</div>
    </header>
    {open && (() => { const site = sites[open.siteIndex]; return <article className="panel grid gap-4 p-4 md:grid-cols-[auto_1fr]">
      <SpecimenPlate l={open} size={220} />
      <div className="space-y-2">
        <h2 className="text-2xl">{open.name}</h2><p className="font-display italic text-indigo">{open.binomial}</p>
        <p>{describe(open)}</p>
        <p className="text-sm">{open.generation ? `Arose in generation ${open.generation} at ${open.origin.split(',')[0]}: ${open.note}.` : `Founding stock, ${open.note}.`}{open.extinct ? ` Died out in generation ${open.extinct}.` : ''}</p>
        {open.parents.length > 0 && <p className="label">Parents: {open.parents.map(nameOf).join(' × ')}</p>}
        {site && <p className="label">Range: {site.name.split(',')[0]} · {site.terrain ?? 'plain'} · height {elevation(site, sites, s.worldSeed ?? 0).toFixed(2)} · damp {humidity(site, sites, s.worldSeed ?? 0).toFixed(2)}</p>}
        <p className="label">Tolerates cold {open.tolerance.cold.toFixed(2)} · salt {open.tolerance.salt.toFixed(2)} · drought {open.tolerance.drought.toFixed(2)}</p>
        <p className="label text-indigo">After {open.cite}</p>
        <Button size="sm" variant="ghost" onClick={() => setOpen(null)}>Close plate</Button>
      </div>
    </article>; })()}
    <section aria-label="Specimens" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {shown.map(l => <button key={l.id} onClick={() => setOpen(l)} className={`panel p-2 text-left ${l.extinct ? 'opacity-50' : ''}`}>
        <SpecimenPlate l={l} size={140} />
        <p className="mt-1 font-display leading-tight">{l.name}</p><p className="text-xs italic text-indigo">{l.binomial}</p>
        <p className="label">{l.extinct ? `extinct · gen ${l.extinct}` : `${sites[l.siteIndex]?.name.split(',')[0] ?? ''}${l.domestic ? ' · domestic' : ''}`}</p>
      </button>)}
    </section>
    <section aria-label="Speciation ledger"><h2 className="label mb-2">Speciation ledger</h2>
      {h.events.length ? <ol className="space-y-1 text-sm">{[...h.events].reverse().slice(0, 40).map((e, i) => <li key={i}><span className="label mr-2">gen {e.generation}</span>{e.text}</li>)}</ol>
        : <p className="text-muted-foreground">Only the founding stock grows yet. Let the world run and lineages will drift, cross and divide.</p>}
    </section>
  </main>;
}
