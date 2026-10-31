// One ordered persistence path for the world, imports and resident articles.
import { AMNESIAC_SAVE_KEY, type AmnesiacState } from './amnesiac';
import { compressBook, decodeBook, encodeBook } from './book-save';

export const BOOK_DB = 'exegesis-books';
export const BOOK_STORE = 'books';
export const BOOK_POINTER = 'EXEGESIS-IDB1:current';
let database: Promise<IDBDatabase> | undefined;
let writer: Worker | undefined;
let sequence = 0;
let writes = Promise.resolve();
let liveBook: AmnesiacState | undefined;
let wikiBook: AmnesiacState | undefined;
const jobs = new Map<number, { resolve: () => void; reject: (error: Error) => void }>();

function openDatabase() {
  if (!database) database = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(BOOK_DB, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(BOOK_STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { database = undefined; reject(request.error); };
  });
  return database;
}
async function readStored(): Promise<string | undefined> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(BOOK_STORE).objectStore(BOOK_STORE).get('current');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function writeStored(packed: string) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(BOOK_STORE, 'readwrite');
    transaction.objectStore(BOOK_STORE).put(packed, 'current');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  });
}
function backgroundSave(s: AmnesiacState): Promise<void> {
  if (typeof Worker === 'undefined') return writeStored(compressBook(s));
  if (!writer) {
    writer = new Worker(new URL('./save-worker.ts', import.meta.url), { type: 'module' });
    writer.onmessage = (e: MessageEvent<{ id: number; error?: string }>) => {
      const job = jobs.get(e.data.id); jobs.delete(e.data.id);
      if (e.data.error) job?.reject(new Error(e.data.error)); else job?.resolve();
    };
    writer.onerror = () => {
      for (const job of jobs.values()) job.reject(new Error('Book writer unavailable'));
      jobs.clear(); writer?.terminate(); writer = undefined;
    };
  }
  const id = ++sequence;
  // Send only changed manuscript leaves, not thousands of shared source sentences.
  const compact = compactSnapshot(s);
  return new Promise((resolve, reject) => {
    jobs.set(id, { resolve, reject });
    try { writer?.postMessage({ id, compact }); } catch (error) { jobs.delete(id); reject(error); }
  });
}
function compactSnapshot(s: AmnesiacState) {
  if (!s.world) return s;
  return { ...s, world: { ...s.world, communities: s.world.communities.map(g => {
    const { text, ...rest } = g;
    return !text ? rest : { ...rest, manuscript: {
      leaves: text.passages.flatMap((p, index) => p.transmissionLog.length || p.sacred || p.divergenceScore || !p.sourceAddress ? [{ index, passage: p }] : []),
      overallDivergence: text.overallDivergence, lastMutatedTick: text.lastMutatedTick,
      ...(text.readings ? { readings: text.readings } : {}),
    } };
  }) } };
}
export function saveLocalBook(s: AmnesiacState): Promise<void> {
  liveBook = s;
  const operation = writes.catch(() => {}).then(async () => {
    if (typeof indexedDB === 'undefined') { localStorage.setItem(AMNESIAC_SAVE_KEY, compressBook(s)); return; }
    try { await backgroundSave(s); }
    catch { await writeStored(encodeBook(s)); }
    // A pointer failure must not report a successful durable book as lost.
    try { localStorage.setItem(AMNESIAC_SAVE_KEY, BOOK_POINTER); } catch { /* IDB is authoritative */ }
  });
  writes = operation;
  return operation;
}
export async function loadLocalBook(): Promise<AmnesiacState | null> {
  await writes.catch(() => {});
  if (liveBook) return liveBook;
  let raw: string | null = null;
  try { raw = localStorage.getItem(AMNESIAC_SAVE_KEY); } catch { /* storage unavailable */ }
  // Old JSON and LZ saves migrate only after their replacement is durable.
  if (raw && raw !== BOOK_POINTER) {
    const book = decodeBook(raw);
    await saveLocalBook(book);
    return book;
  }
  if (typeof indexedDB === 'undefined') return null;
  const stored = await readStored();
  if (!stored) return null;
  liveBook = decodeBook(stored);
  return liveBook;
}
export function retainWikiBook(s: AmnesiacState) { wikiBook = s; return saveLocalBook(s); }
export async function loadWikiBook() {
  if (wikiBook) return wikiBook;
  // Preserve a legacy article snapshot when upgrading an already-open book.
  const raw = sessionStorage.getItem('exegesis.wiki.book');
  if (raw) { wikiBook = decodeBook(raw); await saveLocalBook(wikiBook); sessionStorage.removeItem('exegesis.wiki.book'); return wikiBook; }
  return loadLocalBook();
}