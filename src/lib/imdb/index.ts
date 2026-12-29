export interface ImdbLink {
  imdb_id: string;
  verified: boolean;
}

export const IMDB_INVALID = "Use the link to your own IMDb page, like https://www.imdb.com/name/nm0000001.";
export const IMDB_TAKEN = "That IMDb page is already connected to another Umoobi account. If it's yours, contact us.";

/** The person id (nm…) from an IMDb name-page link or a bare id, or null when it isn't one. */
export function parseImdbId(input: string): string | null {
  const s = input.trim();
  let id = s;
  if (!/^nm\d+$/i.test(s)) {
    try {
      const url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
      if (!/^(www\.|m\.|pro\.)?imdb\.com$/i.test(url.hostname)) return null;
      // Localized pages put a language first: /de/name/nm…
      id = url.pathname.match(/^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/name\/(nm\d+)(?:\/|$)/i)?.[1] ?? "";
    } catch {
      return null;
    }
  }
  id = id.toLowerCase();
  return /^nm(\d{7}|[1-9]\d{7,9})$/.test(id) ? id : null;
}

export function imdbUrl(id: string): string {
  return `https://www.imdb.com/name/${id}/`;
}
