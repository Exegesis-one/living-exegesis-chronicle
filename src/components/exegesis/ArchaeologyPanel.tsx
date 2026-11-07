import { ARCHETYPE_LABEL, type ArchaeologicalSample, type CommunityStratigraphy } from '@/lib/cultural-archaeology';

const STAGE: Record<string, string> = { institution: 'Office', observer: 'Watcher', myth: 'Figure', ritual: 'Rite', idiom: 'Nickname', question: 'Originating question' };

function Sample({ x, focus }: { x: ArchaeologicalSample; focus?: boolean }) {
  return <div className={`mt-3 border-l-2 pl-3 ${focus ? 'border-vermilion' : 'border-ink/30'}`}>
    <p className="label text-indigo">{ARCHETYPE_LABEL[x.archetype]} · hurt {Math.round(x.trauma * 100)}% · watched for {Math.round(x.attention * 100)}%</p>
    <ol className="mt-1 space-y-1">{x.strata.map((n, i) => <li key={i} className="text-sm"><span className="label mr-2 text-muted-foreground">{STAGE[n.stage] ?? n.stage}</span>{n.stage === 'question' ? <em>“{n.label}”</em> : <strong>{n.label}</strong>}</li>)}</ol>
    {x.anchors.length > 0 && <div className="mt-2"><p className="label text-vermilion">Buried in the record</p><ul className="mt-1 list-disc pl-5 text-sm">{x.anchors.slice(0, 8).map(a => <li key={a.id}>Year {a.year}: {a.text}</li>)}</ul>{x.anchors.length > 8 && <p className="label mt-1 text-muted-foreground">and {x.anchors.length - 8} more like these</p>}</div>}
  </div>;
}

/** Core sample from surviving forms down to the question and recorded events beneath them. */
export function ArchaeologyPanel({ st, focus }: { st: CommunityStratigraphy; focus?: ArchaeologicalSample | undefined }) {
  if (!st.samples.length && !st.dissolved.length) return null;
  const rest = st.samples.filter(x => x.seedId !== focus?.seedId);
  return <section aria-label="Cultural stratigraphy" className="mb-6 border border-ink/40 p-4">
    <p className="label text-vermilion">Excavation · what suffering left behind</p>
    {focus && <Sample x={focus} focus />}
    {rest.length > 0 && <details open={!focus} className="mt-3"><summary className="label cursor-pointer">{focus ? 'Other fossils in this community' : 'Fossils in this community'} ({rest.length})</summary>{rest.map(x => <Sample key={x.seedId} x={x} />)}</details>}
    {st.dissolved.length > 0 && <p className="mt-3 text-sm italic text-muted-foreground">Absorbed without trace: {st.dissolved.map(d => `“${d.question}” (${d.count})`).join('; ')}.</p>}
  </section>;
}
