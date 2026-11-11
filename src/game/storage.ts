import { DEFAULT_PREFS, type Campaign, type Prefs } from './types';

/**
 * The only way the app reads or writes saved data. The browser version below can
 * be swapped for one backed by an account (an API client) without touching the
 * rest of the app, which is why every method is async.
 */
export interface GameStore {
  loadCampaign(): Promise<Campaign | null>;
  saveCampaign(campaign: Campaign): Promise<void>;
  clearCampaign(): Promise<void>;
  loadPrefs(): Promise<Prefs>;
  savePrefs(prefs: Prefs): Promise<void>;
}

const CAMPAIGN_KEY = 'culture-atlas:campaign';
const PREFS_KEY = 'culture-atlas:prefs';

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Could not save to browser storage', err);
  }
}

/** Upgrades saved data from older schema versions. Only version 1 exists so far. */
function migrateCampaign(raw: { schemaVersion?: number } | null): Campaign | null {
  if (!raw || raw.schemaVersion !== 1) return null;
  return raw as Campaign;
}

export class BrowserStore implements GameStore {
  async loadCampaign() {
    return migrateCampaign(read(CAMPAIGN_KEY));
  }
  async saveCampaign(campaign: Campaign) {
    write(CAMPAIGN_KEY, campaign);
  }
  async clearCampaign() {
    try {
      localStorage.removeItem(CAMPAIGN_KEY);
    } catch {
      // nothing to clear
    }
  }
  async loadPrefs() {
    const saved = read<Prefs>(PREFS_KEY);
    return saved?.schemaVersion === 1 ? { ...DEFAULT_PREFS, ...saved } : DEFAULT_PREFS;
  }
  async savePrefs(prefs: Prefs) {
    write(PREFS_KEY, prefs);
  }
}

export const store: GameStore = new BrowserStore();
