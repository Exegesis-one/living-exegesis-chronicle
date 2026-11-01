import { codexCitation } from '@/lib/codex';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { residentChronicle } from '@/lib/resident-attention';
import { chronicleYear, type AmnesiacState, type JournalEntry, type CharacterCard } from '@/lib/amnesiac';
import { ledgerOf, type WorldEvent } from '@/lib/events';
import { settlementStory } from '@/lib/upbringing';
import { TextFolio } from './TextFolio';
import { legalSystem } from '@/lib/civic-learning';
import { residueOf, partitionsOf } from '@/lib/residue';
import { adoptedReplicators, renderReplicator } from '@/lib/replicators';

/** World history: the opening survey, then living-atlas events dated by active years. */
export function chronicleEntries(s: AmnesiacState) {
  const years = new Map<number, JournalEntry[]>();
  for (const j of s.journal) {
    const founding = j.tick === undefined && j.heading.startsWith('Charted');
    if (j.tick === undefined && !founding) continue;
    const y = j.tick === undefined ? 1 : chronicleYear(j.tick);
    years.set(y, [...(years.get(y) ?? []), j]);
  }
  return [...years.entries()].sort((a, b) => a[0] - b[0]);
}

const KIND_LABEL: Partial<Record<string, string>> = { marriage: 'A joining', birth: 'A birth', raid: 'A raid', crime: 'A crime', invention: 'A new craft', repurpose: 'A building changed', custom: 'A new custom', creed: 'A creed taken up' };

