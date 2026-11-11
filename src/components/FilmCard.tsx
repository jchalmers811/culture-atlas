import type { Film, FilmReason } from '../game/types';
import { languageName, posterUrl, tmdbFilmUrl } from '../tmdb/client';

export function Poster({ film, size = 'w342' }: { film: Film; size?: 'w154' | 'w342' }) {
  return film.posterPath ? (
    <img className="poster" src={posterUrl(film.posterPath, size)} alt={`Poster for ${film.title}`} loading="lazy" />
  ) : (
    <div className="poster poster-missing" aria-label="No poster">
      <span>{film.title}</span>
    </div>
  );
}

export function reasonText(reason: FilmReason, countryName: string): string {
  return `Origin country: ${countryName} · Original language: ${languageName(reason.originalLanguage)}`;
}

interface Props {
  film: Film;
  reason: FilmReason;
  countryName: string;
  onWatched: () => void;
}

export function FilmCard({ film, reason, countryName, onWatched }: Props) {
  const showOriginal = film.originalTitle && film.originalTitle !== film.title;
  return (
    <article className="film-card">
      <Poster film={film} />
      <div className="film-info">
        <h3>
          {film.title} {film.year && <span className="muted">({film.year})</span>}
        </h3>
        {showOriginal && <p className="original-title">{film.originalTitle}</p>}
        <p className="why" title="Why this film was suggested">
          <span className="why-label">Why</span> {reasonText(reason, countryName)}
        </p>
        {film.overview && <p className="overview">{film.overview}</p>}
        <div className="film-actions">
          <button className="btn btn-primary" onClick={onWatched}>I watched this</button>
          <a className="link" href={tmdbFilmUrl(film.tmdbId)} target="_blank" rel="noreferrer">
            TMDB page ↗
          </a>
        </div>
      </div>
    </article>
  );
}
