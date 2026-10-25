import type { AmnesiacState, CharacterCard } from '@/lib/amnesiac';
import { readingProfile } from '@/lib/character-reading';
import { livingTales } from '@/lib/etiology';
import { METHOD_LABEL } from '@/lib/hermeneutics';

/** Read-only archaeological view: how this person came to hold what they hold. */
export function DerivationPanel({ s, c }: { s: AmnesiacState; c: CharacterCard }) {
  const p = readingProfile(s, c);
  const claim = p.currentClaim;
  if (!claim) return null;
  const adoptions = p.sessions.filter(x => x.adopted);
  const last = adoptions.at(-1);
  const ord = ['First', 'Second', 'Third', 'Fourth', 'Fifth'][adoptions.length - 1] ?? `${adoptions.length}th`;
  return (
    <section className="mt-4 border border-ink/30 p-3" aria-label="Derivation chain">
      <p className="label text-indigo">Current stance · {ord} position{last ? ` · adopted at ${last.age} after ${last.trigger.split(':')[0]}` : ''}</p>
      <p className="mt-1 text-lg italic">“{claim.proposition}”</p>
      <p className="label mt-1">Natural lens: {METHOD_LABEL[p.lensAffinity[0]!.method]} · resonance threshold {p.resonanceThreshold}</p>
      <ol className="mt-3 space-y-2 text-sm">
        <li className="border-l-2 border-ink pl-3"><p className="label">① Source{claim.ancestry[0]?.sourceAddress ? ` · ${claim.ancestry[0].sourceAddress.bookId}:${claim.ancestry[0].sourceAddress.page}:${claim.ancestry[0].sourceAddress.paragraph}:${claim.ancestry[0].sourceAddress.sentence}` : ''}</p>
          <details><summary className="cursor-pointer">{(claim.ancestry[0]?.sourceText ?? '').slice(0, 90)}…</summary><p className="mt-1">{claim.ancestry[0]?.sourceText}</p></details></li>
        {claim.ancestry.map((a, i) => <li key={i} className="border-l-2 border-indigo pl-3">
          <p className="label">{i + 2}. {METHOD_LABEL[a.lensMethod]} · through {a.lensSource} · year {a.tick}{a.mutated ? ' · [performed on community text — source form differs]' : ''}</p>
          <p>{a.outputProposition}</p></li>)}
        <li className="border-l-2 border-vermilion pl-3"><p className="label">Living claim · coherence {claim.coherenceScore} · depth {claim.depth}</p><p>{claim.proposition}</p></li>
      </ol>
      <details className="mt-3"><summary className="label cursor-pointer">Reading life ({p.sessions.length} sessions)</summary>
        <ul className="mt-2 space-y-1 text-sm">{p.sessions.map((x, i) => <li key={i}>Age {x.age}: {x.trigger} — read {x.textRead} {METHOD_LABEL[x.lensApplied].split(' ')[0]}ly; {x.adopted ? `adopted (resonance ${x.candidates.find(k => k.claim === x.adopted)?.resonance ?? '?'})` : 'nothing resonated'}.</li>)}</ul></details>
    </section>
  );
}

/** The community's origin tales and how they changed. */
export function TalesPanel({ s, communityId }: { s: AmnesiacState; communityId: string }) {
  const g = s.world?.communities.find(x => x.id === communityId);
  if (!g) return null;
  const tales = livingTales(s, g);
  if (!tales.length) return null;
  return (
    <section className="mt-4" aria-label="Origin tales">
      <p className="label text-indigo">Origin tales of {g.name}</p>
      {tales.map(t => <details key={t.id} className="mt-2 border-l-2 border-ink/30 pl-3 text-sm"><summary className="cursor-pointer">Why {t.phenomenon.what} {t.phenomenon.verb}</summary>
        <p className="mt-1 italic">{t.current}</p>
        <ul className="mt-1 space-y-1">{[...t.versions, ...t.rivals].map((v, i) => <li key={i} className={v.kind === 'schism' ? 'text-vermilion' : ''}><span className="label">year {v.year} · {v.kind}</span> {v.text} <span className="label">({v.cause})</span></li>)}</ul></details>)}
    </section>
  );
}
