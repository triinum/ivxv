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
