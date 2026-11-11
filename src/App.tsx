import { useCallback, useEffect, useRef, useState } from 'react';
import { loadWorld, type World } from './data/world';
import {
  currentCountry,
  currentVisit,
  logFilm,
  newCampaign,
  passThrough,
  planDestinations,
  reshuffle,
  setDestinationOptions,
  setSuggestions,
  stampCount,
  travelTo,
  updateJournalEntry,
  visitedCountries,
} from './game/campaign';
import { store } from './game/storage';
import { DEFAULT_PREFS, type Campaign, type DestinationOption, type Prefs, type Suggestion, type Trophy } from './game/types';
import { getApiKey, saveApiKey, suggestFilms, teaserFilm, TmdbError } from './tmdb/client';
import { WorldMap } from './components/WorldMap';
import { FilmCard, Poster } from './components/FilmCard';
import { LogFilmDialog, RevealDialog } from './components/Dialogs';
import { JournalView, PassportView, SettingsView, TrophiesView } from './components/Views';
import { HomePicker, KeySetup } from './components/Setup';
import { JournalIcon, PassportIcon, SettingsIcon, TrophyIcon } from './components/Icons';

type Overlay = 'passport' | 'journal' | 'trophies' | 'settings' | null;
type Reveal = { code: string; stampNumber: number; date: string; trophy: Trophy | null };

const VIA_LABEL: Record<DestinationOption['via'], string> = {
  land: 'Over the border',
  sea: 'By sea',
  nearest: 'By air',
};

const keyFromEnv = Boolean((import.meta.env.VITE_TMDB_KEY as string | undefined)?.trim());

