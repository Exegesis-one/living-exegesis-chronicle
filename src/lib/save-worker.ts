/// <reference lib="webworker" />
// Compresses an already-encoded book off the main thread so autosaves never freeze play.
import LZString from 'lz-string';

self.onmessage = (e: MessageEvent<{ id: number; encoded: string }>) => {
  const { id, encoded } = e.data;
  (self as unknown as Worker).postMessage({ id, packed: `EXEGESIS-LZ1:${LZString.compressToUTF16(encoded)}` });
};
