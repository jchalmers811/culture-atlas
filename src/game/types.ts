/**
 * Game state. Everything here is plain JSON so it can be saved in the browser now
 * and sent to a server later without changes. Every record has an id and timestamps.
 */

export interface Film {
  tmdbId: number;
  title: string;
  originalTitle: string;
  year: string | null;
  posterPath: string | null;
  overview: string;
  originalLanguage: string;
  voteAverage: number;
}

/** Why a film was suggested, so we can always tell how it appeared. */
export interface FilmReason {
  source: 'tmdb-discover';
  originCountry: string;
  originalLanguage: string;
}

export interface Suggestion {
  film: Film;
  reason: FilmReason;
}

export type TravelMode = 'home' | 'land' | 'sea' | 'nearest';

export interface DestinationOption {
  country: string;
  via: Exclude<TravelMode, 'home'>;
  distanceKm: number;
  teaser: Film | null;
}

export interface Visit {
  id: string;
  country: string;
  via: TravelMode;
  arrivedAt: string;
  /** pending: still here. stamped: watched a film. passed: moved on with no films found. */
  outcome: 'pending' | 'stamped' | 'passed';
  journalEntryId: string | null;
}

export interface JournalEntry {
  id: string;
  country: string;
  film: Film;
  reason: FilmReason;
  rating: number | null; // 1–5
  note: string;
  watchedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Trophy {
  milestone: number;
  earnedAt: string;
}

export type Phase = 'choose-film' | 'choose-destination';

export interface Campaign {
  schemaVersion: 1;
  id: string;
  createdAt: string;
  updatedAt: string;
  homeCountry: string;
  /** In travel order. The last visit is the current country. */
  visits: Visit[];
  journal: JournalEntry[];
  trophies: Trophy[];
  phase: Phase;
  /** Films on offer in the current country. null means they still need fetching. */
  suggestions: Suggestion[] | null;
  /** Films already shown in this country, so a reshuffle shows new ones. */
  shownFilmIds: number[];
  /** Next-move options. null means they still need working out. */
  destinationOptions: DestinationOption[] | null;
}

export interface Prefs {
  schemaVersion: 1;
  showRoute: boolean;
}

export const DEFAULT_PREFS: Prefs = { schemaVersion: 1, showRoute: false };

export const MILESTONES = [5, 10, 25, 50, 100];
