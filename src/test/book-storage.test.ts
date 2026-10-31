import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AMNESIAC_SAVE_KEY, emptyAmnesiac } from '../lib/amnesiac';
import { compressBook, decodeBook } from '../lib/book-save';

beforeEach(() => {
  vi.resetModules(); localStorage.clear(); sessionStorage.clear();
  vi.stubGlobal('indexedDB', new IDBFactory()); vi.stubGlobal('Worker', undefined);
});
async function stored() {
  return new Promise<string>((resolve, reject) => {
    const r = indexedDB.open('exegesis-books', 1);
    r.onsuccess = () => {
      const read = r.result.transaction('books').objectStore('books').get('current');
      read.onsuccess = () => { resolve(read.result); r.result.close(); };
      read.onerror = () => reject(read.error);
    };
    r.onerror = () => reject(r.error);
  });
}
describe('durable local books', () => {
  it('migrates a legacy compressed book and reopens from the tiny pointer in a fresh session', async () => {
    const s = { ...emptyAmnesiac(), chapter: 7 };
    localStorage.setItem(AMNESIAC_SAVE_KEY, compressBook(s));
    const storage = await import('../lib/book-storage');
    expect((await storage.loadLocalBook())?.chapter).toBe(7);
    expect(localStorage.getItem(AMNESIAC_SAVE_KEY)).toBe(storage.BOOK_POINTER);
    expect(decodeBook(await stored()).chapter).toBe(7);
    vi.resetModules();
    expect((await (await import('../lib/book-storage')).loadLocalBook())?.chapter).toBe(7);
  });
  it('serializes concurrent saves so the latest chapter remains durable', async () => {
    const storage = await import('../lib/book-storage');
    await Promise.all([storage.saveLocalBook({ ...emptyAmnesiac(), chapter: 2 }), storage.saveLocalBook({ ...emptyAmnesiac(), chapter: 3 })]);
    expect(decodeBook(await stored()).chapter).toBe(3);
  });
  it('keeps large books out of localStorage and retains complete history', async () => {
    const storage = await import('../lib/book-storage');
    const text = 'preserved historical record '.repeat(200000);
    const s = { ...emptyAmnesiac(), journal: [{ chapter: 1, phase: 'development' as const, heading: 'Archive', text, citation: null }] };
    await storage.saveLocalBook(s);
    expect(localStorage.getItem(AMNESIAC_SAVE_KEY)?.length).toBeLessThan(40);
    expect(decodeBook(await stored()).journal[0]?.text).toBe(text);
  });
  it('does not replace a legacy book if migration cannot commit', async () => {
    const raw = compressBook(emptyAmnesiac()); localStorage.setItem(AMNESIAC_SAVE_KEY, raw);
    vi.stubGlobal('indexedDB', { open: () => { throw new Error('disk unavailable'); } });
    const storage = await import('../lib/book-storage');
    await expect(storage.loadLocalBook()).rejects.toThrow();
    expect(localStorage.getItem(AMNESIAC_SAVE_KEY)).toBe(raw);
  });
  it('uses the newest world snapshot rather than an earlier wiki snapshot', async () => {
    const storage = await import('../lib/book-storage');
    await storage.retainWikiBook({ ...emptyAmnesiac(), chapter: 4 });
    await storage.saveLocalBook({ ...emptyAmnesiac(), chapter: 5 });
    expect((await storage.loadWikiBook())?.chapter).toBe(5);
  });
});