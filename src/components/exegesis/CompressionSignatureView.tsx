import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import type { ContestedCause } from '@/lib/contested-causes';
import { compressionSignature, type CompressionMeasure } from '@/lib/compression-signature';

export function CompressionSignatureView({ world, resident, causes, nameOf, g_, onOpen }: {
  world: NativeCivilization; resident: NativePerson; causes: ContestedCause[];
  nameOf: (id: string) => string; g_: (text: string) => string;
  onOpen: (recordId: string, personId?: string) => void;
}) {
  const signature = useMemo(() => compressionSignature(world, resident, causes), [world, resident, causes]);
  const [eventId, setEventId] = useState('');
  const [page, setPage] = useState(0);
  const selected = signature.events.find(e => e.eventId === eventId) ?? signature.events.at(-1);
  const pages = Math.max(1, Math.ceil(signature.events.length / 12));
  const safePage = Math.min(page, pages - 1);
  const source = (id: string) => <Button key={id} variant="link" className="h-auto max-w-full whitespace-normal break-all p-0 text-left" onClick={() => onOpen(id, resident.id)}>[{id}]</Button>;
  const measures = (rows: CompressionMeasure[]) => <ul className="space-y-2">{rows.map(row => <li key={row.label}>
    <span className="font-medium">{row.label}</span> · {row.count}/{row.denominator}{row.denominator > 0 ? ` (${Math.round(100 * row.count / row.denominator)}%)` : ' · no observations'}
    {row.sourceIds.length > 0 && <details className="text-muted-foreground"><summary className="cursor-pointer">Cited records · {row.sourceIds.length}</summary><div className="flex max-h-40 flex-wrap gap-x-2 overflow-y-auto">{row.sourceIds.map(source)}</div></details>}
  </li>)}</ul>;
  return <div className="mt-5 space-y-4 border-t border-border pt-4 text-sm">
    <header><h4 className="font-semibold">Compression signature · {g_(resident.name)}</h4>
      <p className="text-muted-foreground">Recorded interpretations, not a verdict on this person.</p></header>
    <p>{signature.events.length} accessible events · {signature.storyCounts.witnessed} witnessed stories · {signature.storyCounts.received} received stories · {signature.storyCounts.lostReason} stories without their reason</p>
    <p>{signature.contradictions} archived contradictions · {signature.groundDivergences} on divergent ground</p>
    <div className="grid gap-5 md:grid-cols-2">
      <section><h5 className="mb-2 font-semibold">Causal attributions held</h5>{measures(signature.attribution)}</section>
      <section><h5 className="mb-2 font-semibold">Contradiction configurations</h5>{measures(signature.strategies)}</section>
    </div>
    <details><summary className="cursor-pointer font-semibold">Recorded readings of people</summary><div className="mt-2">{measures(signature.positCounts)}</div></details>
    <section><h5 className="font-semibold">Present disposition · aggregate only</h5>
      <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">{Object.entries(signature.disposition).map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd>{value === undefined ? 'unrecorded' : value.toFixed(3)}</dd></div>)}</dl>
    </section>
    <section><h5 className="font-semibold">Biographical traces</h5>
      {signature.traces.length ? <ol className="mt-2 max-h-64 space-y-2 overflow-y-auto border-l border-border pl-3">{signature.traces.map(t => <li key={t.id}>
        <span className="text-muted-foreground">Tick {t.tick}</span> · {t.kind} · {t.subjectIds.map(id => g_(nameOf(id))).join(', ')}
        <div className="flex flex-wrap gap-x-2">{t.sourceIds.map(source)}</div>
      </li>)}</ol> : <p className="text-muted-foreground">No dated loss or contradiction trace is available.</p>}
    </section>
    <section><h5 className="font-semibold">Shared event → personal reading</h5>
      <div className="mt-2 grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} aria-label="Previous events">←</Button><span>{safePage + 1}/{pages}</span><Button size="sm" variant="outline" disabled={safePage + 1 >= pages} onClick={() => setPage(safePage + 1)} aria-label="Next events">→</Button></div>
          <div className="flex flex-col gap-1">{signature.events.slice(safePage * 12, (safePage + 1) * 12).map(e => <Button key={e.eventId} variant={e.eventId === selected?.eventId ? 'secondary' : 'ghost'} className="h-auto justify-start whitespace-normal text-left" onClick={() => setEventId(e.eventId)}>Tick {e.tick} · {e.access} · {g_(nameOf(e.referent))}</Button>)}</div>
        </div>
        {selected ? <article className="min-w-0 space-y-2 border-l border-border pl-3">
          <p><strong>Tick {selected.tick} · {selected.access}</strong> · {g_(nameOf(selected.referent))} {source(selected.eventId)}</p>
          <p>Reason: {selected.explanation}{selected.fromIds.length ? ` · received from ${selected.fromIds.map(id => g_(nameOf(id))).join(', ')}` : ''}</p>
          <div className="flex flex-wrap gap-x-2">{selected.storyIds.map(source)}</div>
          <ul className="space-y-2">{selected.interpretations.map(x => <li key={x.recordId}><strong>{g_(nameOf(x.subjectId))}</strong>: {x.reading} {source(x.recordId)}<div className="flex flex-wrap gap-x-2">{x.sourceIds.map(source)}</div></li>)}</ul>
          <ul className="space-y-1 text-muted-foreground">{selected.limits.map(limit => <li key={limit}>{limit}</li>)}</ul>
        </article> : <p className="text-muted-foreground">No accessible event is recorded.</p>}
      </div>
    </section>
    <section><h5 className="font-semibold">Unresolved biography</h5><ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">{signature.gaps.map(gap => <li key={gap}>{gap}</li>)}</ul></section>
  </div>;
}