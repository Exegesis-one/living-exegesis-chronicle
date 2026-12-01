import { chunkWorld, type Chunk } from './world-chunks';
// Fetch, decompress and parse a light play pack off the page. The page gets it back in ~150 KB pieces (world-chunks.ts), one short task each,
// so no single task on the page parses tens of MB. Decoding only: nothing is changed, so the result is the same object the page used to parse itself.
self.onmessage = async (e: MessageEvent<{ seed: number }>) => {
  try {
    if (typeof DecompressionStream === 'undefined') { self.postMessage({ type: 'none' }); return; }
    const r = await fetch(`/worlds/seed-${e.data.seed}.play`); if (!r.ok || !r.body) { self.postMessage({ type: 'none' }); return; }
    const total = Number(r.headers.get('content-length')) || 0; let got = 0, last = 0;
    const track = new TransformStream<Uint8Array, Uint8Array>({ transform(c, ctl) { got += c.length; if (total && got - last > total / 50) { last = got; self.postMessage({ type: 'progress', ratio: Math.min(1, got / total) }); } ctl.enqueue(c); } });
    const pack: unknown = JSON.parse(await new Response(r.body.pipeThrough(track).pipeThrough(new DecompressionStream('gzip') as unknown as TransformStream<Uint8Array, Uint8Array>)).text());
    self.postMessage({ type: 'begin' });
    let batch: Chunk[] = [], size = 0;
    for (const c of chunkWorld(pack)) { batch.push(c); size += (c.json?.length ?? 0) + 40; if (size > 60_000) { self.postMessage({ type: "chunks", chunks: batch }); batch = []; size = 0; } }
    if (batch.length) self.postMessage({ type: 'chunks', chunks: batch });
    self.postMessage({ type: 'done' });
  } catch { self.postMessage({ type: 'none' }); }
};
