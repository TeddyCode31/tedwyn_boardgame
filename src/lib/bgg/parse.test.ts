import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cleanBggText, parseHotXml, parseSearchXml, parseThingXml } from "./parse";

function fixture(name: string): string {
  return readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");
}

describe("parseSearchXml", () => {
  it("extracts valid games and ignores broken entries", () => {
    const results = parseSearchXml(fixture("search.xml"));

    expect(results).toHaveLength(2);
    expect(results[0]).toEqual({ id: 266192, name: "Wingspan", year: 2019 });
    expect(results[1]).toEqual({ id: 13, name: "CATAN", year: 1995 });
  });

  it("returns an empty array for invalid XML", () => {
    expect(parseSearchXml("<items><item></items>")).toEqual([]);
    expect(parseSearchXml("")).toEqual([]);
  });
});

describe("parseThingXml", () => {
  it("extracts the full game sheet", () => {
    const game = parseThingXml(fixture("thing.xml"));

    expect(game).not.toBeNull();
    expect(game).toMatchObject({
      bggId: 266192,
      name: "Wingspan",
      year: 2019,
      rating: 8.12,
      minPlayers: 1,
      maxPlayers: 5,
      playingTime: 70,
    });
    expect(game?.imageUrl).toContain("cf.geekdo-images.com");
    expect(game?.thumbnailUrl).toContain("cf.geekdo-images.com");
  });

  it("extracts filtering metadata", () => {
    const game = parseThingXml(fixture("thing.xml"));

    expect(game).toMatchObject({
      type: "base",
      minPlaytime: 40,
      maxPlaytime: 70,
    });
    // The sheet carries neither averageweight nor minage: we explicitly expect
    // `null`, and definitely not 0 — missing data is not a value.
    expect(game?.weight).toBeNull();
    expect(game?.minAge).toBeNull();
    // Expansion links are kept raw, not oriented here.
    expect(game?.expansionLinks).toEqual([]);
  });

  it("decodes entities and strips HTML from the description", () => {
    const game = parseThingXml(fixture("thing.xml"));
    const description = game?.description ?? "";

    expect(description).toContain("board game & more.");
    expect(description).toContain("Attract birds & build your engine.");
    expect(description).toContain("Duration: 40–70 min.");
    expect(description).not.toContain("<br");
    expect(description).not.toContain("&amp;");
  });

  it("returns null when no game is present", () => {
    expect(parseThingXml("<items></items>")).toBeNull();
    expect(parseThingXml("not xml")).toBeNull();
  });
});

describe("parseHotXml", () => {
  it("sorts games by rank and rejects non-http URLs", () => {
    const items = parseHotXml(fixture("hot.xml"));

    expect(items.map((item) => item.bggId)).toEqual([266192, 13, 999]);
    expect(items[0].thumbnailUrl).toContain("hot-wingspan.jpg");
    expect(items[2].thumbnailUrl).toBeNull();
  });
});

describe("cleanBggText", () => {
  it("handles named, decimal and hexadecimal entities", () => {
    expect(cleanBggText("A &amp; B &#39;C&#39; &quot;D&quot; &#x27;E&#x27;")).toBe(
      `A & B 'C' "D" 'E'`,
    );
  });

  it("turns HTML line breaks into real newlines", () => {
    expect(cleanBggText("Line 1<br/>Line 2<br />Line 3")).toBe(
      "Line 1\nLine 2\nLine 3",
    );
  });

  it("returns null for empty text", () => {
    expect(cleanBggText("")).toBeNull();
    expect(cleanBggText("<b></b>")).toBeNull();
  });
});
