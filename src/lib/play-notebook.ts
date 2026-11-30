/** The player's notebook is separate from the world's history. An entry is
 * created only from a statement actually shown or an object actually inspected. */
export interface PlayNote {
  id: string;
  kind: 'person' | 'object';
  subjectId: string;
  speakerId?: string;
  title: string;
  text: string;
  tick: number;
  sourceIds: string[];
}

/** Same observation at the same recorded tick is one entry, not a growing pile
 * of duplicates when a player asks the same thing again. */
export function rememberPlayNote(notes: readonly PlayNote[], note: PlayNote): PlayNote[] {
  if (!note.text.trim()) return [...notes];
  const at = notes.findIndex(n => n.id === note.id);
  if (at < 0) return [...notes, note];
  if (notes[at]?.text === note.text) return [...notes];
  return notes.map((n, i) => i === at ? note : n);
}

/** Tolerate the small notebook written by the first play-shell prototype, and
 * reject malformed or unobserved storage rather than presenting it as knowledge. */
export function parsePlayNotes(raw: string | null): PlayNote[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.flatMap((entry, index): PlayNote[] => {
      if (!entry || typeof entry !== 'object') return [];
      const old = entry as Record<string, unknown>;
      if (typeof old['id'] === 'string' && typeof old['who'] === 'string' && typeof old['line'] === 'string') {
        return [{ id: `legacy:${old['id']}`, kind: 'person', subjectId: old['id'], speakerId: old['id'], title: old['who'], text: old['line'], tick: 0, sourceIds: [] }];
      }
      if (typeof old['id'] !== 'string' || typeof old['text'] !== 'string' || !old['text'].trim() || typeof old['title'] !== 'string' || typeof old['subjectId'] !== 'string') return [];
      if (old['kind'] !== 'person' && old['kind'] !== 'object') return [];
      return [{
        id: old['id'], kind: old['kind'], subjectId: old['subjectId'], title: old['title'], text: old['text'],
        tick: typeof old['tick'] === 'number' && Number.isFinite(old['tick']) ? old['tick'] : 0,
        sourceIds: Array.isArray(old['sourceIds']) ? old['sourceIds'].filter((x): x is string => typeof x === 'string') : [],
        ...(typeof old['speakerId'] === 'string' ? { speakerId: old['speakerId'] } : {}),
      }];
    }).filter((note, index, all) => all.findIndex(n => n.id === note.id) === index || index === 0);
  } catch { return []; }
}

export const playNotebookKey = (seed: number) => `exegesis:notebook:${seed}`;
