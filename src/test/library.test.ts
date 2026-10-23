import { describe, expect, it } from "vitest";
import { drawPassage, getBook, getSentence, passageForMotif, motifs, TOTAL_BOOKS } from "@/lib/library";

describe("library engine", () => {
  it("contains five credited public-domain books", () => {
    expect(TOTAL_BOOKS).toBe(5);
    expect(getBook(0).title).toBe('Hydriotaphia');
    expect(getBook(2).author).toBe('Herman Melville');
  });
  it("same seed yields the same book, page, paragraph and sentence", () => {
    expect(drawPassage(42)).toEqual(drawPassage(42));
  });
  it("books are deterministic by id", () => expect(getBook(1234)).toEqual(getBook(1234)));
  it('resolves a drawn citation to the identical stored sentence', () => {
    const p = drawPassage(72);
    expect(getSentence(p.book, p.page, p.paragraph, p.sentence)).toBe(p.text);
    expect(p.text.length).toBeGreaterThan(0);
  });
  it('retains authentic source text', () => {
    expect(getSentence(getBook(2), 1, 1, 1)).toBe('Call me Ishmael.');
  });
  it('selects text containing the requested motif', () => {
    for (const m of ['memory', 'water', 'power', 'faith'] as const) expect(motifs(passageForMotif(m, 42).text)).toContain(m);
  });
});
