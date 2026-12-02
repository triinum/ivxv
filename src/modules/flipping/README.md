# Apartment flipping module

Pure business logic for Estonian apartment flip MAO and deal scoring.

## Formulas

### ARV
`arvEur = areaSqm × renovatedSqmPriceEur`

### Rehab (with 10% buffer)
| Level  | €/m² |
|--------|------|
| light  | 250  |
| medium | 520  |
| full   | 800  |

`totalRehabEur = areaSqm × rate × 1.10`

### Holding & closing
`holdingAndClosingCostsEur = holdingMonths × 250 + 1.5% × (buyPrice + ARV)`

Notary/fees modeled as ~1.5% on both buy and sell transactions.

### Max allowable offer (MAO)
Solves for buy price `B` such that target profit is met after rehab, holding, and both notary legs:

`B = (ARV × 0.985 − totalRehab − holdingMonths×250 − targetProfit) / 1.015`

### Profit & ROI (at asking price)
```
potentialProfitEur = ARV − asking − totalRehab − holdingAndClosing
roiPercent = potentialProfitEur / (asking + totalRehab + holdingAndClosing) × 100
```

### Deal score (0–100)
- **Profit (≤50):** medium-rehab MAO vs asking. ≤MAO → 50; up to +15% → 50→15; +15–30% → 15→0; beyond → 0.
- **Liquidity (≤25):** 2–3 rooms (+10), floor 2–4 (+5), panel/brick 1970–2015 (+5), balcony (+5).
- **Seller motivation (≤25):** needs renovation (+12), quick-sale/negotiation keywords (+8), from owner (+5).

## Run checks

```bash
npm install
npm run check:flipping
# or
npm run test:flipping
```
