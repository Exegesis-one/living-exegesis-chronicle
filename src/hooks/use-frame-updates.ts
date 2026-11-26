import { useCallback, useEffect, useRef } from 'react';

/** Coalesces many state updates (e.g. one per pointer event) into one React update per animation frame,
 * so dragging redraws the scene at most once per frame instead of once per event. */
export function useFrameUpdates<T>(set: (fn: (v: T) => T) => void) {
  const queue = useRef<((v: T) => T)[]>([]), frame = useRef(0), setRef = useRef(set);
  setRef.current = set;
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return useCallback((fn: (v: T) => T) => {
    queue.current.push(fn);
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0; const q = queue.current; queue.current = [];
      setRef.current(v => q.reduce((acc, f) => f(acc), v));
    });
  }, []);
}

/** Runs only the latest call per animation frame (for hover readouts). */
export function useFrameLatest<A extends unknown[]>(run: (...a: A) => void) {
  const args = useRef<A | null>(null), frame = useRef(0), runRef = useRef(run);
  runRef.current = run;
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return useCallback((...a: A) => {
    args.current = a;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => { frame.current = 0; const x = args.current; args.current = null; if (x) runRef.current(...x); });
  }, []);
}
