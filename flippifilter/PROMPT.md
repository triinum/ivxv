# Flippifilter — hetkeseisu rakenduse prompt

Kasuta seda dokumenti, kui ehitad / jätkad **Flippifilter** MVP-d. See kirjeldab toodet, UX-i, andmemudelit, arvutusloogikat ja failipaigutust seisuga praegune branch.

## Toote eesmärk

Eesti keeles töötav tööriist **esimese kinnisvaraflippi** jaoks.

Kasutaja:
1. kleebib kuulutuse **lingi** (DealMachine-stiilis üks sisendkast), VÕI
2. laadib objekti **PDF-i**, VÕI
3. proovib **näidist**,

ja küsib: **„Kas see sobib flipiks?“**

Vastus peab andma:
- Flip Calc **base case P&L** (kulud, ARV, müügikulud, total profit, MAO)
- **best case** kasumi
- Stage 0/1 **buy box** kontrollid (pass/warn/fail)
- selge verdikti: `sobib` | `piiriline` | `ei_sobi` | `puudulik`

Hariduslik tööriist — **mitte** investeerimisnõuanne.

## Allikad / reeglid

1. **Flip Calc – Value Add Investing** (Google Sheet)
2. **Cam Burke — The 0 to 10 Acquisition Roadmap** (Stage 0/1 buy box + MAO)

### Flip Calc valemid (canonical)

```
holding_days = rehab_days + market_days
months_held = holding_days / 30

points_amount = (purchase + rehab) * hard_money_points
purchase_closing_total = closing_costs + hard_money_fees + points_amount

monthly_fixed = monthly_insurance + monthly_utilities + monthly_taxes
holding_fixed_total = monthly_fixed * months_held

interest_basis = purchase + rehab / 2          # draw schedule
hard_money_interest = interest_basis * hard_money_rate * (holding_days / 365)

holding_costs_and_fees = purchase_closing_total + holding_fixed_total + hard_money_interest
total_costs = purchase + rehab + holding_costs_and_fees

selling_commission_amount = arv * selling_commission
trr_buffer_amount = arv * trr_buffer
selling_closing_and_staging = selling_closing_cost + staging
sale_costs_total = selling_commission_amount + selling_closing_and_staging + trr_buffer_amount

gross_profit = arv - total_costs
total_profit = gross_profit - sale_costs_total
mao = purchase + total_profit - desired_profit
```

### Sheet’i kalibreerimisnäide (peab klappima)

| Väli | Väärtus |
|------|---------|
| Purchase | 95,000 |
| Rehab | 50,000 |
| ARV | 200,000 |
| Closing | 2,500 |
| HM fees | 1,500 |
| HM points | 1% |
| HM rate | 7% |
| Rehab days | 60 |
| Market days | 90 |
| Monthly ins/util/tax | 200 + 200 + 200 |
| Commission | 3% |
| Selling closing | 1,500 |
| TRR | 1% |
| Desired profit | 25,000 |
| **Holding costs & fees** | **11,902.05** |
| **Total costs** | **156,902.05** |
| **Gross profit** | **43,097.95** |
| **Sale costs** | **9,500** |
| **Total profit** | **33,597.95** |
| **MAO** | **≈ 103,597.95** |

Best case: rehab × 0.85; rehab_days/market_days × 0.75 (min 30 / 45).

### Vaikimisi eeldused

Vt `python/flip_calc.py` → `DEFAULT_FLIP_ASSUMPTIONS` ja TS `src/lib/flipCalc.ts`.

### Buy box (roadmap)

- All-in / total costs ≤ 70% ARV
- Remont ~≤ 30–35% ostuhinnast (üle 45% fail)
- Holding ≤ 6 kuud
- Eelistatud 3/2+
- Hard no: flood zone, busy road, major structural, high crime, backs to commercial (eita „not flood zone“)
- Sold comps: alati warn, kui ARV olemas — kasutaja peab kinnitama

Kui listingust puudub rehab → ~35% ostuhinnast. Kui puudub ARV → `(purchase + rehab) / 0.7`.

