// Interface transliteration for native signal units (e.g. sign "flat@space").
// Display only: saved forms keep their raw native units. Each unit's parts map to
// sounds by stable hash, so the same native form always reads the same way.
const C = ['k', 'l', 's', 't', 'm', 'n', 'r', 'v', 'd', 'h', 'b', 'z'];
const V = ['a', 'i', 'o', 'e', 'u', 'ai', 'ou'];
function h(s: string): number { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
export const isNativeUnit = (w: string) => /^[a-z]+@[a-z]+$/i.test(w);
export function unitSyllable(unit: string): string {
  const [shape, place] = unit.split('@');
  return (C[h('c:' + shape) % C.length] ?? '') + (V[h('v:' + place) % V.length] ?? '');
}
export function glossForm(units: readonly string[]): string {
  const w = units.map(unitSyllable).join('');
  return w.charAt(0).toUpperCase() + w.slice(1);
}
/** Replace every run of consecutive native units in text with one readable word. */
export function glossText(text: string): string {
  return text.replace(/(?:[a-z]+@[a-z]+)(?:[ |][a-z]+@[a-z]+)*/gi, run => glossForm(run.split(/[ |]/)));
}
