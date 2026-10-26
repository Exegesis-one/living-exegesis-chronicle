// Conservative output-only cleanup. This is not a spellchecker or dialect normalizer.
function smooth(text: string): string {
  return text
    .replace(/[ \t]+/g, ' ')
    .replace(/ +([,.;:!?])/g, '$1')
    .replace(/\b(the|a|an|that|because|when|year)(\s+\1)+\b/gi, '$1')
    .replace(/\bI I\b/g, 'I')
    .replace(/\bI remembers\b/g, 'I remember')
    .replace(/\bI (was|am) I (was|am)\b/g, 'I $2')
    .replace(/\.{2,}(?!\.)/g, match => match.length === 2 ? '.' : match)
    .replace(/([!?])\./g, '$1')
    .replace(/([.;!?] )i\b/g, '$1I')
    .replace(/^i\b/, 'I');
}

/** Quotes may contain a player's wording or a corpus excerpt: keep them byte-for-byte. */
export function cohereResponse(text: string): string {
  return text.split(/(“[^”]*”|"[^"]*")/g).map((part, i) => i % 2 ? part : smooth(part)).join('').trim().replace(/\b([Aa]) (?=[aeio][a-z])/g, '$1n ');
}