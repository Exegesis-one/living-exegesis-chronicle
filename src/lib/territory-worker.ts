import { territoryOf, type CoarseIn } from './native-territory';
// Makes one territory off the page's main thread; the arrays travel back without copying.
self.onmessage = (e: MessageEvent<{ id: number; coarse: CoarseIn; seed: number; cx: number; cy: number; span: number; n: number }>) => {
  const { id, coarse, seed, cx, cy, span, n } = e.data, t = territoryOf(coarse, seed, cx, cy, { span, n });
  (self as unknown as Worker).postMessage({ id, t }, [t.height.buffer, t.sea.buffer, t.river.buffer, t.cliff.buffer, t.cover.buffer]);
};
