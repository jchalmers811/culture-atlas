# Passport stamps

Drop one image per country in this folder, named by its two-letter ISO country code:

- `NZ.png`, `JP.svg`, `FR.webp` …
- Formats: `.png`, `.jpg`, `.jpeg`, `.webp` or `.svg`
- Square, transparent background, at least 360×360 px

The app picks them up automatically, so no code changes are needed. Any country without an
image gets a generated placeholder stamp. The dev server reloads when files are added.

Country codes: https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2 (Kosovo uses `XK`).
