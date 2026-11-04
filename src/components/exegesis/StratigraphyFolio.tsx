import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { runVerificationBenchmark, keldMarginEnvironment } from '@/lib/verification-benchmark';
import { deriveHistoricity } from '@/lib/historicity';
import { DEPLOYMENT_MOVES, folioEntries, inscribe, type DeploymentMove, type FolioEntry, type FolioInscription } from '@/lib/stratigraphy-folio';
import type { Uncertainty, VerificationProtocol } from '@/lib/verification';

const REGIME_LABEL = { static_equilibrium: 'Static equilibrium', mixed: 'Mixed transition', fertile_palimpsest: 'Fertile palimpsest', opaque_ruin: 'Opaque ruin' } as const;
const CHANNELS = ['material', 'spatial', 'procedural', 'linguistic'] as const;
const pct = (n: number) => `${Math.round(n * 100)}%`;
const words = (s: string) => s.replace(/_/g, ' ');
type World = { id: string; label: string; year: number };
const WORLDS: World[] = [
  { id: 'keld', label: 'Keld-Margin, year 400', year: 400 },
  { id: 'historicity-v1:7', label: 'Generated world 7, year 1000', year: 1000 },
  { id: 'historicity-v1:31', label: 'Generated world 31, year 1000', year: 1000 },
];
const STEPS = ['Disagreement', 'Evidence', 'Inscription', 'Deployment'];

export function StratigraphyFolio() {
  const [worldId, setWorldId] = useState(WORLDS[0].id);
  const world = WORLDS.find(w => w.id === worldId)!;
  const { entries, profile } = useMemo(() => {
    const run = world.id === 'keld' ? runVerificationBenchmark('keld-margin', [world.year], keldMarginEnvironment) : runVerificationBenchmark(world.id, [world.year]);
    return { entries: folioEntries(run.state), profile: deriveHistoricity(run.state) };
  }, [world]);
  const [formId, setFormId] = useState<string>();
  const entry = entries.find(e => e.formId === formId);
  return <main className="mx-auto max-w-5xl space-y-6 p-6">
    <header className="space-y-2 border-b border-ink/30 pb-4">
      <Link to="/" className="label text-indigo">← EXEGESIS</Link>
      <h1 className="font-display text-4xl">Comparative Stratigraphy Folio</h1>
      <p className="text-sm text-muted-foreground">A laboratory reading desk. The surviving forms below come from the historical laboratory, not your saved book.</p>
      <div className="flex flex-wrap gap-2">{WORLDS.map(w => <Button key={w.id} size="sm" variant={w.id === worldId ? 'default' : 'outline'} onClick={() => { setWorldId(w.id); setFormId(undefined); }}>{w.label}</Button>)}</div>
      <dl className="grid grid-cols-2 gap-2 pt-2 text-xs sm:grid-cols-5">
        {([['Regime', REGIME_LABEL[profile.regime]], ['Trace depth', profile.traceDepth.toFixed(2)], ['Recoverability', pct(profile.scholarRecoverability)], ['Compression', profile.historicalCompression.toFixed(2)], ['Interpretive distance', pct(profile.interpretiveDistance)]] as const).map(([k, v]) => <div key={k}><dt className="label">{k}</dt><dd>{v}</dd></div>)}
      </dl>
    </header>
    {!entry ? <section aria-label="Surviving forms" className="space-y-2">
      <h2 className="font-display text-2xl">Surviving forms ({entries.length})</h2>
      {!entries.length && <p className="italic text-muted-foreground">Nothing survives here to read.</p>}
      <ul className="grid gap-2 sm:grid-cols-2">{entries.map(e => <li key={e.formId}><button type="button" onClick={() => setFormId(e.formId)} className="w-full border-l-2 border-vermilion p-2 text-left hover:bg-muted">
        <p className="font-display">A {e.claimKind} form, laid down in year {e.bornYear}</p>
        <p className="label text-indigo">{e.active ? 'Still in use' : 'No longer in use'} · living explanation {pct(e.explanationStrength)}</p>
      </button></li>)}</ul>
    </section> : <Investigation key={entry.formId} entry={entry} onBack={() => setFormId(undefined)} />}
  </main>;
}

