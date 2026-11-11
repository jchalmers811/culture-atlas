import { shuffle } from '../game/campaign';
import type { Film, Suggestion } from '../game/types';

const API = 'https://api.themoviedb.org/3';
const KEY_STORAGE = 'culture-atlas:tmdb-key';

export class TmdbError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

/** The key from .env.local wins, then one pasted into the app. */
export function getApiKey(): string | null {
  const fromEnv = (import.meta.env.VITE_TMDB_KEY as string | undefined)?.trim();
  if (fromEnv) return fromEnv;
  try {
    return localStorage.getItem(KEY_STORAGE);
  } catch {
    return null;
  }
}

export function saveApiKey(key: string | null): void {
  try {
    if (key) localStorage.setItem(KEY_STORAGE, key);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    // storage unavailable; the key lasts for this session only
  }
}

export const posterUrl = (path: string, size: 'w154' | 'w342' | 'w500' = 'w342') =>
  `https://image.tmdb.org/t/p/${size}${path}`;

export const tmdbFilmUrl = (id: number) => `https://www.themoviedb.org/movie/${id}`;

async function get<T>(path: string, params: Record<string, string>, key: string): Promise<T> {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const headers: Record<string, string> = { accept: 'application/json' };
  // A v4 "API Read Access Token" is a JWT; anything else is treated as a v3 API key.
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  else url.searchParams.set('api_key', key);

  let res: Response;
  try {
    res = await fetch(url, { headers });
  } catch {
    throw new TmdbError('Could not reach TMDB. Check your internet connection.');
  }
  if (res.status === 401) throw new TmdbError('TMDB did not accept the API key.', 401);
  if (!res.ok) throw new TmdbError(`TMDB request failed (${res.status}).`, res.status);
  return (await res.json()) as T;
}

export async function checkApiKey(key: string): Promise<void> {
  await get('/configuration', {}, key);
}

interface DiscoverMovie {
  id: number;
  title: string;
  original_title: string;
  release_date?: string;
  poster_path: string | null;
  overview: string;
  original_language: string;
  vote_average: number;
}

interface DiscoverPage {
  page: number;
  total_pages: number;
  results: DiscoverMovie[];
}

const toFilm = (m: DiscoverMovie): Film => ({
  tmdbId: m.id,
  title: m.title,
  originalTitle: m.original_title,
  year: m.release_date ? m.release_date.slice(0, 4) : null,
  posterPath: m.poster_path,
  overview: m.overview,
  originalLanguage: m.original_language,
  voteAverage: m.vote_average,
});

const pools = new Map<string, Promise<Film[]>>();

/**
 * Films from a country: the most popular page plus one random deeper page, so
 * suggestions vary between players and reshuffles. Small countries fall back to
 * a looser search with no minimum vote count. Cached for the session.
 */
function countryPool(country: string, key: string): Promise<Film[]> {
  const cached = pools.get(country);
  if (cached) return cached;

  const pool = (async () => {
    const base = {
      with_origin_country: country,
      sort_by: 'popularity.desc',
      include_adult: 'false',
      include_video: 'false',
    };
    const first = await get<DiscoverPage>('/discover/movie', { ...base, 'vote_count.gte': '25', page: '1' }, key);
    const results = [...first.results];
    const lastPage = Math.min(first.total_pages, 8);
    if (lastPage >= 2) {
      const page = 2 + Math.floor(Math.random() * (lastPage - 1));
      const more = await get<DiscoverPage>('/discover/movie', { ...base, 'vote_count.gte': '25', page: String(page) }, key);
      results.push(...more.results);
    }
    if (results.length < 6) {
      const loose = await get<DiscoverPage>('/discover/movie', { ...base, page: '1' }, key);
      results.push(...loose.results);
    }
    const seen = new Set<number>();
    return results.filter((m) => !seen.has(m.id) && seen.add(m.id)).map(toFilm);
  })();

  pools.set(country, pool);
  pool.catch(() => pools.delete(country));
  return pool;
}

/** Three films from a country, preferring ones with posters and avoiding repeats. */
export async function suggestFilms(
  country: string,
  key: string,
  shownIds: number[],
  loggedIds: number[],
): Promise<{ suggestions: Suggestion[]; resetShown: boolean }> {
  const pool = await countryPool(country, key);
  const notLogged = pool.filter((f) => !loggedIds.includes(f.tmdbId));
  let available = notLogged.filter((f) => !shownIds.includes(f.tmdbId));
  let resetShown = false;
  if (available.length < Math.min(3, notLogged.length)) {
    available = notLogged; // shown them all; start the cycle again
    resetShown = true;
  }
  const picks = [...shuffle(available.filter((f) => f.posterPath)), ...shuffle(available.filter((f) => !f.posterPath))].slice(0, 3);
  return {
    suggestions: picks.map((film) => ({
      film,
      reason: { source: 'tmdb-discover', originCountry: country, originalLanguage: film.originalLanguage },
    })),
    resetShown,
  };
}

/** One well-known film with a poster, to tease a destination. */
export async function teaserFilm(country: string, key: string): Promise<Film | null> {
  const pool = await countryPool(country, key);
  const top = pool.slice(0, 10).filter((f) => f.posterPath);
  return top.length ? top[Math.floor(Math.random() * top.length)] : null;
}

const languageNames = new Intl.DisplayNames(['en'], { type: 'language' });
const LANGUAGE_FIXES: Record<string, string> = { cn: 'Cantonese', xx: 'No spoken language' };

export function languageName(code: string): string {
  if (LANGUAGE_FIXES[code]) return LANGUAGE_FIXES[code];
  try {
    return languageNames.of(code) ?? code;
  } catch {
    return code;
  }
}
