import type { TranslationDossier } from '@/lib/translation-dossier';
import { DIMENSION_LABEL } from '@/lib/translation-dossier';

/** Observational loss report: what plain English drops or adds. Never a definition. */
export function TranslationDossierPanel({ d }: { d: TranslationDossier }) {
  const pct = Math.round(d.strain * 100);
  return <section aria-label="Translation loss" className="mb-6 border border-ink/40 p-4">
    <p className="label text-vermilion">Excavation · what translation loses</p>
    <p className="mt-2 text-sm">Nearest plain English: <em>{d.gloss}</em></p>
    <div className="mt-2 flex items-center gap-2"><span className="label">Strain</span><div className="h-2 flex-1 bg-ink/10"><div className="h-2 bg-vermilion" style={{ width: `${pct}%` }} /></div><span className="label">{pct}%</span></div>
    {d.lost.length > 0 && <div className="mt-3"><p className="label text-indigo">Lost in English</p><ul className="mt-1 list-disc pl-5 text-sm">{d.lost.map(x => <li key={x}>{DIMENSION_LABEL[x]} — here it leans {d.native[x] < 0 ? 'toward the first' : 'toward the second'}</li>)}</ul></div>}
    {d.invented.length > 0 && <div className="mt-3"><p className="label text-indigo">Added by English</p><ul className="mt-1 list-disc pl-5 text-sm">{d.invented.map(x => <li key={x}>{DIMENSION_LABEL[x]}</li>)}</ul></div>}
    {!d.lost.length && !d.invented.length && <p className="mt-3 text-sm italic text-muted-foreground">The local sense differs in degree, not in kind; no single distinction is erased.</p>}
    {d.stories.length > 0 && <div className="mt-3"><p className="label text-indigo">Stories to read first</p>{d.stories.map(st => <div key={st.title} className="mt-2"><p className="text-sm font-semibold">{st.title}</p><p className="text-sm">{st.text}</p><p className="label text-muted-foreground">{st.provenance}</p></div>)}</div>}
  </section>;
}
