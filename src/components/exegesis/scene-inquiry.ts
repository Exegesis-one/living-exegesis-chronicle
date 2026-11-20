/** Scene instances may point to a retained referent, never manufacture one from a likeness. */
export function sceneReferent(seed: string, ids: readonly string[]): string {
  return ids.filter(id => seed === id || seed.startsWith(`${id}:`)).sort((a, b) => b.length - a.length)[0] ?? seed;
}
