import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { labReport } from '@/lib/caf/lab-report';
import { TELOS_POINTS } from '@/lib/caf/telos';
import { surveyWorlds } from '@/lib/caf/trial';

export const Route = createFileRoute('/caf-lab')({
  head: () => ({ meta: [{ title: 'CAF Lab — EXEGESIS' }, { name: 'description', content: 'Plot one world from the IAS up: substrate, biology, body, phonemes, words, and generated telos seeds.' }, { property: 'og:title', content: 'CAF Lab — EXEGESIS' }, { property: 'og:description', content: 'Inspect a seeded world’s substrate, biology and cultural possibilities without changing its history.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: CafLab,
});

function CafLab() {
  const [seed, setSeed] = useState(11);
  const [telos, setTelos] = useState<string>('');
  const [open, setOpen] = useState<Record<string, boolean>>({ native: true, whole: true });
  const sections = useMemo(() => { try { return { ok: labReport(seed, telos || undefined) } as const; } catch (e) { return { err: String(e) } as const; } }, [seed, telos]);
  const survey = useMemo(() => surveyWorlds(seed, 12), [seed]);
  const all = 'ok' in sections ? sections.ok.map(s => `=== ${s.title} ===\n${s.text}`).join('\n\n') : '';
  return (
    <main style={{ maxWidth: 1000, margin: '0 auto', padding: '16px', fontFamily: 'Georgia, serif' }}>
      <h1>CAF Lab</h1>
      <p>Everything here is run live from the world seed. Nothing is saved and nothing is changed. Copy the text and paste it to Claude.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', margin: '12px 0' }}>
        <label>World seed <input type="number" value={seed} onChange={e => setSeed(Math.max(0, Math.floor(Number(e.target.value) || 0)))} style={{ width: 110 }} /></label>
        <button onClick={() => setSeed(s => s + 1)}>Next</button><button onClick={() => setSeed(s => Math.max(0, s - 1))}>Previous</button>
        <label>End-state point <select value={telos} onChange={e => setTelos(e.target.value)}><option value="">(none)</option>{TELOS_POINTS.map(p => <option key={p.id} value={p.id}>{p.id}</option>)}</select></label>
        <button onClick={() => { void navigator.clipboard?.writeText(all); }}>Copy everything</button>
      </div>
      {'err' in sections && <pre style={{ color: 'crimson', whiteSpace: 'pre-wrap' }}>{sections.err}</pre>}
      {'ok' in sections && sections.ok.map(s => (
        <section key={s.id} style={{ borderTop: '1px solid #8883', padding: '8px 0' }}>
          <h2 style={{ cursor: 'pointer', fontSize: 18 }} onClick={() => setOpen(o => ({ ...o, [s.id]: !o[s.id] }))}>{open[s.id] ? '▾' : '▸'} {s.title}</h2>
          {open[s.id] && <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13, overflowX: 'auto' }}>{s.text}</pre>}
        </section>
      ))}
      <section style={{ borderTop: '1px solid #8883', padding: '8px 0' }}>
        <h2 style={{ fontSize: 18 }}>Nearby worlds</h2>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>{survey.join('\n')}</pre>
      </section>
    </main>
  );
}
