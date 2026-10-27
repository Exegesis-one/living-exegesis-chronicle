// Presentation of derived readings only: the corpus and its citation coordinates stay untouched.
export function readingExcerpt(text: string): string {
  // Re-reading a reading follows its subject, rather than nesting the previous rhetorical frame.
  const subject = text.match(/“([^”]+)”/)?.[1] ?? text;
  const clean = subject.replace(/\[(?:\d+|Footnote[^\]]*)\]/gi, '').replace(/\s+/g, ' ').trim();
  const sentences = clean.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [];
  const complete = sentences.map(s => s.trim()).find(s => s.length >= 15 && s.length <= 360 && /[.!?]$/.test(s));
  if (complete) return complete;
  if (clean.length <= 360) return clean;
  // Mark a long excerpt honestly; never pretend a cut-off clause is a complete proposition.
  return `${clean.slice(0, 340).replace(/\s+\S*$/, '')}…`;
}

export function readingPair(proposition: string, lens: string) {
  return { subject: `“${readingExcerpt(proposition)}”`, comparison: `“${readingExcerpt(lens)}”` };
}