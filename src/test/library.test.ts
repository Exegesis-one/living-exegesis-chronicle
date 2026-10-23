import { describe, expect, it } from "vitest";
import { drawPassage, getBook, TOTAL_BOOKS } from "@/lib/library";

describe("library engine", () => {
  it("holds 10,000 books", () => expect(TOTAL_BOOKS).toBe(10000));
  it("same seed yields the same book, page, paragraph and sentence", () => {
    expect(drawPassage(42)).toEqual(drawPassage(42));
  });
  it("books are deterministic by id", () => expect(getBook(1234)).toEqual(getBook(1234)));
});
