import { XMLParser } from "fast-xml-parser";
import {
  bggGameSchema,
  bggHotItemSchema,
  bggSearchResultSchema,
  type BggGame,
  type BggHotItem,
  type BggSearchResult,
} from "@/lib/bgg/types";

type UnknownRecord = Record<string, unknown>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  parseAttributeValue: false,
  trimValues: true,
  processEntities: true,
  isArray: (_tagName, jPath) => jPath === "items.item",
  // La description BGG contient du HTML : on la garde brute puis on la nettoie.
  stopNodes: ["items.item.description"],
});

function asRecord(value: unknown): UnknownRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asArray(value: unknown): unknown[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function firstNode(value: unknown): unknown {
  return asArray(value)[0] ?? null;
}

function readAttr(node: unknown, name: string): string | null {
  const record = asRecord(node);
  const value = record?.[name];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readText(node: unknown): string | null {
  if (typeof node === "string") {
    const trimmed = node.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return readAttr(node, "#text");
}

function readNumber(node: unknown, attribute = "@_value"): number | null {
  const raw = attribute === "#text" ? readText(node) : readAttr(node, attribute);
  if (raw === null) return null;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function sanitizeUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/**
 * Nettoie une description BGG : décode les entités puis retire les balises HTML.
 * On décode d'abord pour traiter aussi les balises encodées (`&lt;br/&gt;`).
 */
export function cleanBggText(input: string | null | undefined): string | null {
  if (!input) return null;

  const decoded = input.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    if (/^#x/i.test(entity)) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    if (entity.startsWith("#")) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });

  const withoutTags = decoded.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "");

  const normalized = withoutTags
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return normalized.length > 0 ? normalized : null;
}

function parseXml(xml: string): UnknownRecord | null {
  try {
    return asRecord(parser.parse(xml));
  } catch {
    return null;
  }
}

function normalizeYear(value: number | null): number | null {
  if (value === null) return null;
  const year = Math.trunc(value);
  return year >= 1000 && year <= 2100 ? year : null;
}

/** Parse la réponse de `/xmlapi2/search`. */
export function parseSearchXml(xml: string): BggSearchResult[] {
  const document = parseXml(xml);
  const items = asArray(asRecord(document?.items)?.item);
  const results: BggSearchResult[] = [];

  for (const raw of items) {
    const item = asRecord(raw);
    if (!item) continue;

    const id = toNumber(item["@_id"]);
    const name = readAttr(firstNode(item.name), "@_value");
    if (id === null || !name) continue;

    const parsed = bggSearchResultSchema.safeParse({
      id: Math.trunc(id),
      name,
      year: normalizeYear(readNumber(item.yearpublished)),
    });

    if (parsed.success) results.push(parsed.data);
  }

  return results;
}

/** Parse la réponse de `/xmlapi2/thing?id=…&stats=1`. */
export function parseThingXml(xml: string): BggGame | null {
  const document = parseXml(xml);
  const item = asRecord(firstNode(asRecord(document?.items)?.item));
  if (!item) return null;

  const id = toNumber(item["@_id"]);
  if (id === null) return null;

  const names = asArray(item.name).map((node) => asRecord(node));
  const primaryName =
    names.find((node) => readAttr(node, "@_type") === "primary") ?? names[0];
  const name = readAttr(primaryName, "@_value");
  if (!name) return null;

  const ratings = asRecord(asRecord(item.statistics)?.ratings);
  const average = readNumber(ratings?.average);

  const playingTime =
    readNumber(item.playingtime) ??
    readNumber(item.maxplaytime) ??
    readNumber(item.minplaytime);

  // BGG renvoie `averageweight = 0` pour un jeu que personne n'a encore noté.
  // C'est une absence de donnée, pas une complexité de 0 : sans ce filtre, tous
  // les jeux non notés atterriraient dans la tranche « la plus simple ».
  const rawWeight = readNumber(ratings?.averageweight);
  const weight =
    rawWeight !== null && rawWeight >= 1 && rawWeight <= 5
      ? Math.round(rawWeight * 100) / 100
      : null;

  // `type="boardgameexpansion"` sur la fiche elle-même.
  const itemType = readAttr(item, "@_type") === "boardgameexpansion"
    ? "expansion"
    : "base";

  // Liens de type `boardgameexpansion`, conservés bruts.
  //
  // BGG emploie le même type de lien dans les deux sens : sur un jeu de base
  // ils désignent ses extensions, sur une extension ils désignent son ou ses
  // jeux de base. On ne tranche donc pas ici — c'est l'appelant qui oriente la
  // relation d'après `type`. Conserver les deux sens permet de reconstruire le
  // rattachement quelle que soit la fiche rencontrée en premier.
  const expansionLinks = asArray(item.link)
    .filter((node) => readAttr(node, "@_type") === "boardgameexpansion")
    .map((node) => toNumber(readAttr(node, "@_id")))
    .filter((value): value is number => value !== null && value > 0)
    .map((value) => Math.trunc(value));

  const candidate = {
    bggId: Math.trunc(id),
    name,
    type: itemType,
    weight,
    minAge: toPositiveInt(readNumber(item.minage)),
    minPlaytime: toPositiveInt(readNumber(item.minplaytime)),
    maxPlaytime: toPositiveInt(readNumber(item.maxplaytime)),
    expansionLinks: Array.from(new Set(expansionLinks)),
    year: normalizeYear(readNumber(item.yearpublished)),
    description: cleanBggText(
      typeof item.description === "string"
        ? item.description
        : readText(item.description),
    ),
    imageUrl: sanitizeUrl(readText(item.image)),
    thumbnailUrl: sanitizeUrl(readText(item.thumbnail)),
    rating:
      average !== null
        ? Math.round(Math.min(Math.max(average, 0), 10) * 100) / 100
        : null,
    minPlayers: toPositiveInt(readNumber(item.minplayers)),
    maxPlayers: toPositiveInt(readNumber(item.maxplayers)),
    playingTime: toPositiveInt(playingTime),
  };

  const parsed = bggGameSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

/** Parse la réponse de `/xmlapi2/hot?type=boardgame`. */
export function parseHotXml(xml: string): BggHotItem[] {
  const document = parseXml(xml);
  const items = asArray(asRecord(document?.items)?.item);
  const results: BggHotItem[] = [];

  for (const raw of items) {
    const item = asRecord(raw);
    if (!item) continue;

    const id = toNumber(item["@_id"]);
    const rank = toNumber(item["@_rank"]);
    const name = readAttr(firstNode(item.name), "@_value");
    if (id === null || rank === null || !name) continue;

    const parsed = bggHotItemSchema.safeParse({
      bggId: Math.trunc(id),
      rank: Math.trunc(rank),
      name,
      year: normalizeYear(readNumber(item.yearpublished)),
      thumbnailUrl: sanitizeUrl(readAttr(firstNode(item.thumbnail), "@_value")),
    });

    if (parsed.success) results.push(parsed.data);
  }

  return results.sort((a, b) => a.rank - b.rank);
}

function toPositiveInt(value: number | null): number | null {
  if (value === null) return null;
  const rounded = Math.trunc(value);
  return rounded > 0 ? rounded : null;
}
