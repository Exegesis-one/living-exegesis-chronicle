import type { AmnesiacState, CharacterCard } from './amnesiac';
import { personName } from './naming';
import { hash } from './library';
export const rawName = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value.replace(/^[^\p{L}]+/u, '').trim() ?? '';
const key = (name: string) => name.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, ' ').trim();
/** Vary the given name, retaining family names; the final bounded fallback guarantees uniqueness. */
export function uniquePersonName(proposed: string, id: string, text: string, occupied: Iterable<string>, dialectIndex = 0): string {
  const used = new Set([...occupied].map(key));
  const clean = proposed.replace(/^[^\p{L}]+/u, '').trim() || 'Unnamed';
  if (!used.has(key(clean))) return clean;
  const surname = clean.split(/\s+/).at(-1) ?? '';
  for (let i = 0; i < 64; i++) {
    const given = personName(text, (hash(`${id}:name:${i}`) >>> 0) % 100000, hash(`${id}#sex`) % 2 === 1, dialectIndex).name.split(/\s+/)[0] ?? 'Neighbour';
    const candidate = `${given} ${surname}`; if (!used.has(key(candidate))) return candidate;
  }
  let n = 2; while (used.has(key(`${clean} (${n})`))) n++;
  return `${clean} (${n})`;
}
/** Old records and citations survive; only the current name inscription is disambiguated. */
export function repairCharacterNames(s: AmnesiacState): AmnesiacState {
  const used = new Set<string>(), reserved = new Set(s.characters.map(rawName)); let changed = false;
  const characters = s.characters.map(c => {
    const name = rawName(c); if (!name || !used.has(key(name))) { used.add(key(name)); return c; }
    const last = c.entries.map(e => e.field).lastIndexOf('Name'); const entry = c.entries[last]; if (!entry) return c;
    const replacement = uniquePersonName(name, c.id, entry.citation.text, reserved);
    reserved.add(replacement); used.add(key(replacement)); changed = true;
    // Pin founder lineage before its present name changes. Existing parent edges stay intact.
    const kin = c.kin ?? { lineage: name.replace(/"[^"]*"\s*/g, '').split(/\s+/).at(-1) ?? 'Nobody', generation: 0, sex: hash(`${c.id}#sex`) % 2 ? 'f' as const : 'm' as const };
    return { ...c, kin, originalName: c.originalName ?? name, entries: c.entries.map((e, i) => i === last ? { ...e, value: replacement } : e) };
  });
  return changed ? { ...s, characters } : s;
}