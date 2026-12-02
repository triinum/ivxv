# FLIPKAART — DealMachine-style flip UX

Map-first Estonian apartment flip deal-finder UI wired to `src/modules/flipping`.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts:

```bash
npm run check:flipping
npm run test:flipping
npm run test:listings
npm run build
```

## Routes

| Route | Purpose |
|-------|---------|
| `/` | Full-bleed map workspace, side deal list, filters, detail panel |
| `/flipkaart` | Redirects to `/` |

## Architecture

- `src/app/` — thin Next.js pages only
- `src/modules/flipping/` — MAO + flip score (pure logic)
- `src/modules/listings/` — sample EE listings, Zod validation, filter/enrich
- `src/components/ui/` + `src/components/deal/` — presentation only

Demo listings are Tallinn/Tartu apartments. Enrichment calls `calculateApartmentFlip` and `calculateApartmentFlipScore` — no formulas in React components.

## kv.ee import (user-mediated)

There is no public Estonian listings API. FLIPKAART supports **paste one kv.ee URL**:

1. Enter `https://www.kv.ee/...` in the side panel.
2. The API tries a server fetch (`POST /api/listings/from-url`).
3. If Cloudflare blocks it (common from datacenter IPs), paste the listing **HTML or visible text** from your browser and import again.
4. Fields are Zod-validated, geocoded approximately by district, then enriched with MAO + flip score and pinned on the map.

Pure parse logic lives in `src/modules/listings/kvEe/` — no formulas in UI.