function Investigation({ entry, onBack }: { entry: FolioEntry; onBack: () => void }) {
  const [step, setStep] = useState(0);
  const [lineage, setLineage] = useState<VerificationProtocol>();
  const [pressure, setPressure] = useState<Uncertainty>();
  const [reading, setReading] = useState<FolioInscription>();
  const [deployed, setDeployed] = useState<DeploymentMove>();
  return <section className="space-y-4" aria-label="Investigation">
    <div className="flex flex-wrap items-center gap-2"><Button size="sm" variant="ghost" onClick={onBack}>← All forms</Button>
      {STEPS.map((s, i) => <Button key={s} size="sm" variant={i === step ? 'default' : 'outline'} disabled={i === 3 && !reading} onClick={() => setStep(i)}>{i + 1}. {s}</Button>)}</div>

    {step === 0 && <article className="space-y-3">
      <h2 className="font-display text-2xl">What people say it is for</h2>
      {entry.livingExplanation.length ? <p>They say it settles questions of <strong>{entry.livingExplanation.map(words).join(', ')}</strong>.</p>
        : <p className="italic">No one can say what it is for any longer.</p>}
      <p className="text-sm">Living explanation: {pct(entry.explanationStrength)}. It is now used for a {entry.claimKind} claim.</p>
      <p className="text-sm">What can still be seen: {[...entry.geometry, ...entry.operations].map(words).join(', ') || 'too little to describe'}.</p>
      <Button onClick={() => setStep(1)}>Examine the surviving evidence →</Button>
    </article>}

    {step === 1 && <article className="space-y-3">
      <h2 className="font-display text-2xl">What survives, channel by channel</h2>
      <ul className="space-y-2">{CHANNELS.map(c => <li key={c} className="grid grid-cols-[7rem_1fr_3rem] items-center gap-2 text-sm">
        <span className="label">{c}</span><span className="h-2 bg-muted"><span className="block h-2 bg-indigo" style={{ width: pct(entry.evidence[c]) }} /></span><span>{pct(entry.evidence[c])}</span></li>)}</ul>
      <p className="text-sm text-muted-foreground">Stone and place usually outlast practice; practice outlasts words.</p>
      <Button onClick={() => setStep(2)}>Compare with known lineages →</Button>
    </article>}

    {step === 2 && <article className="space-y-4">
      <h2 className="font-display text-2xl">Your reading</h2>
      <p className="text-sm text-muted-foreground">Resemblance suggests a pathway; it does not prove descent. Choose what you think it was, then see how well the evidence backs you.</p>
      <fieldset className="space-y-1"><legend className="label">Resembles</legend>
        {entry.candidates.length ? entry.candidates.map(c => <label key={c.protocol} className="flex gap-2 text-sm"><input type="radio" name="lineage" checked={lineage === c.protocol} onChange={() => setLineage(c.protocol)} />{words(c.protocol)} — {pct(c.support)} resemblance ({c.channels.join(' & ')})</label>)
          : <p className="italic text-sm">Too little survives to compare.</p>}
      </fieldset>
      <fieldset className="space-y-1"><legend className="label">Problem it may have solved</legend>
        {entry.pressures.map(p => <label key={p.uncertainty} className="flex gap-2 text-sm"><input type="radio" name="pressure" checked={pressure === p.uncertainty} onChange={() => setPressure(p.uncertainty)} />{words(p.uncertainty)} — {pct(p.support)} of the resemblance</label>)}
      </fieldset>
      <Button disabled={!lineage || !pressure} onClick={() => { if (lineage && pressure) { setReading(inscribe(entry, lineage, pressure)); setDeployed(undefined); } }}>Inscribe reading</Button>
      {reading && <p role="status" className="border-l-2 border-indigo pl-3 text-sm">Inscribed: {words(reading.lineage)}, answering {words(reading.pressure)}. Evidence support {pct(reading.support)}. This is a reading, not a verdict. <button type="button" className="underline" onClick={() => setStep(3)}>Decide what to do with it →</button></p>}
    </article>}

    {step === 3 && reading && <article className="space-y-4">
      <h2 className="font-display text-2xl">What will you do with it?</h2>
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div><dt className="label">Evidence</dt><dd>{pct(reading.support)}</dd></div>
        <div><dt className="label">Shape that remains</dt><dd>{[...entry.geometry, ...entry.operations].slice(0, 3).map(words).join(', ') || 'little'}</dd></div>
        <div><dt className="label">Present need</dt><dd>{pct(entry.need)}</dd></div>
        <div><dt className="label">Keeper's standing</dt><dd className="italic">Not yet measured</dd></div>
      </dl>
      <div className="grid gap-2 sm:grid-cols-2">{DEPLOYMENT_MOVES.map(m => <button key={m.move} type="button" onClick={() => setDeployed(m.move)} className={`border p-3 text-left ${deployed === m.move ? 'border-vermilion' : 'border-ink/30'}`}><p className="font-display">{m.label}</p><p className="text-xs text-muted-foreground">{m.detail}</p></button>)}</div>
      {deployed && <p role="status" className="text-sm text-indigo">Recorded in your notebook: {DEPLOYMENT_MOVES.find(m => m.move === deployed)!.label.toLowerCase()}. How the keeper and community answer is not simulated yet, so nothing in this world changes.</p>}
    </article>}
  </section>;
}
