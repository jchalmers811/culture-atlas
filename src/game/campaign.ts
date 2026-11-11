import { distanceKm, type World } from '../data/world';
import {
  MILESTONES,
  type Campaign,
  type DestinationOption,
  type JournalEntry,
  type Suggestion,
  type Trophy,
} from './types';

const now = () => new Date().toISOString();
const newId = () => crypto.randomUUID();

function touch(c: Campaign, patch: Partial<Campaign>): Campaign {
  return { ...c, ...patch, updatedAt: now() };
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newCampaign(homeCountry: string): Campaign {
  const t = now();
  return {
    schemaVersion: 1,
    id: newId(),
    createdAt: t,
    updatedAt: t,
    homeCountry,
    visits: [{ id: newId(), country: homeCountry, via: 'home', arrivedAt: t, outcome: 'pending', journalEntryId: null }],
    journal: [],
    trophies: [],
    phase: 'choose-film',
    suggestions: null,
    shownFilmIds: [],
    destinationOptions: null,
  };
}

export const currentVisit = (c: Campaign) => c.visits[c.visits.length - 1];
export const currentCountry = (c: Campaign) => currentVisit(c).country;
export const visitedCountries = (c: Campaign) => new Set(c.visits.map((v) => v.country));
export const stampCount = (c: Campaign) => c.visits.filter((v) => v.outcome === 'stamped').length;

export function setSuggestions(c: Campaign, suggestions: Suggestion[], resetShown: boolean): Campaign {
  const shown = resetShown ? [] : c.shownFilmIds;
  return touch(c, { suggestions, shownFilmIds: [...shown, ...suggestions.map((s) => s.film.tmdbId)] });
}

export function reshuffle(c: Campaign): Campaign {
  return touch(c, { suggestions: null });
}

export function logFilm(
  c: Campaign,
  suggestion: Suggestion,
  rating: number | null,
  note: string,
): { campaign: Campaign; trophy: Trophy | null } {
  const t = now();
  const visit = currentVisit(c);
  const entry: JournalEntry = {
    id: newId(),
    country: visit.country,
    film: suggestion.film,
    reason: suggestion.reason,
    rating,
    note: note.trim(),
    watchedAt: t,
    createdAt: t,
    updatedAt: t,
  };
  const visits = c.visits.map((v) =>
    v.id === visit.id ? { ...v, outcome: 'stamped' as const, journalEntryId: entry.id } : v,
  );
  const stamps = visits.filter((v) => v.outcome === 'stamped').length;
  const trophy =
    MILESTONES.includes(stamps) && !c.trophies.some((x) => x.milestone === stamps)
      ? { milestone: stamps, earnedAt: t }
      : null;
  return {
    campaign: touch(c, {
      visits,
      journal: [...c.journal, entry],
      trophies: trophy ? [...c.trophies, trophy] : c.trophies,
      phase: 'choose-destination',
      suggestions: null,
      shownFilmIds: [],
      destinationOptions: null,
    }),
    trophy,
  };
}

/** Moves on without a stamp, for countries where no films could be found. */
export function passThrough(c: Campaign): Campaign {
  const visit = currentVisit(c);
  return touch(c, {
    visits: c.visits.map((v) => (v.id === visit.id ? { ...v, outcome: 'passed' as const } : v)),
    phase: 'choose-destination',
    suggestions: null,
    shownFilmIds: [],
    destinationOptions: null,
  });
}

export function setDestinationOptions(c: Campaign, options: DestinationOption[]): Campaign {
  return touch(c, { destinationOptions: options });
}

export function travelTo(c: Campaign, option: DestinationOption): Campaign {
  return touch(c, {
    visits: [
      ...c.visits,
      { id: newId(), country: option.country, via: option.via, arrivedAt: now(), outcome: 'pending', journalEntryId: null },
    ],
    phase: 'choose-film',
    suggestions: null,
    shownFilmIds: [],
    destinationOptions: null,
  });
}

export function updateJournalEntry(
  c: Campaign,
  id: string,
  patch: Pick<JournalEntry, 'rating' | 'note'>,
): Campaign {
  return touch(c, {
    journal: c.journal.map((e) => (e.id === id ? { ...e, ...patch, note: patch.note.trim(), updatedAt: now() } : e)),
  });
}

/**
 * Picks up to three next destinations from unvisited land neighbours and sea routes,
 * then tops up with the nearest unvisited countries. Visited countries are closed.
 */
export function planDestinations(world: World, from: string, visited: Set<string>, count = 3): Omit<DestinationOption, 'teaser'>[] {
  const here = world.countries.get(from);
  if (!here) return [];
  const candidates = new Map<string, 'land' | 'sea'>();
  for (const code of here.land) if (!visited.has(code)) candidates.set(code, 'land');
  for (const code of here.sea) if (!visited.has(code) && !candidates.has(code)) candidates.set(code, 'sea');

  const picks: [string, DestinationOption['via']][] = shuffle([...candidates]).slice(0, count);
  if (picks.length < count) {
    const nearest = world.playable
      .filter((c) => c.code !== from && !visited.has(c.code) && !candidates.has(c.code))
      .sort((a, b) => distanceKm(here, a) - distanceKm(here, b));
    for (const c of nearest.slice(0, count - picks.length)) picks.push([c.code, 'nearest']);
  }
  return picks.map(([code, via]) => ({ country: code, via, distanceKm: distanceKm(here, world.countries.get(code)!) }));
}
