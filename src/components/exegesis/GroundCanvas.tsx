import { useEffect, useRef } from 'react';
import { renderIsometricFrustum, type PackedWorld } from '@/lib/polyhedral-tessellation';
import type { Pt } from '@/lib/unified-substrate';

/** The ground's prism walls on one canvas under the SVG: same cells, same projection, no per-frame SVG paths. */
export function GroundCanvas({ world, vb, proj, live, frame }: { world: PackedWorld; vb: [number, number, number, number]; proj: (x: number, y: number, z?: number) => { sx: number; sy: number }; live?: { xy: Float32Array; h: Float32Array; polys?: (Pt[] | undefined)[] } | undefined; frame: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return; const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr)); if (cv.width !== W) cv.width = W; if (cv.height !== H) cv.height = H;
    const ctx = cv.getContext('2d'); if (!ctx) return; const css = getComputedStyle(cv), v = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
    renderIsometricFrustum(ctx, world, proj, vb, { mineral: v('--wstructure', v('--paper-deep', 'gray')), solvent: v('--wflow', v('--indigo', 'blue')), biogenic: v('--wenergy', v('--vermilion', 'red')), edge: v('--ink', 'black') }, 1, 1, live);
  }, [world, vb[0], vb[1], vb[2], vb[3], live, frame, proj]);
  return <foreignObject x={vb[0]} y={vb[1]} width={vb[2]} height={vb[3]} pointerEvents="none"><canvas ref={ref} style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden /></foreignObject>;
}
