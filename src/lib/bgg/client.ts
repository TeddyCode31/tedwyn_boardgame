import { getBggToken } from "@/lib/env";

const BGG_BASE_URL = "https://boardgamegeek.com/xmlapi2";
const DEFAULT_MAX_ATTEMPTS = 4;
const REQUEST_TIMEOUT_MS = 15_000;

export class BggError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "BggError";
    this.status = status;
  }
}

export class BggNotConfiguredError extends BggError {
  constructor() {
    super("BGG_API_TOKEN n'est pas configuré sur le serveur.");
    this.name = "BggNotConfiguredError";
  }
}

export class BggParseError extends BggError {
  constructor(message = "La réponse de BoardGameGeek est illisible.") {
    super(message);
    this.name = "BggParseError";
  }
}

export function isBggConfigured(): boolean {
  return getBggToken() !== null;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoffDelay(attempt: number): number {
  return Math.min(1_000 * 2 ** (attempt - 1), 8_000);
}

/**
 * File d'attente : BGG demande des requêtes séquentielles, sans rafales.
 * Chaque instance de serveur sérialise ses appels.
 */
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export type BggFetchOptions = {
  /** Durée de mise en cache du fetch Next (en secondes). 0 = pas de cache. */
  revalidate?: number;
};

/**
 * Appelle l'API XML2 de BoardGameGeek avec :
 * - le token Bearer (jamais côté client) ;
 * - des requêtes séquentielles ;
 * - un retry avec backoff sur 202 (en préparation), 429 et 5xx.
 */
export async function fetchBggXml(
  path: string,
  params: Record<string, string>,
  options: BggFetchOptions = {},
): Promise<string> {
  const token = getBggToken();
  if (!token) throw new BggNotConfiguredError();

  const url = new URL(`${BGG_BASE_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  return enqueue(async () => {
    for (let attempt = 1; attempt <= DEFAULT_MAX_ATTEMPTS; attempt += 1) {
      let response: Response;

      try {
        response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/xml",
          },
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          ...(options.revalidate && options.revalidate > 0
            ? { next: { revalidate: options.revalidate } }
            : { cache: "no-store" }),
        });
      } catch (cause) {
        if (attempt === DEFAULT_MAX_ATTEMPTS) {
          throw new BggError(
            "BoardGameGeek est injoignable. Réessayez dans un instant.",
            503,
          );
        }
        console.warn("[MeepleTable] BGG fetch échoué, nouvelle tentative :", cause);
        await sleep(backoffDelay(attempt));
        continue;
      }

      if (response.ok) {
        return response.text();
      }

      const retryable =
        response.status === 202 || response.status === 429 || response.status >= 500;

      if (!retryable) {
        throw new BggError(
          `BoardGameGeek a répondu ${response.status}.`,
          response.status,
        );
      }

      if (attempt === DEFAULT_MAX_ATTEMPTS) {
        throw new BggError(
          "BoardGameGeek ne répond pas pour le moment. Réessayez plus tard.",
          response.status,
        );
      }

      const retryAfterHeader = Number(response.headers.get("retry-after"));
      const delay =
        Number.isFinite(retryAfterHeader) && retryAfterHeader > 0
          ? retryAfterHeader * 1_000
          : backoffDelay(attempt);

      await sleep(delay);
    }

    throw new BggError("BoardGameGeek est indisponible.", 503);
  });
}
