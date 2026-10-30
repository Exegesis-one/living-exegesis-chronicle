import { type ReactNode } from 'react';
import { characterName, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { epistemicTerms } from './compendium';
import { WikiLink } from '@/components/exegesis/WikiLink';

export type LinkKind = 'person' | 'place' | 'building' | 'community' | 'specimen' | 'concept' | 'item' | 'practice';
export interface LinkTarget { id: string; kind: LinkKind; label: string; note?: string }

/** Every named entity in the book that a text may mention, longest names first so "Anothwood Mill" beats "Anothwood". */
export function registryOf(s: AmnesiacState, observer?: CharacterCard): LinkTarget[] {
  const out: LinkTarget[] = [];
  s.characters.forEach((c, i) => { const n = characterName(c, i).replace(/^[^\p{L}]+/u, ''); if (!n.startsWith('Unknown')) out.push({ id: c.id, kind: 'person', label: n }); });
  s.places.forEach(p => p.name && out.push({ id: p.id, kind: 'place', label: p.name, note: 'charted place' }));
  (s.world?.buildings ?? []).forEach(b => b.name && out.push({ id: b.id, kind: 'building', label: b.name, note: 'building' }));
  (s.world?.communities ?? []).forEach(c => c.name && out.push({ id: c.id, kind: 'community', label: c.name, note: 'community' }));
  if (observer) for (const t of epistemicTerms(s, observer)) out.push({id:t.entityId,kind:t.kind,label:t.text});
  const seen = new Set<string>();
  return out.filter(t => t.label.length > 2 && !seen.has(t.label) && seen.add(t.label)).sort((a, b) => b.label.length - a.label.length);
}

const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Split text into plain runs, entity links and bracket citations. Pure, so tests can check it. */
export function tokenize(text: string, reg: LinkTarget[]): (string | LinkTarget | { cite: string })[] {
  if (!text) return [];
  const names = reg.map(t => esc(t.label));
  const re = new RegExp(`(\\[[^\\]]{1,24}\\])${names.length ? `|\\b(${names.join('|')})\\b` : ''}`, 'gu');
  const out: (string | LinkTarget | { cite: string })[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const index = m.index; if (index === undefined) continue;
    if (index > last) out.push(text.slice(last, index));
    const target = reg.find(t => t.label === m[2]);
    if (m[1]) out.push({cite:m[1]}); else if (target) out.push(target); else out.push(m[0]);
    last = index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function EntityLink({ t }: { t: LinkTarget }) {
  return <WikiLink term={{entityId:t.id,text:t.label}} />;
}

/** Render text with every recognised person, place, building, community and citation linked. */
export function Linked({ text, reg, onPerson }: { text: string; reg: LinkTarget[]; onPerson: (id: string) => void }): ReactNode {
  return <>{tokenize(text, reg).map((p, i) => typeof p === 'string' ? <span key={i}>{p}</span>
    : 'cite' in p ? <span key={i} className="label text-vermilion">{p.cite}</span>
    : <EntityLink key={i} t={p} />)}</>;
}
