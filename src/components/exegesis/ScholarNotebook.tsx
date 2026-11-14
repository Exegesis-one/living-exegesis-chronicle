import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { NativeCivilization } from '@/lib/native-civilization';
import { detectAnomalies } from '@/lib/anomaly-archive';
import { siteGround } from '@/lib/caf/world-survey';
import type { AnomalyKind, UnforcedAnomaly } from '@/lib/world-thread-types';
import { contestedCauses, readingsOf } from '@/lib/contested-causes';
import { controversyMembers } from '@/lib/controversy-membership';
import { genealogyOf, memberIndex } from '@/lib/intellectual-genealogy';
import { ControversyNetworkView } from './ControversyNetworkView';
import { commentaryOf, type CommentaryKind } from '@/lib/commentary-record';

const MOVE: Record<CommentaryKind, string> = { receipt: 'Receipt', formation: 'Attribution', ritualization: 'Outlives its holder', contradiction: 'Contradiction', school_split: 'Schools divide', qualification: 'Qualification', normative_ruling: 'Ruling', preserved_dissent: 'Dissent kept', minority_revival: 'Revival' };

// Read-only folio over the anomaly archive: claim, contradicting receipt, ground, related cases, open questions.
// Nothing here concludes; every line points at an existing record.
const KIND: Record<AnomalyKind, string> = {
  YIELD_FAILURE: 'Cause present, work failed', AUTHORITY_BREAKDOWN: 'Teller honoured, work failed',
  BOUNDARY_TRANSGRESSION: 'Cause absent, work succeeded', GROUND_DIVERGENCE: 'Same work, other ground, other result',
};

