import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, ArrowLeft, ArrowRight, Leaf, Bug, GitBranch, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { NativeCivilization } from '@/lib/native-civilization';
import { nativeAccount } from '@/lib/native-civilization';
import { glossText } from '@/lib/native-gloss';
import { specimenAccounts, specimenAncestorIds, specimenAppearance, specimenForest, specimenNames, specimenRecords } from '@/lib/specimen-history';
import { WoodblockSpecimen } from './WoodblockSpecimen';

const PAGE_SIZE = 80;
export function NativeNaturalHistory({ world }: { world: NativeCivilization }) {
  const nodes = world.descent.radiation.nodes;
  const names = useMemo(() => specimenNames(world), [world]);
  const forest = useMemo(() => specimenForest(nodes), [nodes]);
  const [kind, setKind] = useState('all'), [query, setQuery] = useState('');
  const [extinct, setExtinct] = useState(false), [page, setPage] = useState(0);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState(''), [accountPage, setAccountPage] = useState(0);
  const name = (id: string) => names.get(id) ?? 'Unresolved ancestor';
  const g_ = (s: string) => glossText(s, world.glossProfile);
  const matching = useMemo(() => new Set(nodes.filter(n =>
    (kind === 'all' || (kind === 'other' ? !['harvester', 'ingestor'].includes(n.niche) : n.niche === kind)) &&
    (extinct || n.extinctAt === undefined) &&
    `${names.get(n.id)} ${n.id}`.toLowerCase().includes(query.toLowerCase())
  ).map(n => n.id)), [nodes, names, kind, extinct, query]);
  const included = useMemo(() => specimenAncestorIds(nodes, matching), [nodes, matching]);
  const rows = useMemo(() => {
    let hiddenAt = Infinity;
    return forest.rows.filter(r => {
      if (r.depth <= hiddenAt) hiddenAt = Infinity;
      if (r.depth > hiddenAt || !included.has(r.node.id)) return false;
      if (collapsed.has(r.node.id) && !query) hiddenAt = r.depth;
      return true;
    });
  }, [forest, included, collapsed, query]);
  const safePage = Math.min(page, Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1));
  const open = nodes.find(n => n.id === openId);
  const records = useMemo(() => specimenRecords(world, openId), [world, openId]);
  const accounts = useMemo(() => specimenAccounts(world, openId), [world, openId]);
  const select = (id: string) => { setOpenId(id); setAccountPage(0); };
  return <section aria-label="Natural history" className="mx-auto w-full max-w-6xl px-2 py-6 sm:px-6">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-5">
      <div><p className="label text-indigo">World {world.descent.seed} · {nodes.length.toLocaleString()} retained lineages</p><h2 className="mt-2 text-3xl sm:text-4xl">The living branches</h2></div>
      <p className="label">{nodes.filter(n => n.extinctAt === undefined).length} living · {nodes.filter(n => n.extinctAt !== undefined).length} extinct</p>
    </header>
    <div className="my-5 flex flex-wrap items-center justify-between gap-4">
      <div role="tablist" aria-label="Kinds of life" className="flex flex-wrap gap-1">
        {([['all', 'All life', GitBranch], ['harvester', 'Plants', Leaf], ['ingestor', 'Animals', Bug], ['other', 'Other life', GitBranch]] as const).map(([id, label, Icon]) => <Button key={id} role="tab" aria-selected={kind === id} variant={kind === id ? 'default' : 'ghost'} onClick={() => { setKind(id); setPage(0); }}><Icon size={15} />{label}</Button>)}
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={extinct} onChange={e => { setExtinct(e.target.checked); setPage(0); }} />Extinct lineages</label>
    </div>
    <label className="mb-6 flex max-w-md items-center gap-3 border-b border-ink pb-2"><Search size={17} className="shrink-0 text-indigo" /><input className="w-full min-w-0 bg-transparent outline-none" aria-label="Search plants and animals" placeholder="Find a local name…" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} /></label>
    <div className="flex items-center justify-between border-b border-ink/30 py-2"><span className="label">Descent</span><span className="label">Generation</span></div>
    {world.descent.origin.ancestor && <div className="border-b border-indigo/30 py-4"><h3 className="font-display text-lg">Common cellular ancestor · LECA</h3><p className="mt-1 break-all font-mono text-xs text-indigo">{world.descent.origin.ancestor.id}</p><p className="mt-2 text-sm">{world.descent.origin.ancestor.organization.compartments} retained compartments · {world.descent.origin.ancestor.genes?.length ?? 0} recorded genes</p></div>}
    <div role="tree" aria-label="Evolutionary tree">
      {rows.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE).map(({ node, depth, childCount }) => <div key={node.id} role="treeitem" aria-level={depth + 1} aria-expanded={childCount ? !collapsed.has(node.id) : undefined} className={`flex min-h-12 min-w-0 items-center border-b border-ink/10 ${matching.has(node.id) ? '' : 'opacity-55'}`}>
        <div className="flex shrink-0" aria-hidden="true">{Array.from({ length: Math.min(depth, 7) }, (_, i) => <span key={i} className="h-12 w-2 border-l border-indigo/20 sm:w-5" />)}</div>
        {childCount > 0 ? <Button variant="ghost" size="icon" className="size-7 shrink-0" aria-label={`${collapsed.has(node.id) ? 'Expand' : 'Collapse'} descendants of ${name(node.id)}`} onClick={() => { setCollapsed(prev => { const next = new Set(prev); if (next.has(node.id)) next.delete(node.id); else next.add(node.id); return next; }); setPage(0); }}>{collapsed.has(node.id) ? <ChevronRight size={14} /> : <ChevronDown size={14} />}</Button> : <span className="flex size-7 shrink-0 items-center justify-center text-indigo" aria-hidden="true">└</span>}
        <Button variant="link" className="h-auto min-w-0 flex-1 justify-start whitespace-normal px-2 py-3 text-left font-display text-base leading-snug" aria-label={`Inspect ${name(node.id)} · ${node.id}`} onClick={() => select(node.id)}>{name(node.id)}{node.extinctAt !== undefined && <span className="text-xs text-muted-foreground">†</span>}{node.parents.filter(id => names.has(id)).length > 1 && <GitBranch size={12} className="shrink-0" />}</Button>
        <span className="shrink-0 pl-2 font-mono text-xs text-indigo">{node.generation}</span>
      </div>)}
    </div>
    {!matching.size && <p className="py-12 text-muted-foreground">No lineages match this name.</p>}
    {rows.length > PAGE_SIZE && <nav aria-label="Tree pages" className="mt-5 flex items-center justify-between"><Button variant="ghost" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}><ArrowLeft size={16} />Earlier branches</Button><span className="label">{safePage + 1} / {Math.ceil(rows.length / PAGE_SIZE)}</span><Button variant="ghost" disabled={(safePage + 1) * PAGE_SIZE >= rows.length} onClick={() => setPage(safePage + 1)}>Later branches<ArrowRight size={16} /></Button></nav>}
    <Dialog open={!!open} onOpenChange={value => { if (!value) setOpenId(''); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto border-ink p-5 sm:p-8">
        {open && <>
          <p className="label pr-8 text-indigo">{open.extinctAt !== undefined ? `Ancestral form · extinct in generation ${open.extinctAt}` : 'Living form'} · generation {open.generation}</p>
          <DialogTitle className="pr-8 font-display text-3xl font-normal leading-tight">{name(open.id)}</DialogTitle>
          <DialogDescription className="font-mono text-xs">{open.id}</DialogDescription>
          <div className="grid min-w-0 gap-7 md:grid-cols-2">
            <figure className="flex min-w-0 flex-col items-center justify-start border-y border-ink/30 py-4"><WoodblockSpecimen key={open.id} world={world} node={open} nodes={nodes} name={name(open.id)} seed={world.descent.seed} /><figcaption className="label mt-3">Exterior form</figcaption></figure>
            <div className="min-w-0 space-y-6">
              <div><h3 className="label mb-2 text-indigo">At a glance</h3><p className="text-lg leading-relaxed">{specimenAppearance(open, nodes, world)}</p></div>
              {open.parents.some(id => names.has(id)) && <div><h3 className="label mb-1 text-indigo">Ancestry</h3><div className="flex flex-wrap gap-2">{open.parents.filter(id => names.has(id)).map(id => <Button key={id} variant="link" className="h-auto whitespace-normal px-0 text-left" onClick={() => select(id)}><GitBranch size={13} />{name(id)}</Button>)}</div></div>}
              {open.parents.includes(world.descent.origin.ancestor?.id??'') && <div><h3 className="label mb-1 text-indigo">Ancestry</h3><p>Common cellular ancestor · LECA</p><p className="break-all font-mono text-xs text-muted-foreground">{world.descent.origin.ancestor?.id}</p></div>}
              <div><h3 className="label mb-2 text-indigo">Retained evolutionary records</h3>{records.length ? records.map(r => <article key={r.id} className="mb-3 border-l border-indigo/40 pl-3"><p>{r.process}</p><p className="mt-1 text-sm text-muted-foreground">{r.reason}</p><p className="mt-1 break-all font-mono text-[10px] text-indigo">{r.id}</p></article>) : <p className="text-muted-foreground">No detailed record of this form survives.</p>}</div>
            </div>
          </div>
          <section className="min-w-0 border-t border-ink/30 pt-5" aria-label="World accounts of specimen"><h3 className="label mb-4 text-indigo">Held accounts · {accounts.length}</h3>
            {accounts.slice(accountPage * 6, accountPage * 6 + 6).map(({ person, story }) => <article key={`${person.id}:${story.id}`} className="mb-4 min-w-0"><h4 className="text-sm">{g_(person.name)} · {story.kind === 'received' ? 'received account' : 'witnessed contact'}</h4><p className="mt-1 break-words">{g_(nativeAccount(world, person, story)?.text ?? 'The contact survives, but its detailed account cannot be resolved.')}</p><p className="mt-1 break-all font-mono text-[10px] text-muted-foreground">{story.id} · {story.episodeId}</p></article>)}
            {!accounts.length && <p className="text-muted-foreground">No inhabitant holds a recorded account of this lineage.</p>}
            {accounts.length > 6 && <div className="flex items-center justify-between"><Button variant="ghost" size="icon" aria-label="Previous accounts" disabled={accountPage === 0} onClick={() => setAccountPage(p => p - 1)}><ArrowLeft size={16} /></Button><span className="label">{accountPage + 1} / {Math.ceil(accounts.length / 6)}</span><Button variant="ghost" size="icon" aria-label="Next accounts" disabled={(accountPage + 1) * 6 >= accounts.length} onClick={() => setAccountPage(p => p + 1)}><ArrowRight size={16} /></Button></div>}
          </section>
        </>}
      </DialogContent>
    </Dialog>
  </section>;
}