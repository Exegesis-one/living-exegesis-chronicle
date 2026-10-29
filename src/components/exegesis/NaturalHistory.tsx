import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { AmnesiacState } from '@/lib/amnesiac';
import { ancestryOf, describe, YEARS_PER_GENERATION, type Lineage } from '@/lib/species';
import { elevation, humidity, weatherAt } from '@/lib/hydrology';
import { SpecimenPlate } from './SpecimenPlate';
import { codexCitation } from '@/lib/codex';

export { sitesOf, historyOf } from '@/lib/living-natural-history';
import { sitesOf, historyOf } from '@/lib/living-natural-history';

export const weatherOf = (s: AmnesiacState) => weatherAt(s.world?.ticks ?? 0, s.worldSeed ?? 0, 0.5);

/** The encyclopedia of flora and fauna: woodblock plates, lineages and the speciation ledger. */
export function NaturalHistory({ s }: { s: AmnesiacState }) {
  const sites = useMemo(() => sitesOf(s), [s.places, s.world?.infill]);
  const h = useMemo(() => historyOf(s), [s.places, s.world?.infill, s.world?.communities, Math.floor((s.world?.ticks ?? 0) / 60), s.worldSeed]);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | 'flora' | 'fauna'>('all');
  const [open, setOpen] = useState<Lineage | null>(null);
  const w = weatherOf(s);
  const shown = h.lineages.filter(l => l.extinct === undefined && (kind === 'all' || l.kind === kind) && `${l.name} ${l.analogue} ${l.value}`.toLowerCase().includes(query.toLowerCase()));
  const nameOf = (id: string) => h.lineages.find(l => l.id === id)?.name ?? 'a lost line';
  return <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
    <header className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
      <div><p className="label">Natural history · {h.years.toLocaleString()} years · generation {h.generation}</p><h1 className="text-3xl">Herbarium & Bestiary</h1>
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
        <details open><summary className="label cursor-pointer">Ancestral chain</summary><ol className="mt-2 max-h-80 space-y-1 overflow-y-auto text-sm">{ancestryOf(h, open.id).sort((a, b) => a.generation - b.generation).map(l => <li key={l.id}><Button size="sm" variant="ghost" className="h-auto whitespace-normal text-left" onClick={() => setOpen(l)}>{l.name} · year {l.generation * YEARS_PER_GENERATION}{l.extinct !== undefined ? ' · ancestral / extinct' : ''}</Button><p className="text-xs text-muted-foreground">{l.note}</p></li>)}</ol></details>
        {site && <p className="label">Range: {site.name.split(',')[0]} · {site.terrain ?? 'plain'} · height {elevation(site, sites, s.worldSeed ?? 0).toFixed(2)} · damp {humidity(site, sites, s.worldSeed ?? 0).toFixed(2)}</p>}
        <p className="label">Tolerates cold {open.tolerance.cold.toFixed(2)} · salt {open.tolerance.salt.toFixed(2)} · drought {open.tolerance.drought.toFixed(2)}</p>
        <p className="label text-indigo">After {codexCitation(s, open.cite)}</p>
        <Button size="sm" variant="ghost" onClick={() => setOpen(null)}>Close plate</Button>
      </div>
    </article>; })()}
    <input className="field max-w-md" aria-label="Search specimens" placeholder="Name, ancestral animal or use" value={query} onChange={e => setQuery(e.target.value)} />
    <section aria-label="Specimens" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {shown.map(l => <Button variant="outline" key={l.id} onClick={() => setOpen(l)} className={`panel h-auto min-w-0 flex-col items-start whitespace-normal p-2 text-left [&_svg]:size-[140px] ${l.extinct ? 'opacity-50' : ''}`}>
        <SpecimenPlate l={l} size={140} />
        <p className="mt-1 font-display leading-tight">{l.name}</p><p className="text-xs italic text-indigo">{l.binomial}</p>
        <p className="label">{l.extinct ? `extinct · gen ${l.extinct}` : `${sites[l.siteIndex]?.name.split(',')[0] ?? ''}${l.domestic ? ' · domestic' : ''}`}</p>
      </Button>)}
    </section>
    <section aria-label="Speciation ledger"><h2 className="label mb-2">Speciation ledger</h2>
      {h.events.length ? <ol className="space-y-1 text-sm">{[...h.events].reverse().slice(0, 40).map((e, i) => <li key={i}><span className="label mr-2">year {e.generation * YEARS_PER_GENERATION}</span>{e.text}</li>)}</ol>
        : <p className="text-muted-foreground">No episodes recorded.</p>}
    </section>
  </main>;
}