export function ScholarNotebook({ world, nameOf, g_, onOpen }: { world: NativeCivilization; nameOf: (id: string) => string; g_: (t: string) => string; onOpen: (recordId: string, personId?: string) => void }) {
  const ground = useMemo(() => { try { return siteGround(world, world.descent.seed); } catch { return new Map(); } }, [world]);
  const all = useMemo(() => detectAnomalies(world, ground), [world, ground]);
  const [kind, setKind] = useState<AnomalyKind | ''>(''), [id, setId] = useState('');
  const [view, setView] = useState<'entries' | 'causes' | 'network'>('entries'), [causeId, setCauseId] = useState('');
  const causes = useMemo(() => contestedCauses(all, world.people), [all, world.people]);
  const memberIdx = useMemo(() => memberIndex(causes, world.people), [causes, world.people]);
  const list = all.filter(a => !kind || a.kind === kind);
  const a = all.find(x => x.id === id) ?? list[0];
  const site = (s: string) => world.sites.find(x => x.id === s)?.name ?? s;
  const epIndex = useMemo(() => new Map(world.episodes.map(x => [x.id, x])), [world.episodes]);
  const ep = (e?: string) => e ? epIndex.get(e) : undefined;
  const holder = a && world.people.find(p => p.id === a.holderId);
  const etio = holder?.etiologies?.find(x => x.id === a?.etiologyId);
  const formed = ep(etio?.grounds[0]);
  const receipt = ep(a?.contradiction.receiptId), counter = ep(a?.counterReceiptId);
  const sameClaim = a ? all.filter(x => x.etiologyId === a.etiologyId && x.id !== a.id) : [];
  const sameCause = a ? all.filter(x => x.expectation.causeId === a.expectation.causeId && x.holderId !== a.holderId) : [];
  const otherHolders = a ? world.people.filter(p => p.id !== a.holderId && p.etiologies?.some(x => x.practiceId === a.practiceKey && x.causeId !== a.expectation.causeId)) : [];
  const counts = (k: AnomalyKind) => all.filter(x => x.kind === k).length;
  const row = (x: UnforcedAnomaly) => <Button key={x.id} size="sm" variant={x.id === a?.id ? 'default' : 'ghost'} className="h-auto justify-start whitespace-normal text-left" onClick={() => setId(x.id)}>
    {g_(nameOf(x.holderId))} · {KIND[x.kind]} · tick {x.contradiction.tick}</Button>;

  return <div className="space-y-4">
    <h2>Scholar's Notebook · {all.length} contradictions</h2>
    <p className="text-sm text-muted-foreground">Each entry sets a belief a resident held against something that later happened to that same resident. The notebook records the tension; it does not settle it.</p>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant={view === 'entries' ? 'default' : 'outline'} onClick={() => setView('entries')}>Entries</Button>
      <Button size="sm" variant={view === 'causes' ? 'default' : 'outline'} onClick={() => setView('causes')}>Contested causes · {causes.length}</Button>
      <Button size="sm" variant={view === 'network' ? 'default' : 'outline'} onClick={() => setView('network')}>Network</Button>
    </div>
    {view === 'network' ? <ControversyNetworkView world={world} causes={causes} nameOf={nameOf} g_={g_} onOpen={onOpen} /> : view === 'causes' ? <ContestedFolio /> : <>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant={kind ? 'outline' : 'default'} onClick={() => setKind('')}>All · {all.length}</Button>
      {(Object.keys(KIND) as AnomalyKind[]).map(k => <Button key={k} size="sm" variant={kind === k ? 'default' : 'outline'} onClick={() => setKind(k)}>{KIND[k]} · {counts(k)}</Button>)}
    </div>
    {!a ? <p>No recorded belief has yet met a contradicting outcome.</p> : <div className="grid gap-4 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
      <div className="flex max-h-[32rem] flex-col gap-1 overflow-y-auto border-r border-border pr-2">{list.map(row)}</div>
      <article className="space-y-4">
        <section><h3>I. The claim</h3>
          <p><Button variant="link" className="h-auto p-0" onClick={() => onOpen(a.etiologyId, a.holderId)}>{g_(nameOf(a.holderId))}</Button> attributes the working of {g_(nameOf(a.practiceKey))} to {a.expectation.causeKind === 'teller' ? 'the one who taught it' : `the ${a.expectation.causeKind}`} {g_(nameOf(a.expectation.causeId))}.</p>
          {formed && <p className="text-sm text-muted-foreground">Formed at tick {formed.tick}, at {site(formed.visitSiteId ?? holder?.siteId ?? '')}, after a {formed.success ? 'successful' : 'failed'} working. <Button variant="link" className="h-auto p-0" onClick={() => onOpen(formed.id)}>[{formed.id}]</Button></p>}
        </section>
        <section><h3>II. The receipt</h3>
          <p>At tick {a.contradiction.tick}, at {site(a.contradiction.observedSiteId)}, the same resident's working {a.contradiction.success ? 'succeeded' : 'failed'}{receipt?.listener ? <> beside {g_(nameOf(receipt.listener))}</> : null}. <Button variant="link" className="h-auto p-0" onClick={() => onOpen(a.contradiction.receiptId)}>[{a.contradiction.receiptId}]</Button></p>
          {counter && <p className="text-sm">Set against an earlier {counter.success ? 'success' : 'failure'} at {site(counter.visitSiteId ?? holder?.siteId ?? '')}, tick {counter.tick}. <Button variant="link" className="h-auto p-0" onClick={() => onOpen(counter.id)}>[{counter.id}]</Button></p>}
        </section>
        <section><h3>III. The ground</h3>
          {a.groundSnapshot ? <p className="text-sm">Hardness {a.groundSnapshot.hardness.toFixed(2)} · porosity {a.groundSnapshot.porosity.toFixed(2)} · saturation {a.groundSnapshot.saturation.toFixed(2)} at {site(a.contradiction.observedSiteId)}.</p> : <p className="text-sm text-muted-foreground">No ground reading recorded for this place.</p>}
        </section>
        <section><h3>IV. Related entries</h3>
          <p className="text-sm">{sameClaim.length} more against this same belief; {sameCause.length} held by others about the same cause.</p>
          <div className="flex flex-col gap-1">{[...sameClaim, ...sameCause].slice(0, 6).map(row)}</div>
        </section>
        <section><h3>V. Open questions</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Why did {g_(nameOf(a.holderId))} form this belief{formed ? ` from a ${formed.success ? 'success' : 'failure'}` : ''}?</li>
            <li>{sameClaim.length ? `This belief has met ${sameClaim.length + 1} contradictions. Why is it still held?` : 'Is this contradiction unique, or simply the first recorded?'}</li>
            <li>{sameCause.length ? `Do the ${sameCause.length} other cases about ${g_(nameOf(a.expectation.causeId))} share a place?` : 'Are similar receipts recorded elsewhere?'}</li>
            <li>{otherHolders.length ? <>Does {otherHolders.slice(0, 3).map(p => g_(p.name)).join(', ')}, who credit{otherHolders.length === 1 ? 's' : ''} this work to something else, disagree for good reason?</> : 'Does anyone credit this work to something else?'}</li>
          </ul>
        </section>
      </article>
    </div>}
    </>}
  </div>;

  function ContestedFolio() {
    const c = causes.find(x => x.causeId === causeId) ?? causes[0];
    if (!c) return <p>No cause has yet been contradicted.</p>;
    const first = c.anomalies[0]!, formedEp = (() => { const h = world.people.find(p => p.id === first.holderId); return ep(h?.etiologies?.find(x => x.id === first.etiologyId)?.grounds[0]); })();
    const kinds = (Object.keys(c.kinds) as AnomalyKind[]).map(k => `${KIND[k]} ${c.kinds[k]}`).join(' · ');
    return <div className="grid gap-4 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
      <div className="flex max-h-[40rem] flex-col gap-1 overflow-y-auto border-r border-border pr-2">
        {causes.map(x => <Button key={x.causeId} size="sm" variant={x.causeId === c.causeId ? 'default' : 'ghost'} className="h-auto justify-start whitespace-normal text-left" onClick={() => setCauseId(x.causeId)}>
          {g_(nameOf(x.causeId))} · {x.anomalies.length} contradictions · {x.livingHolders.length} living</Button>)}
      </div>
      <article className="space-y-4">
        <header><h3>{g_(nameOf(c.causeId))}</h3>
          <p className="text-sm text-muted-foreground">{c.causeKind === 'teller' ? 'A teller' : `A ${c.causeKind}`} · {c.anomalies.length} contradictions · {c.livingHolders.length} of {c.holders.length} holders living · {c.sites.length} places · {kinds}</p></header>
        <div className="grid gap-4 border-y border-border py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
          <section className="text-sm"><h4 className="font-semibold">Ground notes</h4>
            {c.sites.map(s => { const g = ground.get(s); return <p key={s}>{site(s)}: {g ? `hardness ${g.hardness.toFixed(2)}, porosity ${g.porosity.toFixed(2)}, saturation ${g.saturation.toFixed(2)}` : 'no reading'}</p>; })}
          </section>
          <section><h4 className="font-semibold">Witness ledger</h4>
            <p><Button variant="link" className="h-auto p-0" onClick={() => onOpen(first.etiologyId, first.holderId)}>{g_(nameOf(first.holderId))}</Button> credits {g_(nameOf(first.practiceKey))} to {g_(nameOf(c.causeId))}{formedEp ? <>, from a {formedEp.success ? 'success' : 'failure'} at tick {formedEp.tick} <Button variant="link" className="h-auto p-0" onClick={() => onOpen(formedEp.id)}>[{formedEp.id}]</Button></> : null}.</p>
            <p>At tick {first.contradiction.tick}, at {site(first.contradiction.observedSiteId)}, the working {first.contradiction.success ? 'succeeded without it' : 'failed with it present'}. <Button variant="link" className="h-auto p-0" onClick={() => onOpen(first.contradiction.receiptId)}>[{first.contradiction.receiptId}]</Button></p>
          </section>
          <section className="text-sm"><h4 className="font-semibold">Counter-witnesses</h4>
            <p>Living defenders: {c.livingHolders.length ? c.livingHolders.map(h => g_(nameOf(h))).join(', ') : 'none'}</p>
            <div className="mt-2 flex max-h-56 flex-col gap-1 overflow-y-auto">{c.anomalies.slice(1).map(x => <Button key={x.id} size="sm" variant="ghost" className="h-auto justify-start whitespace-normal text-left" onClick={() => { setView('entries'); setKind(''); setId(x.id); }}>{g_(nameOf(x.holderId))} · tick {x.contradiction.tick} · {site(x.contradiction.observedSiteId)}</Button>)}</div>
          </section>
        </div>
        <section><h4 className="font-semibold">Readings the record supports</h4>
          <p className="text-sm text-muted-foreground">Each reading cites only what is above. None is a verdict.</p>
          <ul className="mt-2 space-y-1 text-sm">{readingsOf(c, s => ground.get(s)).map(r => <li key={r.stance} className={r.available ? '' : 'text-muted-foreground'}><strong>{r.stance}:</strong> {r.available ? r.observations.join('; ') : 'the record holds nothing for this reading yet'}</li>)}</ul>
        </section>
        <section><h4 className="font-semibold">Who holds which reading</h4>
          <p className="text-sm text-muted-foreground">Living people, placed only by what they themselves hold and what has happened to them.</p>
          {(() => { const ms = controversyMembers(c, world.people); if (!ms.length) return <p className="text-sm">No living person holds any reading of this work.</p>;
            return <div className="mt-2 grid gap-3 md:grid-cols-2">{(['Founder reading', 'Ground reading', 'Teller reading', 'Skeptical reading'] as const).map(st => { const g = ms.filter(m => m.stance === st); return <div key={st} className="border border-border p-2 text-sm"><h5 className="font-semibold">{st} · {g.length}</h5>
              {g.length ? <ul className="mt-1 space-y-2">{g.map(m => <li key={m.personId}>
                <Button variant="link" className="h-auto p-0" onClick={() => onOpen(m.citedIds[0]!, m.personId)}>{g_(nameOf(m.personId))}</Button>: {g_(m.reason)}{m.rivalCauseId ? <> ({g_(nameOf(m.rivalCauseId))})</> : null}.
                <div className="text-muted-foreground">{m.deadParentHolders.length ? <>Their dead parent {m.deadParentHolders.map(x => g_(nameOf(x))).join(', ')} held it. </> : m.parentIds.length ? <>Child of {m.parentIds.map(x => g_(nameOf(x))).join(', ')}. </> : 'A founder. '}
                  {m.teacherIds.length ? <>Learned the work from {m.teacherIds.map(x => g_(nameOf(x))).join(', ')}. </> : null}{m.practisesIt ? 'Still does the work.' : 'Holds it without doing it.'}
                  {(() => { const g = genealogyOf(m.personId, c, world.people, memberIdx); const nm = (ids: string[]) => ids.map(x => g_(nameOf(x))).join(', ');
                    return <span className="block">{g.turnedFrom ? <>Turned from their own reading: credits other work here to {g_(nameOf(g.turnedFrom.rivalCauseId))} <Button variant="link" className="h-auto p-0" onClick={() => onOpen(g.turnedFrom!.etiologyId)}>[{g.turnedFrom.etiologyId}]</Button>. </> : null}
                      {g.creditsTeachers.length ? <>Credits as teacher: {g.creditsTeachers.slice(0, 3).map(t => `${g_(nameOf(t.id))} (${t.count})`).join(', ')}. </> : null}
                      {g.creditedBy.length ? <>Credited as teacher by: {g.creditedBy.slice(0, 3).map(t => `${g_(nameOf(t.id))} (${t.count})`).join(', ')}. </> : null}
                      {g.childIds.length ? <>Parent of {nm(g.childIds)}. </> : null}
                      {g.stances.length > 1 ? <>Also stands in: {g.stances.filter(x => x.causeId !== c.causeId).map(x => `${g_(nameOf(x.causeId))} (${x.stance})`).join('; ')}.</> : null}</span>; })()}
                  {' '}{m.citedIds.slice(1, 3).map(r => <Button key={r} variant="link" className="h-auto p-0" onClick={() => onOpen(r)}>[{r}]</Button>)}</div></li>)}</ul> : <p className="mt-1 text-muted-foreground">No one.</p>}</div>; })}</div>; })()}
        </section>
        <section><h4 className="font-semibold">Commentary record</h4>
          <p className="text-sm text-muted-foreground">Each move as the records show it, oldest first. Nothing here is ever removed; later rulings are added beside the dissent they set aside.</p>
          <ol className="mt-2 space-y-1 border-l border-border pl-3 text-sm">{commentaryOf(c, world.people, id => ep(id)?.tick, nameOf).map(m => <li key={m.id}><span className="text-muted-foreground">Tick {m.tick} · {MOVE[m.kind]}:</span> {g_(m.gloss)} {m.citedEntryIds.slice(0, 1).map(r => <Button key={r} variant="link" className="h-auto p-0" onClick={() => onOpen(r)}>[{r}]</Button>)}</li>)}
            <li className="text-muted-foreground">No council has yet sat on this controversy.</li></ol>
        </section>
      </article>
    </div>;
  }
}
