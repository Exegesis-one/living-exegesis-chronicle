/** Isolated authored visual-language experiment; never reads or writes world state. */
export type WeirRegime = 'survey' | 'memory' | 'scholar';
export type MarkBudget = 6 | 10 | 16;
export type Point = readonly [number, number];
export type PlateMark = { id: number; ink: 'ink' | 'indigo' | 'vermilion'; points: Point[]; closed: boolean; width: number; opacity: number };
export const WEIR_REGIMES: WeirRegime[] = ['survey', 'memory', 'scholar'];
export const MARK_BUDGETS: MarkBudget[] = [6, 10, 16];
export const DIFFUSION_MS = 1900;
/** The overlap study controls the reading, not its vocabulary or geometry. */
export function studyRegime(regime: WeirRegime, overlapStudy: boolean): WeirRegime {
  return overlapStudy ? 'scholar' : regime;
}
const COUNT = 17;

function curve(a: Point, b: Point, bend = 0): Point[] {
  return Array.from({ length: COUNT }, (_, i) => {
    const t = i / (COUNT - 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * bend];
  });
}
function pool(x: number, y: number, rx: number, ry: number): Point[] {
  return Array.from({ length: COUNT }, (_, i) => {
    const t = (i / (COUNT - 1)) * Math.PI * 2;
    const ripple = 1 + .06 * Math.sin(t * 3);
    return [x + Math.cos(t) * rx * ripple, y + Math.sin(t) * ry * ripple];
  });
}
function bracket(x: number, y: number, w: number, h: number): Point[] {
  const corners: Point[] = [[x + w, y], [x, y], [x, y + h], [x + w, y + h]];
  return Array.from({ length: COUNT }, (_, i) => {
    const t = i / (COUNT - 1) * 3;
    const n = Math.min(2, Math.floor(t));
    const a = corners[n] ?? [x, y];
    const b = corners[n + 1] ?? a;
    return [a[0] + (b[0] - a[0]) * (t - n), a[1] + (b[1] - a[1]) * (t - n)];
  });
}

export function weirMarks(regime: WeirRegime, budget: MarkBudget): PlateMark[] {
  const memory = regime === 'memory';
  const scholar = regime === 'scholar';
  const specs: Array<[Point[], PlateMark['ink'], number, number, boolean?]> = [
    [memory ? curve([240, 226], [433, 277], -5) : curve([230, 245], [scholar ? 423 : 654, 245]), 'ink', 10, 1],
    [memory ? curve([470, 319], [676, 261], 6) : scholar ? curve([474, 245], [674, 245]) : curve([260, 279], [633, 279]), 'ink', 6, .9],
    [memory ? pool(461, 357, 114, 104) : scholar ? pool(387, 325, 109, 36) : pool(435, 323, 196, 37), 'indigo', 1, memory ? .7 : .27, true],
    [memory ? curve([371, 319], [537, 393], 78) : scholar ? curve([487, 318], [653, 333], -38) : curve([155, 329], [721, 329], 22), 'indigo', memory ? 5 : 3, .85],
    [memory ? curve([455, 209], [449, 418], 9) : scholar ? bracket(441, 210, 31, 87) : curve([701, 230], [701, 278]), 'vermilion', memory ? 7 : 4, 1],
    [memory ? curve([306, 398], [391, 432], 19) : scholar ? curve([468, 288], [593, 398], -26) : curve([701, 256], [725, 256]), scholar ? 'vermilion' : 'ink', 2, .8],
  ];
  // Secondary marks contextualize, never replace, the six relational anchors.
  for (let i = 6; i < 16; i++) {
    const row = i - 6;
    const water = row < 4;
    const x = water ? 162 + row * 21 : 252 + (row - 4) * 67;
    const y = water ? 355 + row * 16 : 266;
    const points = memory
      ? curve([x + 38, y + 26], [x + (water ? 234 : 48), y + (water ? 65 : -9)], water ? 45 : -5)
      : scholar
        ? curve([x, y + (water ? 25 : -57)], [x + (water ? 180 : 28), y + (water ? 31 : -57)], water ? -14 : 0)
        : curve([x, y], [x + (water ? 385 : 34), y], water ? 12 : 0);
    specs.push([points, water ? 'indigo' : 'ink', water ? 1.4 : 1.2, water ? .45 : .5]);
  }
  return specs.slice(0, budget).map(([points, ink, width, opacity, closed], id) => ({ id, points, ink, width, opacity, closed: closed ?? false }));
}

/** One fixed path per mark. Geometry migrates; no plates or assets crossfade. */
export function diffuseMarks(from: PlateMark[], to: PlateMark[], progress: number): PlateMark[] {
  const p = Math.max(0, Math.min(1, progress));
  if (p === 1) return to;
  if (p === 0) return from;
  const ease = p * p * (3 - 2 * p);
  return to.map(target => {
    const source = from.find(mark => mark.id === target.id) ?? { ...target, opacity: 0 };
    const phase = Math.max(0, Math.sin(Math.PI * p));
    return {
      ...target,
      width: source.width + (target.width - source.width) * ease,
      opacity: (source.opacity + (target.opacity - source.opacity) * ease) * (1 - .48 * phase),
      points: target.points.map((point, j) => {
        const start = source.points[j] ?? point;
        const drift = phase * (12 + target.id * 1.4);
        return [start[0] + (point[0] - start[0]) * ease + Math.sin(j * .61 + target.id * 2.1 + p * 3) * drift,
          start[1] + (point[1] - start[1]) * ease + Math.cos(j * .43 + target.id * 1.7 + p * 2) * drift];
      }),
    };
  });
}

export function markPath(mark: PlateMark): string {
  return mark.points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ') + (mark.closed ? ' Z' : '');
}