### Verdikt

- `sobib`: 0 fail, ≤1 warn
- `piiriline`: 0 fail + rohkem warne, VÕI faile aga profit > 0
- `ei_sobi`: faile ja profit ≤ 0
- `puudulik`: puuduvad core numbrid

## UX (MVP)

### Hero
- Brand: **Flippifilter** (Fraunces + Manrope; metsaroheline / lime — mitte purple/cream AI-slop)
- Üks lause + CTA „Kleebi link“

### Peamine sisend
DealMachine-stiilis **üks URL-kast**:
- placeholder nt Zillow / kv.ee
- nupud: Analüüsi, Proovi näidisega
- peale submit: automaatselt küsimus „Kas see sobib flipiks?“

### Tulemused
1. **FlipCalcCard** — base case read (costs / ARV / sale / profit / MAO)
2. **Chat** — markdown vastus + suggested prompts
3. **PDF panel** — roadmap vaikimisi; objekti PDF / näidis sekundaarne

## Tehniline arhitektuur

```
flippifilter/
  PROMPT.md                 ← see fail
  README.md
  python/                   ← arvutusloogika (Python, canonical for calc)
    flip_calc.py
    buy_box.py
    extract.py
    underwrite.py
    tests/
  src/                      ← Next.js 15/16 App Router UI
    app/
      page.tsx
      api/chat/route.ts
      api/fetch-listing/route.ts
    components/
      LinkInput.tsx
      FlipCalcCard.tsx
      ChatPanel.tsx
      PdfPanel.tsx
      AppWorkspace.tsx
    lib/
      flipCalc.ts           ← peegel Pythonist (UI runtime)
      underwrite.ts
      listingFetch.ts       ← allowlist + SSRF kaitse
      chatEngine.ts         ← rules + optional GEMINI_API_KEY
      roadmap.ts
  public/
    guides/0-to-10-roadmap.pdf
    samples/naidis-objekt.pdf
```

### API

- `POST /api/fetch-listing` `{ url, question? }` → listing text + underwrite + answer  
  Allowlist: zillow, realtor, redfin, trulia, homes, facebook, craigslist, kv.ee, city24.ee, render.ee, …  
  Blokeeri privaat-IP / non-http(s).
- `POST /api/chat` `{ question, propertyText?, history? }` → answer + underwrite  
  Optional LLM: `GEMINI_API_KEY` (fallback: rules engine).

### Keeled
- UI + vastused: **eesti**
- Valemite väljad sheet’iga: inglise (Purchase, Rehab, MAO, …)

## Mitte-eesmärgid (praegu)

- Täielik DealMachine andmebaas / map
- Kasutajakontod / salvestatud tehingud (pole DB)
- Live comps API
- Täielik BRRRR refinantsimootor

## Jätkutööd (soovituslik)

1. Hoia **Python** arvutusloogika allikana; sünkrooni TS peegel või kutsu Python CLI-st.
2. Lisa aadressiotsing lingi kõrvale.
3. Luba kasutajal muuta Flip Calc eeldusi UI-s (desired profit, HM rate, …).
4. Worst case stsenaarium (lisaks base/best).

## Testimise käsud

```bash
# Python (sheet kalibreerimine)
cd flippifilter && python -m unittest python.tests.test_flip_calc -v

# Next.js
cd flippifilter && npm run build && npm run dev
```

## Prompt agentidele (lühike)

> Ehita / jätka Flippifilter MVP-d vastavalt `flippifilter/PROMPT.md`.  
> Peamine UX: üks lingi kleepimise kast.  
> Arvutusloogika peab vastama Flip Calc sheet’i näitele (holding 11902.05, profit 33597.95, MAO ≈ 103598).  
> Implementeeri/hoolda Python mooduleid `flippifilter/python/` eraldi failides (`flip_calc.py`, `buy_box.py`, `extract.py`, `underwrite.py`).  
> UI on Next.js `flippifilter/src/`. Vasta eesti keeles. Ära anna investeerimisnõuannet.
