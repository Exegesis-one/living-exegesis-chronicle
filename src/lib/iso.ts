// The one view of the whole opening and the world after it: true isometric (yaw 45 degrees, pitch 35.26 degrees), so the bubbles of the opening and
// the ground they settle into are drawn in the same projection and the scene never changes view. Height (z) lifts a point straight up the screen.
const K = Math.sin(Math.atan(Math.SQRT1_2)), C = Math.cos(Math.atan(Math.SQRT1_2)), H = Math.SQRT1_2;
export const ISO_K = K;
/** World (x, y) on the ground and height z to screen coordinates. */
export const project = (x: number, y: number, z = 0) => ({ sx: (x - y) * H, sy: (x + y) * H * K - z * C });
/** The SVG matrix that lays the flat ground plane into the same view. */
export const ISO_MATRIX = `matrix(${H.toFixed(5)} ${(H * K).toFixed(5)} ${(-H).toFixed(5)} ${(H * K).toFixed(5)} 0 0)`;
/** For things that stand up from the ground (ridges, fronds, animals, people): drawn around their ground point (x, y) in screen proportions rather than laid flat. */
export const upright = (x: number, y: number) => `translate(${x.toFixed(2)} ${y.toFixed(2)}) matrix(${H.toFixed(5)} ${(-H).toFixed(5)} ${(H / K).toFixed(5)} ${(H / K).toFixed(5)} 0 0) translate(${(-x).toFixed(2)} ${(-y).toFixed(2)})`;

/**
 * The plane shift: mu = 0 is straight overhead (flat 2D, no height), mu = 1 is the true isometric view above.
 * Yaw turns 0 -> 45 degrees, the ground's depth foreshortens 1 -> K and height lifts 0 -> C, all on one parameter,
 * so the flat opening rises off the page into relief without a second renderer.
 */
export function viewAt(mu: number) {
  const m = Math.max(0, Math.min(1, mu)), e = m * m * (3 - 2 * m), phi = (Math.PI / 4) * e;
  const co = Math.cos(phi), si = Math.sin(phi), k = 1 + (K - 1) * e, lift = C * e;
  return {
    mu: e,
    project: (x: number, y: number, z = 0) => ({ sx: co * x - si * y, sy: (si * x + co * y) * k - z * lift }),
    matrix: `matrix(${co.toFixed(5)} ${(si * k).toFixed(5)} ${(-si).toFixed(5)} ${(co * k).toFixed(5)} 0 0)`,
    upright: (x: number, y: number) => `translate(${x.toFixed(2)} ${y.toFixed(2)}) matrix(${co.toFixed(5)} ${(-si).toFixed(5)} ${(si / k).toFixed(5)} ${(co / k).toFixed(5)} 0 0) translate(${(-x).toFixed(2)} ${(-y).toFixed(2)})`,
  };
}
