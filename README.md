# Culture Atlas

A turn-based film campaign around the world. You start at home, watch a film from where you are,
get a passport stamp, then travel to a neighbouring country and do it again.

## Run it locally

You need Node.js 18 or newer.

```sh
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

To try it on your phone, run `npm run dev:phone` instead and open the "Network" address it prints
on a phone connected to the same Wi-Fi. Your phone keeps its own progress and needs the TMDB key
too, unless the key is in `.env.local`.

### TMDB key

Films come from [TMDB](https://www.themoviedb.org/). Get a free key at
https://www.themoviedb.org/settings/api, then either:

- paste it into the app on first launch (it's saved in your browser), or
- copy `.env.example` to `.env.local` and set `VITE_TMDB_KEY`, then restart `npm run dev`.

Either the **API Read Access Token** or the shorter **API Key** works.

## Hosting

Every push to `main` builds the site and publishes it to GitHub Pages, using
`.github/workflows/deploy.yml`. No key is built into the hosted site, so each visitor pastes their
own TMDB key the first time they visit. It's saved in their browser only.

## Where things live

| Path | What it is |
|---|---|
| `src/App.tsx` | The game loop and screens |
| `src/game/types.ts` | Saved data shapes (campaign, visits, journal, trophies) |
| `src/game/campaign.ts` | Game rules: logging films, trophies, choosing destinations |
| `src/game/storage.ts` | All saving goes through here. Browser storage now; swap in an account-backed store later |
| `src/data/world.ts` | Map shapes, country names and land borders (from Natural Earth via `world-atlas`) |
| `src/data/seaRoutes.ts` | The hand-made sea-route list. Edit freely |
| `src/tmdb/client.ts` | TMDB calls, film picking and the "why" for each film |
| `src/components/WorldMap.tsx` | The outline map, fly-to and visited shading |
| `src/assets/stamps/` | Passport stamp images, one per country code. See the README there |
| `src/components/Trophy.tsx` | Placeholder trophy |
| `src/styles.css` | All styling (colours are variables at the top) |

## Notes

- Progress is saved in this browser only. Clearing site data resets it.
- Films are TMDB's popular titles for the country's origin code, mixed with a random deeper page,
  so suggestions vary. Each film shows why it was picked.
- If TMDB has no films for a country, you can travel on without a stamp.
