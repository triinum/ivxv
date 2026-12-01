# Flip Finder — Italia

Itaalia kinnisvara flipi ja üüritootluse tööriist, jagatud mikroteenusteks.

## Teenused

| Teenus | Port | Dockerfile |
|--------|------|------------|
| **inbox** | HTTP 3001, SMTP 2525 | `services/inbox/Dockerfile` |
| **analysis** | 3002 | `services/analysis/Dockerfile` |
| **web** | 43123 | `services/web/Dockerfile` |

Postkast (`/postkast`) võtab vastu Idealista / Immobiliare teateid peamiselt
**e-posti suunamisega** (forward). Parsitud kuulutused jõuavad otsingusse.

## Käivitamine (lokaalne)

```bash
npm install
cp .env.example .env.local   # vajadusel
npm run dev:inbox &
npm run dev:analysis &
npm run dev:web
```

Või Dockeriga:

```bash
docker compose up --build
```

Ava [http://127.0.0.1:43123](http://127.0.0.1:43123) ja [postkast](http://127.0.0.1:43123/postkast).

## E-post — kasutaja registreerib ise

1. Ava `/postkast` → **Pane oma e-post** (parooli pole; salvestub brauseris)
2. Idealista.it / Immobiliare → alert → kleebi see sama aadress
3. Too kuulutused sisse: **Kleebi kuulutuse tekst** (alati) või **Sünkroni postkast**
4. Automaatseks IMAP sünkrooniks (valikuline, admin):
   - `INBOUND_EMAIL` / `EAGENT_IMAP_USER` — sama postkast
   - `EAGENT_IMAP_HOST=imap.gmail.com`
   - `EAGENT_IMAP_PASSWORD` — Gmail **app password**

Portaalidest ei otsita. Kuulutuse HTML-i ei kraabita — ainult saabunud kirjad / kleebitud tekst.

### Muud teed

- **Kleebi kiri** (üksikteade + URL)
- Lokaalne SMTP `:2525` (inbox mikroteenus / Docker)

## Andmeallikad (Itaalia)

1. **OMI turuhinnad** — Agenzia delle Entrate Osservatorio del Mercato Immobiliare.
   - Offline: bundled open data (Ondata / [dedoitalia/omi-data](https://github.com/dedoitalia/omi-data), Abitazioni civili agregaadid). Uuenda: `python3 scripts/build-omi-open-data.py`
   - Live (valikuline): [Zornade OMI API](https://app.zornade.com/api/quotazioni-omi/) — sea `ZORNADE_API_KEY` (tasuta token). Analüüs kutsub `/api/omi/lookup`.
2. **Catasto / ruumiandmed** — AdE INSPIRE **WFS/WMS** (tasuta, ilma kommerts-võtmeta). Lingid analüüsi lehel + GetCapabilities.
3. **Aktiivsed kuulutused** — Idealista / Immobiliare alertid e-posti suunamise või kleepimise kaudu.

OMI-tsitaat: *Fonte: Agenzia Entrate - OMI*.

## Prezzari Regionali (ehitushinnakirjad)

Igal Itaalia regioonil on ametlik *Prezzario Regionale delle Opere Pubbliche*.
Flip Finder skaleerib remondi- ja DIY-materjalide malle piirkondliku
kulukoefitsiendiga ning lingib ANCE / regiooni portaali + *Bonus
Ristrutturazioni* info. See ei asenda üksikute prezzario ridade computot.

## Inimkeelne nõuanne (valikuline LLM)

Analüüsi lehel on sektsioon **Nõuanne lihtsas keeles**. Numbrid tulevad
alati reeglipõhisest arvutusest; tekst kirjutatakse:

1. **OpenAI** (`OPENAI_API_KEY`) — vaikimisi `gpt-4o-mini`
2. või **Gemini** (`GEMINI_API_KEY`) — vaikimisi `gemini-2.0-flash`
3. või **kohalik eestikeelne mall** (ilma võtmeta / API vea korral)

`ADVICE_LLM_PROVIDER=openai|gemini|auto` (vaikimisi `auto`).

## Mida otsid? (näide)

`Leia Abruzzos odav pind, mida renoveerida`