export function Chronicle({ s }: { s: AmnesiacState }) {
  const journal = new Map(chronicleEntries(s));
  const ledger = new Map<number, WorldEvent[]>();
  for (const e of ledgerOf(s)) if (e.kind !== 'founding') ledger.set(e.year, [...(ledger.get(e.year) ?? []), e]);
  const years = [...new Set([...journal.keys(), ...ledger.keys()])].sort((a, b) => a - b);
  const residue = new Map(residueOf(s).map(r => [r.communityId, r]));
  const partitions = partitionsOf(s);
  const placeName = (id: string) => s.world?.communities.find(c => c.id === id)?.name ?? 'another settlement';
  const towns = (s.world?.communities ?? []).map(g => ({ g, story: settlementStory(s, g.id) })).filter(x => x.story.people);
  return <article className="mx-auto max-w-2xl px-6 py-10">
    <p className="label text-center">The Chronicle</p>
    <h2 className="mt-1 text-center text-3xl">A history of the survey</h2>
    {!!s.residentNotebook?.records.length && <section className="mt-8" aria-label="Scholar’s collected testimony"><h3 className="border-b border-ink pb-1 font-display text-2xl">Collected accounts</h3><p className="label mt-2 text-vermilion">Uncorroborated testimony</p>{residentChronicle(s).map(({number,source})=><div key={source.id} className="mt-4 text-sm"><p>{source.name} reports: “{source.quote}” <Button asChild variant="link" className="h-auto px-1 text-vermilion"><Link to="/resident" search={{person:source.residentId,source:source.id}}>[{number}]</Link></Button></p></div>)}</section>}
    {!!towns.length && <section className="mt-8">
      <h3 className="border-b border-ink pb-1 font-display text-2xl">The people, together</h3>
      {towns.map(({ g, story }) => <div key={g.id} className="mt-4 text-sm">
        <p className="text-lg">{g.name}</p>
        <p>{story.people} souls{story.children ? `, ${story.children} of them children` : ''}, who have crossed paths some {story.total.toLocaleString()} times.</p>
        {!!story.friends.length && <p className="text-indigo">Fast friends: {story.friends.join('; ')}.</p>}
        {!!story.feuds.length && <p className="text-vermilion">Old feuds: {story.feuds.join('; ')}.</p>}
        {(() => { const law = legalSystem(s, g.id); return <div className="mt-2 border-l border-indigo pl-3"><p className="font-display">{law.stage === 'court' ? 'A standing court' : law.stage === 'hearings' ? 'Formal hearings' : law.stage === 'precedent' ? 'A law of precedents' : 'Household custom'} · {law.count} verdicts over {law.years} years</p>{law.rules.map(r => <p key={r} className="text-sm">{r}.</p>)}</div>; })()}
        {(() => { const r = residue.get(g.id); return r?.trapped ? <p className="mt-2 text-vermilion">The workshops' smoke and slag have soured the ground here; new-cut stock comes out brittle, so fine work waits on old, clean material{r.salvage ? <> — salvaged from {r.salvage.ruin.name}{r.salvage.contested ? <>, a ruin belonging to {placeName(r.salvage.ruin.communityId)}, who resent the taking</> : ''}</> : ', and none is left to salvage'}.</p> : null; })()}
        {partitions.filter(p => p.aggrieved === g.id).map(p => <p key={p.offenders} className="mt-1 text-vermilion">{p.custom} ({p.count} grievances).</p>)}
        <TextFolio s={s} community={g} />
        <details className="mt-3"><summary className="label cursor-pointer">Living cultural threads</summary>
          <p className="label mt-2">Received forms · not historical verdicts</p>
          {(() => {
            const carriers = g.residents.map(id => s.characters.find(c => c.id === id)).filter((c): c is CharacterCard => c !== undefined && c.diedAt === undefined);
            const nodes = [...new Map(carriers.flatMap(c => adoptedReplicators(s, c).map(n => [n.id, n] as const))).values()].sort((a, b) => b.salience - a.salience).slice(0, 8);
            return nodes.map(n => <div key={n.id} className="mt-3 border-l border-indigo/30 pl-3"><p>{renderReplicator(s, n)}</p><p className="label">Carried by {carriers.filter(c => (c.cultural?.positions[n.id]?.adoption ?? 0) > 0.1).map(c => c.entries.filter(e => e.field === 'Name').at(-1)?.value ?? c.id).join(', ')}{n.parentIds.length > 1 ? ` · ${n.parentIds.length} joined traces` : ''}</p></div>);
          })()}
        </details>
      </div>)}
    </section>}
    {!years.length && <p className="mt-8 text-center text-muted-foreground">Nothing has happened yet that the world remembers.</p>}
    {years.map(year => <section key={year} className="mt-10">
      <h3 className="border-b border-ink pb-1 font-display text-2xl">Year {year}</h3>
      {(ledger.get(year) ?? []).filter((e, i) => (i < 12 || e.textInteraction?.conflicts.length) && !e.id.startsWith('civic-ruling:')).map(e => <div key={e.id} className="mt-3 text-sm">
        <span className="label">{KIND_LABEL[e.kind] ?? 'Among the people'}</span> {e.text.replace(/^./, x => x.toUpperCase())}.
        {e.textInteraction && <div className="mt-1 border-l border-indigo/30 pl-3"><p className="label text-indigo">{e.textInteraction.degreeLabel} · {(e.textInteraction.score * 100).toFixed(1)}%</p>{e.textInteraction.conflicts.map(c => <p key={c.word} className="italic text-vermilion">⌁ False comprehension: “{c.word}” meant {c.meaningInA} to one household, {c.meaningInB} to the other.</p>)}{e.textInteraction.unstable && <p className="label mt-1 text-vermilion">Unstable ruling · the meanings were not reconciled</p>}</div>}
      </div>)}
      {!!ledger.get(year)?.some(e => e.id.startsWith('civic-ruling:')) && <details className="mt-4 text-sm"><summary className="label cursor-pointer">Arbiters’ proceedings · {ledger.get(year)?.filter(e => e.id.startsWith('civic-ruling:')).length} verdicts</summary>
        {ledger.get(year)?.filter(e => e.id.startsWith('civic-ruling:')).map(e => <details key={e.id} className="mt-3 border-l border-ink/30 pl-3"><summary className="cursor-pointer font-display">{e.text}.</summary><ol className="mt-2 space-y-1">{e.arbitration?.proceedings?.map((l, i) => <li key={i}>{s.characters.find(c => c.id === l.by)?.entries.find(x => x.field === 'Name')?.value ?? l.by}: “{l.text}”</li>)}</ol><p className="label mt-2">{codexCitation(s, e.citation, e.settlementId)} · source of interpretation</p>{e.arbitration?.exposed && <p className="text-vermilion">False testimony exposed.</p>}</details>)}
      </details>}
      {(journal.get(year) ?? []).map((j, i) => <div key={i} className="mt-5">
        <p className={/myth/i.test(j.heading) ? 'text-lg italic text-vermilion' : /dispute/i.test(j.heading) ? 'text-lg text-indigo' : 'text-lg'}>{j.heading}</p>
        <p className="mt-1 whitespace-pre-line text-sm">{j.text.split('\n\n')[0]}</p>
        {j.heading.startsWith('Council in session') && j.text.split('\n\n').filter(part => part.startsWith("Scholar's demarcation:")).map(part => <p key={part} className="mt-2 text-sm italic text-indigo">{part}</p>)}
        {j.citation && <p className="label mt-1">Citation: {codexCitation(s, j.citation)}</p>}
      </div>)}
    </section>)}
  </article>;
}
