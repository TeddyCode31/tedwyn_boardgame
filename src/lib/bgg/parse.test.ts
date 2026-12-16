import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cleanBggText, parseHotXml, parseSearchXml, parseThingXml } from "./parse";

function fixture(name: string): string {
  return readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");
}

describe("parseSearchXml", () => {
  it("extrait les jeux valides et ignore les entrées cassées", () => {
    const results = parseSearchXml(fixture("search.xml"));

    expect(results).toHaveLength(2);
    expect(results[0]).toEqual({ id: 266192, name: "Wingspan", year: 2019 });
    expect(results[1]).toEqual({ id: 13, name: "CATAN", year: 1995 });
  });

  it("renvoie un tableau vide pour un XML invalide", () => {
    expect(parseSearchXml("<items><item></items>")).toEqual([]);
    expect(parseSearchXml("")).toEqual([]);
  });
});

describe("parseThingXml", () => {
  it("extrait la fiche complète", () => {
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

  it("extrait les métadonnées de filtrage", () => {
    const game = parseThingXml(fixture("thing.xml"));

    expect(game).toMatchObject({
      type: "base",
      minPlaytime: 40,
      maxPlaytime: 70,
    });
    // La fiche ne porte ni averageweight ni minage : on attend explicitement
    // `null`, et surtout pas 0 — une absence de donnée n'est pas une valeur.
    expect(game?.weight).toBeNull();
    expect(game?.minAge).toBeNull();
    // Un jeu de base ne déclare aucun rattachement, même s'il liste ses
    // propres extensions dans ses <link>.
    expect(game?.expansionOf).toEqual([]);
  });

  it("décode les entités et retire le HTML de la description", () => {
    const game = parseThingXml(fixture("thing.xml"));
    const description = game?.description ?? "";

    expect(description).toContain("board game & more.");
    expect(description).toContain("Attract birds & build your engine.");
    expect(description).toContain("Duration: 40–70 min.");
    expect(description).not.toContain("<br");
    expect(description).not.toContain("&amp;");
  });

  it("renvoie null quand aucun jeu n'est présent", () => {
    expect(parseThingXml("<items></items>")).toBeNull();
    expect(parseThingXml("pas du xml")).toBeNull();
  });
});

describe("parseHotXml", () => {
  it("trie les jeux par rang et rejette les URLs non http", () => {
    const items = parseHotXml(fixture("hot.xml"));

    expect(items.map((item) => item.bggId)).toEqual([266192, 13, 999]);
    expect(items[0].thumbnailUrl).toContain("hot-wingspan.jpg");
    expect(items[2].thumbnailUrl).toBeNull();
  });
});

describe("cleanBggText", () => {
  it("gère les entités nommées, décimales et hexadécimales", () => {
    expect(cleanBggText("A &amp; B &#39;C&#39; &quot;D&quot; &#x27;E&#x27;")).toBe(
      `A & B 'C' "D" 'E'`,
    );
  });

  it("transforme les sauts de ligne HTML en vrais sauts de ligne", () => {
    expect(cleanBggText("Ligne 1<br/>Ligne 2<br />Ligne 3")).toBe(
      "Ligne 1\nLigne 2\nLigne 3",
    );
  });

  it("renvoie null pour un texte vide", () => {
    expect(cleanBggText("")).toBeNull();
    expect(cleanBggText("<b></b>")).toBeNull();
  });
});
