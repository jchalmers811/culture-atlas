import { useState, type FormEvent } from 'react';
import type { World } from '../data/world';
import { checkApiKey, TmdbError } from '../tmdb/client';

export function KeySetup({ message, onSaved }: { message?: string | null; onSaved: (key: string) => void }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(message ?? null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = key.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      await checkApiKey(trimmed);
      onSaved(trimmed);
    } catch (err) {
      setError(err instanceof TmdbError ? err.message : 'Something went wrong checking the key.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="setup">
      <form className="setup-card" onSubmit={submit}>
        <h1>Culture Atlas</h1>
        <p>Films come from TMDB, which needs a free API key.</p>
        <ol className="steps">
          <li>Sign in at <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">themoviedb.org/settings/api</a> and request an API key.</li>
          <li>Paste either the <strong>API Read Access Token</strong> or the <strong>API Key</strong> below.</li>
        </ol>
        <label className="field">
          <span>TMDB key or token</span>
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} autoFocus autoComplete="off" />
        </label>
        {error && <p className="error">{error}</p>}
        <p className="hint">It's saved in this browser only. You can also put it in a .env.local file (see the README).</p>
        <button className="btn btn-primary" disabled={busy || !key.trim()}>{busy ? 'Checking…' : 'Continue'}</button>
      </form>
    </div>
  );
}

function guessHome(world: World): string {
  for (const lang of navigator.languages ?? [navigator.language]) {
    const region = lang.split('-')[1]?.toUpperCase();
    if (region && world.countries.has(region)) return region;
  }
  return world.countries.has('NZ') ? 'NZ' : world.playable[0].code;
}

export function HomePicker({ world, onStart }: { world: World; onStart: (code: string) => void }) {
  const [home, setHome] = useState(() => guessHome(world));
  return (
    <div className="setup">
      <form className="setup-card" onSubmit={(e) => { e.preventDefault(); onStart(home); }}>
        <h1>Culture Atlas</h1>
        <p className="lede">Travel the world one film at a time.</p>
        <p>
          You start at home. Watch a film from where you are, get a stamp in your passport, then choose a neighbouring
          country to travel to next. Take as long as you like on each stop.
        </p>
        <label className="field">
          <span>Where's home?</span>
          <select value={home} onChange={(e) => setHome(e.target.value)}>
            {world.playable.map((c) => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </select>
        </label>
        <button className="btn btn-primary">Start my campaign</button>
      </form>
    </div>
  );
}
