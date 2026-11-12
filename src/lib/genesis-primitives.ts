// Engine posit: nine functional parts, not a catalogue of organisms or Earth materials.
// Geometry composes the same parts at different scales; it never creates historical evidence.
export type Primitive = 'template' | 'envelope' | 'tether' | 'catalyst' | 'compartment' | 'matrix' | 'axis' | 'module' | 'aperture';
export interface PrimitiveMark { id: string; kind: Primitive; x: number; y: number; size: number; angle: number; sourceId: string }
export interface Composition { id: string; parentIds: string[]; label: string; marks: PrimitiveMark[] }
export function composePrimitives(id: string, label: string, parentIds: string[], complexity: number, density: number, branching = false): Composition {
  const marks: PrimitiveMark[] = [];
  const add = (kind: Primitive, x: number, y: number, size: number, angle = 0) => marks.push({ id: `${id}:${marks.length}`, kind, x, y, size, angle, sourceId: id });
  add('envelope', 0, 0, 25 + density * 12);
  if (complexity >= 1) add('template', 0, 0, 12);
  if (complexity >= 2) { add('compartment', 0, 0, 19); add('catalyst', 7, -5, 6); }
  if (complexity >= 3) { add('axis', 0, 0, 38); add('aperture', 0, -28, 5); }
  for (let n = 0; n < Math.max(0, complexity - 3); n++) {
    const y = 24 - n * 13;
    add('module', 0, y, 12 + density * 4);
    add('tether', -18, y, branching ? 30 : 21, -35);
    add('tether', 18, y, branching ? 30 : 21, 35);
    if (branching) { add('compartment', -33, y - 12, 9); add('compartment', 33, y - 12, 9); }
  }
  if (complexity >= 6) add('matrix', 0, 0, 34);
  return { id, label, parentIds, marks };
}