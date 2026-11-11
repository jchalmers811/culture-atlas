import { useState } from 'react';
import type { World } from '../data/world';
import { MILESTONES, type Campaign, type JournalEntry, type Prefs } from '../game/types';
import { Modal, StarRating } from './Modal';
import { Poster, reasonText } from './FilmCard';
import { Stamp } from './Stamp';
import { Trophy } from './Trophy';

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function PassportView({ campaign, world, onClose }: { campaign: Campaign; world: World; onClose: () => void }) {
  const stamps = campaign.visits.filter((v) => v.outcome === 'stamped');
  const dateFor = (journalEntryId: string | null) => campaign.journal.find((e) => e.id === journalEntryId)?.watchedAt;
  return (
    <Modal title={`Passport · ${stamps.length} ${stamps.length === 1 ? 'stamp' : 'stamps'}`} onClose={onClose} wide>
      {stamps.length === 0 ? (
        <p className="empty">No stamps yet. Watch a film to collect your first one.</p>
      ) : (
        <div className="stamp-grid">
          {stamps.map((v) => {
            const name = world.countries.get(v.country)?.name ?? v.country;
            const date = dateFor(v.journalEntryId) ?? v.arrivedAt;
            return (
              <figure key={v.id} className="stamp-cell">
                <Stamp code={v.country} name={name} date={date} size={110} />
                <figcaption>{name}</figcaption>
              </figure>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

export function JournalView({
  campaign,
  world,
  onUpdate,
  onClose,
}: {
  campaign: Campaign;
  world: World;
  onUpdate: (id: string, patch: Pick<JournalEntry, 'rating' | 'note'>) => void;
  onClose: () => void;
}) {
  const entries = [...campaign.journal].reverse();
  return (
    <Modal title="Travel journal" onClose={onClose} wide>
      {entries.length === 0 ? (
        <p className="empty">Your journal is empty. Films you log will appear here.</p>
      ) : (
        <ol className="journal">
          {entries.map((e) => (
            <JournalItem key={e.id} entry={e} countryName={world.countries.get(e.country)?.name ?? e.country} onUpdate={onUpdate} />
          ))}
        </ol>
      )}
    </Modal>
  );
}

function JournalItem({
  entry,
  countryName,
  onUpdate,
}: {
  entry: JournalEntry;
  countryName: string;
  onUpdate: (id: string, patch: Pick<JournalEntry, 'rating' | 'note'>) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(entry.rating);
  const [note, setNote] = useState(entry.note);

  return (
    <li className="journal-item">
      <Poster film={entry.film} size="w154" />
      <div className="journal-text">
        <p className="journal-meta">{countryName} · {fmtDate(entry.watchedAt)}</p>
        <h3>{entry.film.title} {entry.film.year && <span className="muted">({entry.film.year})</span>}</h3>
        <p className="why"><span className="why-label">Why</span> {reasonText(entry.reason, countryName)}</p>
        {editing ? (
          <>
            <StarRating value={rating} onChange={setRating} />
            <textarea rows={3} value={note} onChange={(ev) => setNote(ev.target.value)} />
            <div className="dialog-actions">
              <button className="btn" onClick={() => { setRating(entry.rating); setNote(entry.note); setEditing(false); }}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { onUpdate(entry.id, { rating, note }); setEditing(false); }}>Save</button>
            </div>
          </>
        ) : (
          <>
            {entry.rating != null && <StarRating value={entry.rating} readOnly />}
            {entry.note && <p className="note">{entry.note}</p>}
            <button className="link" onClick={() => setEditing(true)}>Edit rating and note</button>
          </>
        )}
      </div>
    </li>
  );
}

export function TrophiesView({ campaign, onClose }: { campaign: Campaign; onClose: () => void }) {
  return (
    <Modal title="Trophies" onClose={onClose} wide>
      <div className="trophy-grid">
        {MILESTONES.map((m) => {
          const earned = campaign.trophies.find((t) => t.milestone === m);
          return (
            <figure key={m} className="trophy-cell">
              <Trophy milestone={m} earned={!!earned} />
              <figcaption>
                {m} countries
                <span className="muted">{earned ? fmtDate(earned.earnedAt) : 'Not yet'}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </Modal>
  );
}

export function SettingsView({
  prefs,
  keyFromEnv,
  onPrefs,
  onChangeKey,
  onNewCampaign,
  onClose,
}: {
  prefs: Prefs;
  keyFromEnv: boolean;
  onPrefs: (p: Prefs) => void;
  onChangeKey: () => void;
  onNewCampaign: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title="Settings" onClose={onClose}>
      <label className="toggle">
        <input type="checkbox" checked={prefs.showRoute} onChange={(e) => onPrefs({ ...prefs, showRoute: e.target.checked })} />
        <span>Show my route as lines on the map</span>
      </label>
      <div className="settings-row">
        <div>
          <strong>TMDB key</strong>
          <p className="muted">{keyFromEnv ? 'Set in .env.local.' : 'Saved in this browser.'}</p>
        </div>
        {!keyFromEnv && <button className="btn" onClick={onChangeKey}>Change key</button>}
      </div>
      <div className="settings-row">
        <div>
          <strong>Start a new campaign</strong>
          <p className="muted">Clears your passport, journal and trophies.</p>
        </div>
        <button className="btn btn-danger" onClick={onNewCampaign}>Start over</button>
      </div>
      <p className="attribution">
        Film data and posters from <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>.
        This product uses the TMDB API but is not endorsed or certified by TMDB. Map data from Natural Earth.
      </p>
    </Modal>
  );
}