export default function App() {
  const [world, setWorld] = useState<World | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [campaign, setCampaign] = useState<Campaign | null | undefined>(undefined);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [apiKey, setApiKey] = useState<string | null>(() => getApiKey());
  const [keyMessage, setKeyMessage] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [logging, setLogging] = useState<Suggestion | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([loadWorld(), store.loadCampaign(), store.loadPrefs()])
      .then(([w, c, p]) => {
        setWorld(w);
        setCampaign(c && w.countries.has(currentCountry(c)) ? c : null);
        setPrefs(p);
      })
      .catch((err) => setBootError(err instanceof Error ? err.message : String(err)));
  }, []);

  const campaignRef = useRef(campaign);
  campaignRef.current = campaign;

  const commit = useCallback((next: Campaign) => {
    setCampaign(next);
    store.saveCampaign(next).catch(console.error);
  }, []);

  const handleFetchError = useCallback((err: unknown) => {
    if (err instanceof TmdbError && err.status === 401 && !keyFromEnv) {
      saveApiKey(null);
      setKeyMessage(err.message);
      setApiKey(null);
      return;
    }
    setFetchError(err instanceof Error ? err.message : 'Something went wrong.');
  }, []);

  // Fetch whatever the current turn is waiting on: films to watch, or places to go next.
  const needs =
    campaign && world && apiKey
      ? campaign.phase === 'choose-film' && campaign.suggestions === null
        ? 'films'
        : campaign.phase === 'choose-destination' && campaign.destinationOptions === null
          ? 'destinations'
          : null
      : null;
  const turnKey = campaign ? `${campaign.id}|${campaign.visits.length}|${campaign.phase}|${campaign.shownFilmIds.length}` : '';

  useEffect(() => {
    const c = campaignRef.current;
    if (!needs || !c || !world || !apiKey) return;
    let cancelled = false;
    const stillCurrent = (latest: Campaign | null | undefined): latest is Campaign =>
      !cancelled && !!latest && latest.id === c.id && latest.visits.length === c.visits.length && latest.phase === c.phase;
    setFetchError(null);

    if (needs === 'films') {
      const logged = c.journal.map((e) => e.film.tmdbId);
      suggestFilms(currentCountry(c), apiKey, c.shownFilmIds, logged)
        .then(({ suggestions, resetShown }) => {
          const latest = campaignRef.current;
          if (stillCurrent(latest)) commit(setSuggestions(latest, suggestions, resetShown));
        })
        .catch((err) => !cancelled && handleFetchError(err));
    } else {
      const plan = planDestinations(world, currentCountry(c), visitedCountries(c));
      Promise.all(plan.map(async (o) => ({ ...o, teaser: await teaserFilm(o.country, apiKey).catch(() => null) })))
        .then((options) => {
          const latest = campaignRef.current;
          if (stillCurrent(latest)) commit(setDestinationOptions(latest, options));
        })
        .catch((err) => !cancelled && handleFetchError(err));
    }
    return () => {
      cancelled = true;
    };
  }, [needs, turnKey, world, apiKey, retry, commit, handleFetchError]);

  // Start each new step at the top of the panel (matters on phones, where it scrolls).
  const panelRef = useRef<HTMLElement>(null);
  const stepKey = campaign ? `${campaign.visits.length}|${campaign.phase}` : '';
  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
    panelRef.current?.querySelector('.film-list')?.scrollTo({ left: 0 });
  }, [stepKey, campaign?.suggestions]);

  const updatePrefs = (p: Prefs) => {
    setPrefs(p);
    store.savePrefs(p).catch(console.error);
  };

  if (bootError) return <div className="setup"><div className="setup-card"><h1>Culture Atlas</h1><p className="error">{bootError}</p></div></div>;
  if (!world || campaign === undefined) return <div className="setup"><p className="muted">Unfolding the map…</p></div>;
  if (!apiKey) {
    return (
      <KeySetup
        message={keyMessage}
        onSaved={(key) => {
          saveApiKey(key);
          setKeyMessage(null);
          setApiKey(key);
        }}
      />
    );
  }
  if (!campaign) return <HomePicker world={world} onStart={(code) => commit(newCampaign(code))} />;

  const here = currentCountry(campaign);
  const hereName = world.countries.get(here)?.name ?? here;
  const nameOf = (code: string) => world.countries.get(code)?.name ?? code;
  const visit = currentVisit(campaign);
  const stamps = stampCount(campaign);
  const options = campaign.phase === 'choose-destination' ? campaign.destinationOptions ?? [] : [];
  const optionCodes = options.map((o) => o.country);
  const stamped = new Set(campaign.visits.filter((v) => v.outcome === 'stamped').map((v) => v.country));
  const passed = new Set(campaign.visits.filter((v) => v.outcome === 'passed').map((v) => v.country));

  const choose = (code: string) => {
    const option = options.find((o) => o.country === code);
    if (option) {
      setHovered(null);
      commit(travelTo(campaign, option));
    }
  };

  const arrivalLine =
    visit.via === 'home'
      ? 'Your campaign starts at home.'
      : visit.via === 'land'
        ? 'You crossed the border.'
        : visit.via === 'sea'
          ? 'You arrived by sea.'
          : 'You flew in.';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>◎</span> <span className="brand-name">Culture Atlas</span>
        </div>
        <nav className="nav">
          <button className="nav-btn" onClick={() => setOverlay('passport')}>
            <PassportIcon /> <span className="nav-label">Passport</span> <span className="count">{stamps}</span>
          </button>
          <button className="nav-btn" onClick={() => setOverlay('journal')}>
            <JournalIcon /> <span className="nav-label">Journal</span>
          </button>
          <button className="nav-btn" onClick={() => setOverlay('trophies')}>
            <TrophyIcon /> <span className="nav-label">Trophies</span> <span className="count">{campaign.trophies.length}</span>
          </button>
          <button className="nav-btn" onClick={() => setOverlay('settings')}>
            <SettingsIcon /> <span className="nav-label">Settings</span>
          </button>
        </nav>
      </header>

      <main className={`main phase-${campaign.phase === 'choose-film' ? 'film' : 'destination'}`}>
        <WorldMap
          world={world}
          current={here}
          stamped={stamped}
          passed={passed}
          options={optionCodes}
          highlighted={hovered}
          route={campaign.visits.map((v) => v.country)}
          showRoute={prefs.showRoute}
          focus={optionCodes.length ? [here, ...optionCodes] : [here]}
          onSelect={choose}
          onHover={setHovered}
        />

        <section className="panel" aria-live="polite" ref={panelRef}>
          {campaign.phase === 'choose-film' ? (
            <>
              <p className="eyebrow">Stop {campaign.visits.length} · {arrivalLine}</p>
              <h1>{hereName}</h1>
              {fetchError ? (
                <ErrorBox message={fetchError} onRetry={() => setRetry((n) => n + 1)} />
              ) : campaign.suggestions === null ? (
                <LoadingCards label={`Finding films from ${hereName}…`} />
              ) : campaign.suggestions.length === 0 ? (
                <div className="notice">
                  <p>We couldn't find any films from {hereName} on TMDB. You can travel on without a stamp.</p>
                  <button className="btn btn-primary" onClick={() => commit(passThrough(campaign))}>Travel on</button>
                </div>
              ) : (
                <>
                  <p className="lede">Pick one of these films to watch. Come back when you've seen it.</p>
                  <div className="film-list">
                    {campaign.suggestions.map((s) => (
                      <FilmCard key={s.film.tmdbId} film={s.film} reason={s.reason} countryName={hereName} onWatched={() => setLogging(s)} />
                    ))}
                  </div>
                  {campaign.suggestions.length > 1 && <p className="swipe-hint">Swipe for more films →</p>}
                  <button className="btn btn-ghost" onClick={() => commit(reshuffle(campaign))}>↻ Show me three others</button>
                </>
              )}
            </>
          ) : (
            <>
              <p className="eyebrow">Leaving {hereName}</p>
              <h1>Where next?</h1>
              {fetchError ? (
                <ErrorBox message={fetchError} onRetry={() => setRetry((n) => n + 1)} />
              ) : campaign.destinationOptions === null ? (
                <LoadingCards label="Checking the routes out of here…" />
              ) : options.length === 0 ? (
                <div className="notice"><p>You've been everywhere. Remarkable.</p></div>
              ) : (
                <>
                  <p className="lede">Choose your next destination, here or on the map.</p>
                  <div className="destination-list">
                    {options.map((o, i) => (
                      <button
                        key={o.country}
                        className={`destination${hovered === o.country ? ' is-highlighted' : ''}`}
                        onClick={() => choose(o.country)}
                        onMouseEnter={() => setHovered(o.country)}
                        onMouseLeave={() => setHovered(null)}
                      >
                        <span className="destination-num">{i + 1}</span>
                        {o.teaser ? <Poster film={o.teaser} size="w154" /> : <div className="poster poster-missing" />}
                        <span className="destination-text">
                          <strong>{nameOf(o.country)}</strong>
                          <span className="muted">{VIA_LABEL[o.via]} · {o.distanceKm.toLocaleString()} km</span>
                          {o.teaser && <span className="teaser">Films like <em>{o.teaser.title}</em></span>}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
          <footer className="panel-foot">
            Film data from <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>. This product uses the TMDB API but is not endorsed or certified by TMDB.
          </footer>
        </section>
      </main>

      {logging && (
        <LogFilmDialog
          suggestion={logging}
          countryName={hereName}
          onCancel={() => setLogging(null)}
          onConfirm={(rating, note) => {
            const { campaign: next, trophy } = logFilm(campaign, logging, rating, note);
            commit(next);
            setLogging(null);
            setReveal({ code: here, stampNumber: stampCount(next), date: new Date().toISOString(), trophy });
          }}
        />
      )}
      {reveal && (
        <RevealDialog
          code={reveal.code}
          countryName={nameOf(reveal.code)}
          stampNumber={reveal.stampNumber}
          date={reveal.date}
          trophy={reveal.trophy}
          onClose={() => setReveal(null)}
        />
      )}
      {overlay === 'passport' && <PassportView campaign={campaign} world={world} onClose={() => setOverlay(null)} />}
      {overlay === 'journal' && (
        <JournalView campaign={campaign} world={world} onUpdate={(id, patch) => commit(updateJournalEntry(campaign, id, patch))} onClose={() => setOverlay(null)} />
      )}
      {overlay === 'trophies' && <TrophiesView campaign={campaign} onClose={() => setOverlay(null)} />}
      {overlay === 'settings' && (
        <SettingsView
          prefs={prefs}
          keyFromEnv={keyFromEnv}
          onPrefs={updatePrefs}
          onChangeKey={() => {
            saveApiKey(null);
            setOverlay(null);
            setApiKey(null);
          }}
          onNewCampaign={() => {
            if (!confirm('Start a new campaign? Your passport, journal and trophies will be cleared.')) return;
            store.clearCampaign().catch(console.error);
            setOverlay(null);
            setCampaign(null);
          }}
          onClose={() => setOverlay(null)}
        />
      )}
    </div>
  );
}

function LoadingCards({ label }: { label: string }) {
  return (
    <div className="loading" role="status">
      <p className="muted">{label}</p>
      {[0, 1, 2].map((i) => (
        <div key={i} className="skeleton" />
      ))}
    </div>
  );
}

function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="notice notice-error">
      <p>{message}</p>
      <button className="btn" onClick={onRetry}>Try again</button>
    </div>
  );
}
