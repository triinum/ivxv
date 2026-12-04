# Flippifilter

Esimese kinnisvaraflippi MVP. Kleebi kuulutuse **link** (DealMachine-stiilis), laadi PDF või proovi näidist — küsi **„Kas see sobib flipiks?“**

Täielik hetkeseisu prompt: [`PROMPT.md`](./PROMPT.md)

## Mida MVP teeb

- Lingi kleepimine → listingu tekst → Flip Calc P&L + buy box
- PDF / roadmap abivahendina
- Vestlus eesti keeles; valikuline `GEMINI_API_KEY`

## Arvutusloogika (Python)

Canonical calc elab eraldi failides:

| Fail | Sisu |
|------|------|
| `python/flip_calc.py` | Flip Calc P&L + MAO |
| `python/buy_box.py` | Stage 0/1 buy box |
| `python/extract.py` | Tekstist numbrite parsermine |
| `python/underwrite.py` | Verdikt + vastuse formaat |

```bash
cd flippifilter
python -m unittest python.tests.test_flip_calc -v
```

Sheet’i näide peab andma holding **11902.05**, profit **33597.95**, MAO **≈103597.95**.

## Käivitamine (UI)

```bash
npm install
npm run dev
```

Ava [http://localhost:3000](http://localhost:3000).

## Märkus

Hariduslik tööriist, mitte investeerimisnõuanne.
