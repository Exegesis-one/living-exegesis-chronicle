import type { NativeCivilization } from './native-civilization';
import { migrateWorld, stamp } from './world-migrate';
// Separate IndexedDB namespace keeps legacy books intact and never runs their load-time repairs.
const DB = 'exegesis-native-civilization-v1';
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const q = indexedDB.open(DB, 1);
    q.onupgradeneeded = () => q.result.createObjectStore('world');
    q.onsuccess = () => resolve(q.result); q.onerror = () => reject(q.error);
  });
}
export async function loadNativeWorld(): Promise<NativeCivilization | null> {
  const db = await open();
  try { return await new Promise((resolve, reject) => { const q = db.transaction('world').objectStore('world').get('current'); q.onsuccess = () => resolve(q.result == null ? null : migrateWorld<NativeCivilization>(q.result)); q.onerror = () => reject(q.error); }); }
  finally { db.close(); }
}
export async function saveNativeWorld(w: NativeCivilization): Promise<void> {
  const db = await open();
  try { await new Promise<void>((resolve, reject) => { const t = db.transaction('world', 'readwrite'); t.objectStore('world').put(stamp(w), 'current'); t.oncomplete = () => resolve(); t.onerror = () => reject(t.error); t.onabort = () => reject(t.error); }); }
  finally { db.close(); }
}export async function clearNativeWorld(): Promise<void> {
  const db = await open();
  try { await new Promise<void>((resolve, reject) => { const t = db.transaction('world', 'readwrite'); t.objectStore('world').delete('current'); t.oncomplete = () => resolve(); t.onerror = () => reject(t.error); }); }
  finally { db.close(); }
}
