/// <reference lib="webworker" />
// Serializes, compresses and commits compact snapshots entirely off the UI thread.
import LZString from 'lz-string';

self.onmessage = async (e: MessageEvent<{ id: number; compact: unknown }>) => {
  const { id, compact } = e.data;
  try {
    const packed = `EXEGESIS-LZ1:${LZString.compressToUTF16(JSON.stringify(compact))}`;
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('exegesis-books', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('books');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction('books', 'readwrite');
        transaction.objectStore('books').put(packed, 'current');
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
        transaction.onerror = () => reject(transaction.error);
      });
    } finally { db.close(); }
    self.postMessage({ id });
  } catch { self.postMessage({ id, error: 'The book could not be saved.' }); }
};
