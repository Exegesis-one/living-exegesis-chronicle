import { chronicleYear, type AmnesiacState, type JournalEntry } from '@/lib/amnesiac';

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

export function Chronicle({ s }: { s: AmnesiacState }) {
  const years = chronicleEntries(s);
  return <article className="mx-auto max-w-2xl px-6 py-10">
    <p className="label text-center">The Chronicle</p>
    <h2 className="mt-1 text-center text-3xl">A history of the survey</h2>
    {!years.length && <p className="mt-8 text-center text-muted-foreground">Nothing has happened yet that the world remembers.</p>}
    {years.map(([year, entries]) => <section key={year} className="mt-10">
      <h3 className="border-b border-ink pb-1 font-display text-2xl">Year {year}</h3>
      {entries.map((j, i) => <div key={i} className="mt-5">
        <p className={/myth/i.test(j.heading) ? 'text-lg italic text-vermilion' : /dispute/i.test(j.heading) ? 'text-lg text-indigo' : 'text-lg'}>{j.heading}</p>
        <p className="mt-1 whitespace-pre-line text-sm">{j.text.split('\n\n')[0]}</p>
        {j.citation && <p className="label mt-1">Citation: {j.citation.cite}</p>}
      </div>)}
    </section>)}
  </article>;
}
