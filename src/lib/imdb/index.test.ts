import { describe, expect, it } from "vitest";
import { parseImdbId } from ".";

describe("parseImdbId", () => {
  it.each([
    "nm0000001",
    " https://www.imdb.com/name/nm0000001/?ref_=nv_sr_1 ",
    "imdb.com/name/nm0000001",
    "https://m.imdb.com/name/nm0000001/bio",
    "https://www.imdb.com/de/name/nm0000001/",
    "https://pro.imdb.com/name/nm0000001",
  ])("accepts %s", (s) => expect(parseImdbId(s)).toBe("nm0000001"));

  it("accepts longer ids", () => expect(parseImdbId("imdb.com/name/nm12345678")).toBe("nm12345678"));

  it.each([
    "",
    "nm1",
    "nm00000001",
    "https://www.imdb.com/title/tt0000001/",
    "https://imdb.com.evil.test/name/nm0000001",
    "https://evil.test/www.imdb.com/name/nm0000001",
    "javascript:alert('imdb.com/name/nm0000001')",
  ])("refuses %s", (s) => expect(parseImdbId(s)).toBeNull());
});
